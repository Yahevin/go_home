from crewai.tools import BaseTool
from ddgs import DDGS

from app.config import settings


class WebSearchTool(BaseTool):
    """Веб-поиск (DuckDuckGo) для searcher-агента — без ключей и регистраций."""

    name: str = 'web_search'
    description: str = (
        'Поиск в интернете через DuckDuckGo. Аргумент: поисковый запрос (лучше по-русски). '
        'Возвращает заголовки, ссылки и сниппеты выдачи.'
    )

    def _run(self, search_query: str) -> str:
        try:
            with DDGS(timeout=settings.search_timeout_seconds) as ddgs:
                rows = list(ddgs.text(search_query, region='ru-ru', max_results=5))
        except Exception as e:  # ddgs периодически капризничает — агент должен знать, что поиск не удался
            return f'Поиск не удался: {e}'

        if not rows:
            return 'Поиск не дал результатов.'

        return '\n\n'.join(
            f"{row.get('title', '')}\n{row.get('href') or row.get('url', '')}\n{row.get('body', '')}"
            for row in rows
        )
