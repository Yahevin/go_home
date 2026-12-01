"""Оркестратор: intent-агент → (для неизвестных напитков) MCP-поиск + searcher-агент → модуль return."""

import asyncio
import logging
import time
from copy import deepcopy

from crewai import Crew

latency_log = logging.getLogger('latency')

from app.config import settings
from app.crew.assembler import assemble
from app.crew.fallbacks import fallback_abv
from app.crew.models import AbvLookup, AbvLookupList, ChatReply, IntentResult
from app.crew.tasks import CHAT_TASK, INTENT_TASK, SEARCHER_TASK
from app.crew.zai_search import zai_web_search
from app.schemas import ParseResponse, Turn

# crewai-объекты не потокобезопасны — сериализуем kickoff'ы (для персонального приложения этого достаточно)
_semaphore = asyncio.Semaphore(1)

# runtime-кеш крепостей: экзотика ищется веб-поиском один раз, повторные упоминания
# того же напитка идут мгновенно (самая медленная пара стадий search+extract исчезает).
# Крепости у партий гуляют в пределах процента - стирать кеш нечего.
_abv_cache: dict[str, AbvLookup] = {}
_ABV_CACHE_LIMIT = 500


class ZaiKeyMissingError(RuntimeError):
    """ZAI_API_KEY не задан — бекенд должен ответить 503, а не падать при старте."""


# контекст диалога для intent-агента: ответ «поллитра» осмыслен только вместе с вопросом ассистента
def build_dialog(history: list[Turn] | None) -> str:
    if not history:
        return '(диалога еще не было)'

    return '\n'.join(
        f'{"пользователь" if turn.role == "user" else "ассистент"}: {turn.text}' for turn in history
    )


# формулировки запроса вместо LLM-выдумывания: детерминированно и быстро.
# поиск z.ai чувствителен к формулировке: категория («пиво», «вино») в запросе
# резко повышает шанс выдачи для марочных названий - поэтому kind_hint от intent-агента
def build_search_queries(drink_name: str, kind_hint: str = '') -> list[str]:
    name = drink_name.strip()
    kind = kind_hint.strip() or 'напиток'

    return [
        f'{name} {kind} крепость сколько градусов',
        f'{name} ABV alcohol content',
        f'{name} {kind} крепость',
    ]


def _intent_crew() -> Crew:
    # Task мутируется при kickoff — на каждый запрос свежая глубокая копия, агенты общие
    return Crew(agents=[INTENT_TASK.agent], tasks=[deepcopy(INTENT_TASK)], verbose=False)


def _searcher_crew() -> Crew:
    return Crew(agents=[SEARCHER_TASK.agent], tasks=[deepcopy(SEARCHER_TASK)], verbose=False)


def _chat_crew() -> Crew:
    return Crew(agents=[CHAT_TASK.agent], tasks=[deepcopy(CHAT_TASK)], verbose=False)


async def run_parse(message: str, history: list[Turn] | None = None) -> ParseResponse:
    if not settings.zai_api_key:
        raise ZaiKeyMissingError('ZAI_API_KEY не настроен')

    stages: dict[str, float] = {}
    started = time.perf_counter()

    # 1) intent: раскладываем фразу на напитки (с контекстом диалога)
    async with _semaphore:
        t = time.perf_counter()
        result = await asyncio.to_thread(
            _intent_crew().kickoff,
            inputs={'message': message, 'dialog': build_dialog(history)},
        )
        stages['intent'] = time.perf_counter() - t
    intent: IntentResult | None = result.pydantic
    if not isinstance(intent, IntentResult):
        raise RuntimeError('intent-агент не вернул структурированный результат')

    # 1.5) small-talk: реплика не про выпивку - отвечает собеседник, без разбора напитков
    # (смешанная фраза «привет, выпил пива» приоритетнее как разбор напитков)
    if intent.is_small_talk and not intent.drinks:
        async with _semaphore:
            t = time.perf_counter()
            result = await asyncio.to_thread(
                _chat_crew().kickoff,
                inputs={'message': message, 'dialog': build_dialog(history)},
            )
            stages['chat'] = time.perf_counter() - t
        chat: ChatReply | None = result.pydantic
        reply = chat.text.strip() if isinstance(chat, ChatReply) and chat.text.strip() else None

        if reply:
            latency_log.info('total=%.1fs %s', time.perf_counter() - started, _fmt(stages))
            return ParseResponse(status='chat', reply=reply)

    # 2) поиск: только напитки без крепости, без попадания в fallback-таблицу и без кеша
    unknown = [
        d
        for d in intent.drinks
        if d.strength_percent is None and fallback_abv(d.drink_name) is None and d.drink_name.lower() not in _abv_cache
    ][: settings.max_search_lookups]
    lookups: list[AbvLookup] = [
        _abv_cache[d.drink_name.lower()]
        for d in intent.drinks
        if d.strength_percent is None and d.drink_name.lower() in _abv_cache
    ]
    if unknown:
        t = time.perf_counter()
        snippets = await asyncio.gather(
            *(zai_web_search(build_search_queries(d.drink_name, d.kind_hint)) for d in unknown),
            return_exceptions=True,
        )
        stages['search'] = time.perf_counter() - t
        # сниппеты режем: extract с длинным входом дольше генерирует и сильнее ловит
        # вариативность провайдера, а крепость видна в первых строках выдачи
        search_context = '\n\n'.join(
            f'Напиток: «{d.drink_name}»\n'
            + (snippet[:1500] if isinstance(snippet, str) else f'Поиск не удался: {snippet}')
            for d, snippet in zip(unknown, snippets)
        )

        # searcher-агент без тулов: один LLM-вызов извлечения крепости из готовой выдачи
        async with _semaphore:
            t = time.perf_counter()
            result = await asyncio.to_thread(_searcher_crew().kickoff, inputs={'search_results': search_context})
            stages['extract'] = time.perf_counter() - t
        searched: AbvLookupList | None = result.pydantic
        if isinstance(searched, AbvLookupList):
            lookups.extend(searched.results)

        # найденное складываем в кеш по имени напитка из запроса (assembler сшивает по нему же)
        by_name = {l.drink_name.lower(): l for l in searched.results} if isinstance(searched, AbvLookupList) else {}
        for d in unknown:
            hit = by_name.get(d.drink_name.lower())
            if hit and len(_abv_cache) < _ABV_CACHE_LIMIT:
                _abv_cache[d.drink_name.lower()] = hit

    # 3) модуль return: детерминированная сборка
    latency_log.info('total=%.1fs %s', time.perf_counter() - started, _fmt(stages))

    return assemble(intent, lookups)


def _fmt(stages: dict[str, float]) -> str:
    return ' '.join(f'{name}={value:.1f}s' for name, value in stages.items())
