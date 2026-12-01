import asyncio
import logging

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.crew.pipeline import ZaiKeyMissingError, run_parse
from app.rate_limit import RateLimiter
from app.schemas import ParseRequest, ParseResponse

# crewai/litellm очень разговорчивы в логах
for noisy in ('httpx', 'litellm', 'crewai'):
    logging.getLogger(noisy).setLevel(logging.WARNING)

# секундомер стадий пайплайна: узкие места видно сразу
logging.basicConfig(level=logging.INFO, format='%(asctime)s %(name)s %(message)s')

app = FastAPI(title='go-home assistant', version='0.1.0')
limiter = RateLimiter(settings.rate_limit_per_hour, settings.rate_limit_burst_per_minute)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.origins,
    allow_credentials=False,
    allow_methods=['POST', 'OPTIONS'],
    allow_headers=['Content-Type', 'X-Api-Token'],
)


def _client_ip(request: Request) -> str:
    """За прокси реальный IP — в первом X-Forwarded-For."""
    forwarded = request.headers.get('x-forwarded-for')
    if forwarded:
        return forwarded.split(',')[0].strip()
    return request.client.host if request.client else 'unknown'


@app.get('/healthz')
def healthz() -> dict:
    """Для Docker HEALTHCHECK и проверки живости — без лимитов и авторизации."""
    return {'status': 'ok'}


@app.post('/api/assistant/parse', response_model=ParseResponse)
async def parse(req: ParseRequest, request: Request) -> ParseResponse:
    if not limiter.check(_client_ip(request)):
        raise HTTPException(status_code=429, detail='Слишком много запросов — попробуй через минуту')

    if settings.assistant_api_token and request.headers.get('X-Api-Token') != settings.assistant_api_token:
        raise HTTPException(status_code=401, detail='Неверный токен')

    try:
        return await asyncio.wait_for(run_parse(req.message, req.history), timeout=settings.request_timeout_seconds)
    except ZaiKeyMissingError:
        raise HTTPException(status_code=503, detail='Бекенд не настроен: отсутствует ZAI_API_KEY')
    except asyncio.TimeoutError:
        raise HTTPException(status_code=504, detail='Не успели разобрать фразу — попробуй ещё раз')
    except Exception:
        raise HTTPException(status_code=502, detail='Ошибка разбора фразы — попробуй позже')
