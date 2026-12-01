from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Вся конфигурация из env / файла backend/.env (см. .env.example)."""

    model_config = SettingsConfigDict(env_file='.env', env_file_encoding='utf-8', extra='ignore')

    # доступ к z.ai; ключ может быть пустым — тогда /parse честно ответит 503, а /healthz продолжит работать
    zai_api_key: str = ''
    zai_base_url: str = 'https://api.z.ai/api/coding/paas/v4'
    # glm-5.4: по замерам быстрее и стабильнее flash (меньше ретраев на структурированном выводе)
    zai_model: str = 'glm-5.4'
    # встроенный веб-поиск Coding Plan (MCP-сервер web_search_prime)
    zai_search_mcp_url: str = 'https://api.z.ai/api/mcp/web_search_prime/mcp'

    allowed_origins: str = 'https://yahevin.github.io,http://localhost:3000'
    assistant_api_token: str | None = None

    rate_limit_per_hour: int = 10
    rate_limit_burst_per_minute: int = 3
    request_timeout_seconds: float = 75.0
    max_drinks_per_request: int = 5
    max_search_lookups: int = 3
    search_timeout_seconds: float = 15.0

    @property
    def origins(self) -> list[str]:
        return [o.strip() for o in self.allowed_origins.split(',') if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
