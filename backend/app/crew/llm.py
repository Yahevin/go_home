from crewai import LLM

from app.config import settings


def make_llm(temperature: float = 0.0) -> LLM:
    """Фабрика LLM для crew-агентов.

    litellm-префикс openai/ + свой api_base — стандартный способ подключить
    произвольный OpenAI-совместимый endpoint. Для Coding Plan это
    https://api.z.ai/api/coding/paas/v4; смена на обычный ключ API-платформы
    (https://api.z.ai/api/paas/v4) — правка одного env.
    """
    return LLM(
        model=f'openai/{settings.zai_model}',
        base_url=settings.zai_base_url,
        api_key=settings.zai_api_key,
        temperature=temperature,
        timeout=60,
    )
