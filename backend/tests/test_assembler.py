"""Тесты модуля return — только чистая логика, без сети и LLM."""

from app.crew.assembler import assemble
from app.crew.models import AbvLookup, IntentDrink, IntentResult


def _drink(**kwargs) -> IntentDrink:
    base = dict(
        raw_description='два бокала пива',
        drink_name='пиво',
        quantity=2,
        unit_volume_liters=0.5,
        strength_percent=None,
        minutes_ago=60,
        clock_time=None,
    )
    base.update(kwargs)
    return IntentDrink(**base)


def test_two_drinks_full_info():
    intent = IntentResult(
        drinks=[
            _drink(),  # два бокала пива, крепость не названа
            _drink(
                raw_description='рюмка водки',
                drink_name='водка',
                quantity=1,
                unit_volume_liters=0.05,
                strength_percent=40.0,
            ),
        ]
    )
    resp = assemble(intent, [])
    assert resp.status == 'parsed'
    assert len(resp.drinks) == 2
    assert resp.drinks[0].volume == 1.0
    assert resp.drinks[0].strength == 5.0  # fallback-таблица
    assert resp.drinks[0].strength_source == 'fallback'
    assert resp.drinks[0].minutes_ago == 60
    assert resp.drinks[1].volume == 0.05
    assert resp.drinks[1].strength == 40.0
    assert resp.drinks[1].strength_source == 'specified'


def test_missing_volume_asks_question():
    intent = IntentResult(drinks=[_drink(unit_volume_liters=None)])
    resp = assemble(intent, [])
    assert resp.status == 'needs_clarification'
    assert resp.drinks == []
    assert resp.questions[0].field == 'volume'


def test_searched_strength_used_over_fallback():
    intent = IntentResult(drinks=[_drink(drink_name='жигулёвское')])
    resp = assemble(intent, [AbvLookup(drink_name='жигулёвское', strength_percent=4.7)])
    assert resp.status == 'parsed'
    assert resp.drinks[0].strength == 4.7
    assert resp.drinks[0].strength_source == 'searched'
    assert any('поиск' in n for n in resp.notes)


def test_searched_strength_fuzzy_name_match():
    # extractor возвращает имя как на странице («Lost Pumpkins») - сшивание должно найти его
    intent = IntentResult(drinks=[_drink(drink_name='lost pumpkin')])
    resp = assemble(intent, [AbvLookup(drink_name='Lost Pumpkins (Jaws Brewery)', strength_percent=6.9)])
    assert resp.status == 'parsed'
    assert resp.drinks[0].strength == 6.9
    assert resp.drinks[0].strength_source == 'searched'


def test_searched_disagreement_note():
    # разные партии одного пива - предупреждаем о расхождении источников
    intent = IntentResult(drinks=[_drink(drink_name='lost pumpkin')])
    resp = assemble(
        intent,
        [AbvLookup(drink_name='lost pumpkin', strength_percent=7.3, found_strengths=[6.8, 6.9, 7.3])],
    )
    assert resp.drinks[0].strength == 7.3
    assert any('расходятся' in n and '6.8' in n and '7.3' in n for n in resp.notes)


# ==== session_start: «начал час назад» - якорь сессии, а не время напитка ====


def test_session_start_defaults_drink_to_now():
    # «выпил стакан, начал час назад»: напиток - сейчас, якорь - час назад
    intent = IntentResult(
        drinks=[_drink(drink_name='пиво', minutes_ago=None, clock_time=None)],
        session_start_minutes_ago=60,
    )
    resp = assemble(intent, [])
    assert resp.session_start is not None
    assert resp.session_start.minutes_ago == 60
    assert resp.drinks[0].minutes_ago == 0
    assert not any(q.field == 'time' for q in resp.questions)


def test_session_start_clock_time_passthrough():
    intent = IntentResult(drinks=[], session_start_clock_time='19:00')
    resp = assemble(intent, [])
    assert resp.session_start is not None
    assert resp.session_start.clock_time == '19:00'
    assert resp.status == 'empty'


def test_session_start_invalid_clock_dropped():
    intent = IntentResult(drinks=[], session_start_clock_time='25:99')
    resp = assemble(intent, [])
    assert resp.session_start is None


def test_session_start_prefers_minutes_when_both():
    intent = IntentResult(drinks=[], session_start_minutes_ago=90, session_start_clock_time='19:00')
    resp = assemble(intent, [])
    assert resp.session_start is not None
    assert resp.session_start.minutes_ago == 90
    assert resp.session_start.clock_time is None


def test_explicit_drink_time_wins_over_session_start():
    # явное «выпил полчаса назад» при «начал час назад» остается на напитке
    intent = IntentResult(drinks=[_drink(minutes_ago=30)], session_start_minutes_ago=60)
    resp = assemble(intent, [])
    assert resp.drinks[0].minutes_ago == 30
    assert resp.session_start is not None


