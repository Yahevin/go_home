from crewai import Task

from app.crew.agents import INTENT_AGENT, SEARCHER_AGENT
from app.crew.models import AbvLookupList, IntentResult

INTENT_TASK = Task(
    description=(
        'Разбери фразу пользователя о выпитом.\n'
        'Правила:\n'
        '- объём указывай НА ЕДИНИЦУ в литрах (бокал=0.5, стакан=0.25, рюмка=0.05, '
        'чашка=0.2, «поллитра»=0.5, «чекушка»=0.25, «сотка»=0.1); количество единиц — отдельно в quantity;\n'
        '- если крепость не названа — ставь strength_percent=null, но точно опиши напиток в drink_name;\n'
        '- время: «час назад» → minutes_ago=60; «в 20:30» → clock_time="20:30"; '
        'времени нет в фразе — оба поля null;\n'
        '- не выдумывай напитки, которых нет во фразе; пустая или нерелевантная фраза — пустой список.\n\n'
        'Фраза: "{message}"'
    ),
    expected_output='JSON со списком выпитых напитков по заданной схеме',
    agent=INTENT_AGENT,
    output_pydantic=IntentResult,
)

SEARCHER_TASK = Task(
    description=(
        'Найди типичную крепость в градусах (% об.) для каждого напитка из списка:\n{names}\n\n'
        'Формулируй поисковые запросы по-русски, например: «жигулёвское пиво сколько градусов крепость». '
        'Если поиски не дали уверенного числа — верни для этого напитка strength_percent=null.'
    ),
    expected_output='JSON со списком найденных крепостей по заданной схеме',
    agent=SEARCHER_AGENT,
    output_pydantic=AbvLookupList,
)
