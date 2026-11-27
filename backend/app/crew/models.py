"""Внутренние pydantic-модели crew-агентов (schemas.py — внешний REST-контракт)."""

from pydantic import BaseModel, Field


class IntentDrink(BaseModel):
    """Один напиток, вычлененный intent-агентом из фразы."""

    raw_description: str = Field(description='Фрагмент фразы пользователя про этот напиток, дословно')
    drink_name: str = Field(
        description='Нормализованное название напитка: «пиво», «жигулёвское», «вермут», «Martini Bianco»'
    )
    kind_hint: str = Field(
        default='напиток',
        description='Категория: пиво / вино / крепкий / коктейль / сидр / прочее; уточняет веб-поиск',
    )
    quantity: float = Field(default=1, description='Количество единиц: «два бокала» → 2')
    unit_volume_liters: float | None = Field(
        default=None,
        description='Объём ОДНОЙ единицы в литрах: бокал=0.5, стакан=0.25, рюмка=0.05; null = объём не указан',
    )
    strength_percent: float | None = Field(
        default=None, description='Крепость в градусах, если названа в фразе; иначе null'
    )
    minutes_ago: int | None = Field(default=None, description='«час назад» → 60; только что → 0')
    clock_time: str | None = Field(default=None, description='«в 20:30» → "20:30"')


class IntentResult(BaseModel):
    drinks: list[IntentDrink] = Field(default_factory=list)
    # «начал час назад» / «начал в 19:00» - точка начала сессии, а не время напитка
    session_start_minutes_ago: int | None = None
    session_start_clock_time: str | None = None


class AbvLookup(BaseModel):
    """Результат поиска типичной крепости для одного названия."""

    drink_name: str
    strength_percent: float | None = Field(default=None, description='null = найти не удалось')
    found_strengths: list[float] = Field(
        default_factory=list,
        description='Все РАЗНЫЕ значения крепости из выдачи (партии одного пива различаются)',
    )
    source: str | None = Field(default=None, description='Ссылка на источник, если есть')


class AbvLookupList(BaseModel):
    results: list[AbvLookup] = Field(default_factory=list)