def test_percentage_extracted():
    # «выпил половину» → доля 50, объем стакана остается полным
    intent = IntentResult(drinks=[_drink(percentage=50)])
    resp = assemble(intent, [])
    assert resp.drinks[0].percentage == 50
    assert resp.drinks[0].volume == 1.0


def test_percentage_garbage_falls_back_to_100():
    intent = IntentResult(drinks=[_drink(percentage=250)])
    resp = assemble(intent, [])
    assert resp.drinks[0].percentage == 100


def test_percentage_zero_allowed():
    # «взял стакан пива» - контейнер без выпитого; время не спрашиваем, считаем «сейчас»
    intent = IntentResult(drinks=[_drink(percentage=0, minutes_ago=None, clock_time=None)])
    resp = assemble(intent, [])
    assert resp.drinks[0].percentage == 0
    assert resp.drinks[0].minutes_ago == 0
    assert not any(q.field == 'time' for q in resp.questions)


def test_partial_percentage_no_time_question():
    # «отхлебнул 10%» - недопитое временем не интересуемся
    intent = IntentResult(drinks=[_drink(percentage=10, minutes_ago=None, clock_time=None)])
    resp = assemble(intent, [])
    assert resp.drinks[0].minutes_ago == 0
    assert not any(q.field == 'time' for q in resp.questions)


# ==== uid контейнера: продолжения «допил тот стакан» ====


def test_continues_uid_inherited():
    intent = IntentResult(drinks=[_drink(continues_uid='a1b2c3d4')])
    resp = assemble(intent, [])
    assert resp.drinks[0].drink_uid == 'a1b2c3d4'


def test_continues_uid_with_hash_normalized():
    # LLM копирует маркер то с '#', то без - оба варианта должны наследоваться
    intent = IntentResult(drinks=[_drink(continues_uid='#A1B2C3D4')])
    resp = assemble(intent, [])
    assert resp.drinks[0].drink_uid == 'a1b2c3d4'


def test_continues_uid_invalid_gets_new():
    intent = IntentResult(drinks=[_drink(continues_uid='мусор!')])
    resp = assemble(intent, [])
    assert resp.drinks[0].drink_uid != 'мусор!'
    assert len(resp.drinks[0].drink_uid) == 8


def test_new_drinks_get_unique_uids():
    intent = IntentResult(drinks=[_drink(), _drink(drink_name='вино')])
    resp = assemble(intent, [])
    uids = {d.drink_uid for d in resp.drinks}
    assert len(uids) == 2


def test_unknown_strength_without_any_source_asks():
    intent = IntentResult(drinks=[_drink(drink_name='квасной эликсир')])
    resp = assemble(intent, [])
    assert resp.status == 'needs_clarification'
    assert resp.questions[0].field == 'strength'


def test_missing_time_keeps_drink_with_question():
    # напиток без времени возвращается с пустыми полями - фронт спросит пикером
    intent = IntentResult(drinks=[_drink(minutes_ago=None, clock_time=None)])
    resp = assemble(intent, [])
    assert resp.questions[0].field == 'time'
    assert len(resp.drinks) == 1
    assert resp.drinks[0].minutes_ago is None
    assert resp.drinks[0].clock_time is None


def test_both_times_set_prefers_minutes_ago():
    intent = IntentResult(drinks=[_drink(minutes_ago=30, clock_time='20:30')])
    resp = assemble(intent, [])
    assert resp.drinks[0].minutes_ago == 30
    assert resp.drinks[0].clock_time is None
    assert not resp.questions


def test_invalid_clock_time_treated_as_missing():
    intent = IntentResult(drinks=[_drink(minutes_ago=None, clock_time='25:99')])
    resp = assemble(intent, [])
    assert resp.questions[0].field == 'time'
    assert resp.drinks[0].minutes_ago is None
    assert resp.drinks[0].clock_time is None


def test_valid_clock_time():
    intent = IntentResult(drinks=[_drink(minutes_ago=None, clock_time='20:30')])
    resp = assemble(intent, [])
    assert resp.drinks[0].clock_time == '20:30'
    assert resp.drinks[0].minutes_ago is None


def test_volume_clamped():
    intent = IntentResult(drinks=[_drink(quantity=20, unit_volume_liters=0.5)])  # 10 л
    resp = assemble(intent, [])
    assert resp.drinks[0].volume == 5.0
    assert any('ограничен' in n for n in resp.notes)


def test_strength_clamped():
    intent = IntentResult(drinks=[_drink(drink_name='самогон', strength_percent=120.0)])
    resp = assemble(intent, [])
    assert resp.drinks[0].strength == 96.0


def test_empty_intent():
    resp = assemble(IntentResult(drinks=[]), [])
    assert resp.status == 'empty'


def test_max_drinks_per_request():
    intent = IntentResult(drinks=[_drink(raw_description=f'пиво {i}', drink_name='пиво') for i in range(10)])
    resp = assemble(intent, [])
    assert len(resp.drinks) == 5  # settings.max_drinks_per_request по умолчанию
