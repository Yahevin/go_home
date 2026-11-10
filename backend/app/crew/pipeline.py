"""Оркестратор: intent-агент → (если есть напитки без крепости) searcher-агент → модуль return."""

import asyncio
from copy import deepcopy

from crewai import Crew

from app.config import settings
from app.crew.assembler import assemble
from app.crew.models import AbvLookup, AbvLookupList, IntentResult
from app.crew.tasks import INTENT_TASK, SEARCHER_TASK
from app.schemas import ParseResponse

# crewai-объекты не потокобезопасны — сериализуем kickoff'ы (для персонального приложения этого достаточно)
_semaphore = asyncio.Semaphore(1)


class ZaiKeyMissingError(RuntimeError):
    """ZAI_API_KEY не задан — бекенд должен ответить 503, а не падать при старте."""


def _intent_crew() -> Crew:
    # Task мутируется при kickoff — на каждый запрос свежая глубокая копия, агенты общие
    return Crew(agents=[INTENT_TASK.agent], tasks=[deepcopy(INTENT_TASK)], verbose=False)


def _searcher_crew() -> Crew:
    return Crew(agents=[SEARCHER_TASK.agent], tasks=[deepcopy(SEARCHER_TASK)], verbose=False)


async def run_parse(message: str) -> ParseResponse:
    if not settings.zai_api_key:
        raise ZaiKeyMissingError('ZAI_API_KEY не настроен')

    # 1) intent: раскладываем фразу на напитки
    async with _semaphore:
        result = await asyncio.to_thread(_intent_crew().kickoff, inputs={'message': message})
    intent: IntentResult | None = result.pydantic
    if not isinstance(intent, IntentResult):
        raise RuntimeError('intent-агент не вернул структурированный результат')

    # 2) searcher: только для напитков без названной крепости (не больше max_search_lookups)
    unknown = [d for d in intent.drinks if d.strength_percent is None][: settings.max_search_lookups]
    lookups: list[AbvLookup] = []
    if unknown:
        names = '\n'.join(f'{i + 1}) «{d.drink_name}»' for i, d in enumerate(unknown))
        async with _semaphore:
            result = await asyncio.to_thread(_searcher_crew().kickoff, inputs={'names': names})
        searched: AbvLookupList | None = result.pydantic
        if isinstance(searched, AbvLookupList):
            lookups = searched.results

    # 3) модуль return: детерминированная сборка
    return assemble(intent, lookups)
