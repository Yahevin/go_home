"""REST-контракт ассистента — фиксирует интеграцию с фронтендом (фаза 2).

Единицы совпадают с Drink на фронте (src/types/index.ts):
объём — литры, крепость — градусы, percentage — доля выпитого в %.
Бекенд возвращает только ОТНОСИТЕЛЬНОЕ время (minutes_ago) или clock_time «HH:MM» —
дату и эпоху резолвит фронт (правило «будущее время = вчера» уже есть в resolvePickedTime.ts).
"""

from typing import Literal

from pydantic import BaseModel, Field


class Turn(BaseModel):
    """Один ход диалога — на будущее, для уточняющих вопросов."""

    role: Literal['user', 'assistant']
    text: str


class ParseRequest(BaseModel):
    message: str = Field(min_length=1, max_length=500)
    history: list[Turn] | None = None


class ParsedDrink(BaseModel):
    volume: float  # литры
    strength: float  # градусы
    percentage: int = 100
    drink_uid: str  # контейнер стакана: продолжения («допил») наследуют его
    raw_description: str  # фрагмент фразы пользователя — показать в карточке
    minutes_ago: int | None = None  # ровно одно из двух (minutes_ago / clock_time) заполнено
    clock_time: str | None = None  # «HH:MM»
    strength_source: Literal['specified', 'searched', 'fallback']


class Clarification(BaseModel):
    field: Literal['volume', 'strength', 'time', 'drink']
    question: str
    drink_index: int | None = None


class SessionStartInfo(BaseModel):
    """Сдвиг якоря сессии из фразы («начал час назад») - фронт применяет к «началу»."""

    minutes_ago: int | None = None
    clock_time: str | None = None  # «HH:MM»


class ParseResponse(BaseModel):
    status: Literal['parsed', 'needs_clarification', 'empty', 'chat']
    drinks: list[ParsedDrink] = []
    questions: list[Clarification] = []
    notes: list[str] = []
    session_start: SessionStartInfo | None = None
    reply: str | None = None  # ответ собеседника при status='chat'
