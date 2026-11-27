"""Модуль return: детерминированная сборка финального ответа из выводов агентов.

Вся арифметика (объём = количество × объём единицы), клампы, резолв крепости
и генерация уточняющих вопросов — чистый Python, без LLM: числа не должны галлюцинироваться.
"""

import re
from uuid import uuid4

from app.config import settings
from app.crew.fallbacks import fallback_abv
from app.crew.models import AbvLookup, IntentResult
from app.schemas import Clarification, ParsedDrink, ParseResponse, SessionStartInfo

CLOCK_TIME_RE = re.compile(r'^([01]?\d|2[0-3]):([0-5]\d)$')
UID_RE = re.compile(r'^[0-9a-f]{6,12}$')
MAX_VOLUME_L = 5.0  # разумный потолок одного «напитка»
MAX_STRENGTH = 96.0
MAX_MINUTES_AGO = 7 * 24 * 60  # неделя — дальше считаем, что это другая сессия


def _drink_uid(continues_uid: str | None) -> str:
    """Контейнер стакана: продолжение наследует uid из контекста, новый напиток получает свой.

    LLM копирует маркер то с '#', то без - нормализуем.
    """
    candidate = (continues_uid or '').strip().lower().lstrip('#')

    return candidate if UID_RE.match(candidate) else uuid4().hex[:8]


def _match_lookup(drink_name: str, lookups: list[AbvLookup]) -> AbvLookup | None:
    """Extractor может вернуть имя как на странице («Lost Pumpkins») - сшиваем нестрого."""
    name = drink_name.lower().strip()
    for lookup in lookups:
        candidate = lookup.drink_name.lower().strip()
        if name == candidate or name in candidate or candidate in name:
            return lookup
    return None


def _resolve_session_start(intent: IntentResult) -> SessionStartInfo | None:
    """«начал час назад» / «начал в 19:00»: валидируем и нормализуем.

    Оба поля заполнены - предпочитаем относительное время, как у напитков.
    """
    minutes_ago = (
        intent.session_start_minutes_ago
        if intent.session_start_minutes_ago is not None and intent.session_start_minutes_ago >= 0
        else None
    )
    clock_time = (
        intent.session_start_clock_time
        if intent.session_start_clock_time and CLOCK_TIME_RE.match(intent.session_start_clock_time)
        else None
    )

    if minutes_ago is None and clock_time is None:
        return None

    return SessionStartInfo(minutes_ago=minutes_ago, clock_time=None if minutes_ago is not None else clock_time)


def assemble(intent: IntentResult, lookups: list[AbvLookup]) -> ParseResponse:
    session_start = _resolve_session_start(intent)
    drinks: list[ParsedDrink] = []
    questions: list[Clarification] = []
    notes: list[str] = []

    for idx, d in enumerate(intent.drinks[: settings.max_drinks_per_request]):
        # --- объём: считаем в коде ---
        if not d.unit_volume_liters or d.unit_volume_liters <= 0 or d.quantity <= 0:
            questions.append(
                Clarification(
                    field='volume',
                    question=f'Сколько именно выпито: «{d.raw_description}»? Укажи объём',
                    drink_index=idx,
                )
            )
            continue
        volume = round(d.quantity * d.unit_volume_liters, 3)
        if volume > MAX_VOLUME_L:
            volume = MAX_VOLUME_L
            notes.append(f'объём «{d.raw_description}» ограничен {MAX_VOLUME_L} л')

        # --- время: ровно одно из двух полей; оба пустые - напиток вернется в ответ
        # без времени, а фронт спросит его пикером и внесет запись без нового запроса ---
        minutes_ago = d.minutes_ago if (d.minutes_ago is not None and d.minutes_ago >= 0) else None
        if minutes_ago is not None and minutes_ago > MAX_MINUTES_AGO:
            minutes_ago = MAX_MINUTES_AGO
            notes.append('давность выпитого ограничена неделей')
        clock_time = d.clock_time if (d.clock_time and CLOCK_TIME_RE.match(d.clock_time)) else None
        if minutes_ago is not None and clock_time is not None:
            clock_time = None  # оба указаны - предпочитаем относительное время
        if minutes_ago is None and clock_time is None:
            # недопитое (включая «взял стакан», 0%) временем не интересуемся:
            # для продолжений время все равно не используется при слиянии, финальную
            # точку поставит допитие; спрашиваем только про полностью выпитое
            partial = isinstance(d.percentage, int) and 0 <= d.percentage < 100
            if session_start is not None or partial:
                minutes_ago = 0
            else:
                questions.append(
                    Clarification(
                        field='time',
                        question=f'Когда выпито: «{d.raw_description}»? Укажи время',
                        drink_index=idx,
                    )
                )

        # --- крепость: названа в фразе → найдена поиском → fallback-таблица ---
        if d.strength_percent is not None:
            strength, source = float(d.strength_percent), 'specified'
        else:
            lookup = _match_lookup(d.drink_name, lookups)
            table_value = fallback_abv(d.drink_name)
            if lookup and lookup.strength_percent is not None:
                strength, source = float(lookup.strength_percent), 'searched'
                notes.append(f'крепость «{d.drink_name}» найдена поиском: {strength:g}%')
                # у партий одного пива крепость гуляет - предупреждаем о расхождении источников
                distinct = sorted({round(v, 1) for v in lookup.found_strengths if v and v > 0})
                if len(distinct) > 1:
                    notes.append(
                        f'источники расходятся: от {distinct[0]:g} до {distinct[-1]:g}% - '
                        f'проверь при желании и поправь в протоколе'
                    )
            elif table_value is not None:
                strength, source = table_value, 'fallback'
                notes.append(f'крепость «{d.drink_name}» взята из таблицы типичных значений: {table_value:g}%')
            else:
                questions.append(
                    Clarification(
                        field='strength',
                        question=f'Какая крепость у «{d.drink_name}»? Укажи в градусах',
                        drink_index=idx,
                    )
                )
                continue

        if strength <= 0:
            questions.append(
                Clarification(field='strength', question=f'Какая крепость у «{d.drink_name}»?', drink_index=idx)
            )
            continue
        if strength > MAX_STRENGTH:
            strength = MAX_STRENGTH
            notes.append(f'крепость «{d.raw_description}» ограничена {MAX_STRENGTH:g}°')

        # доля выпитого из фразы («выпил половину» / «взял стакан» = 0), с защитой от мусора
        percentage = d.percentage if isinstance(d.percentage, int) and 0 <= d.percentage <= 100 else 100

        drinks.append(
            ParsedDrink(
                volume=volume,
                strength=round(strength, 1),
                percentage=percentage,
                drink_uid=_drink_uid(d.continues_uid),
                raw_description=d.raw_description,
                minutes_ago=minutes_ago,
                clock_time=clock_time,
                strength_source=source,
            )
        )

    if drinks:
        status = 'parsed'
    elif questions:
        status = 'needs_clarification'
    else:
        status = 'empty'

    return ParseResponse(status=status, drinks=drinks, questions=questions, notes=notes, session_start=session_start)
