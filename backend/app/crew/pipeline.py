"""Оркестратор: intent-агент → (для неизвестных напитков) MCP-поиск + searcher-агент → модуль return."""

import asyncio
from copy import deepcopy

from crewai import Crew

from app.config import settings
from app.crew.assembler import assemble
from app.crew.fallbacks import fallback_abv
from app.crew.models import AbvLookup, AbvLookupList, ChatReply, IntentResult
from app.crew.tasks import CHAT_TASK, INTENT_TASK, SEARCHER_TASK
from app.crew.zai_search import zai_web_search
from app.schemas import ParseResponse, Turn

# crewai-объекты не потокобезопасны — сериализуем kickoff'ы (для персонального приложения этого достаточно)
_semaphore = asyncio.Semaphore(1)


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

    # 1) intent: раскладываем фразу на напитки (с контекстом диалога)
    async with _semaphore:
        result = await asyncio.to_thread(
            _intent_crew().kickoff,
            inputs={'message': message, 'dialog': build_dialog(history)},
        )
    intent: IntentResult | None = result.pydantic
    if not isinstance(intent, IntentResult):
        raise RuntimeError('intent-агент не вернул структурированный результат')

    # 1.5) small-talk: реплика не про выпивку - отвечает собеседник, без разбора напитков
    # (смешанная фраза «привет, выпил пива» приоритетнее как разбор напитков)
    if intent.is_small_talk and not intent.drinks:
        async with _semaphore:
            result = await asyncio.to_thread(
                _chat_crew().kickoff,
                inputs={'message': message, 'dialog': build_dialog(history)},
            )
        chat: ChatReply | None = result.pydantic
        reply = chat.text.strip() if isinstance(chat, ChatReply) and chat.text.strip() else None

        if reply:
            return ParseResponse(status='chat', reply=reply)

    # 2) поиск: только напитки без крепости И без попадания в fallback-таблицу,
    # не больше max_search_lookups; запросы летят параллельно
    unknown = [
        d
        for d in intent.drinks
        if d.strength_percent is None and fallback_abv(d.drink_name) is None
    ][: settings.max_search_lookups]
    lookups: list[AbvLookup] = []
    if unknown:
        snippets = await asyncio.gather(
            *(zai_web_search(build_search_queries(d.drink_name, d.kind_hint)) for d in unknown),
            return_exceptions=True,
        )
        search_context = '\n\n'.join(
            f'Напиток: «{d.drink_name}»\n'
            + (snippet if isinstance(snippet, str) else f'Поиск не удался: {snippet}')
            for d, snippet in zip(unknown, snippets)
        )

        # searcher-агент без тулов: один LLM-вызов извлечения крепости из готовой выдачи
        async with _semaphore:
            result = await asyncio.to_thread(_searcher_crew().kickoff, inputs={'search_results': search_context})
        searched: AbvLookupList | None = result.pydantic
        if isinstance(searched, AbvLookupList):
            lookups = searched.results

    # 3) модуль return: детерминированная сборка
    return assemble(intent, lookups)
