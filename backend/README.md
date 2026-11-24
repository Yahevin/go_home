# go_home backend — ассистент

Python-бекенд режима «ассистент» для PWA «go_home»: пользователь пишет фразу по-русски
(«час назад выпил два бокала пива и рюмку водки»), бекенд через LLM раскладывает её
на напитки и возвращает структурированный ответ для записи в протокол.

## Архитектура

```
POST /api/assistant/parse {message}
        │
        ▼
┌───────────────────── CrewAI ─────────────────────┐
│ intent-агент («Аналитик выпитого»)               │  GLM через z.ai
│   фраза → IntentResult: напитки, объём/ед.,      │
│   кол-во, крепость?, время                       │
│                                                  │
│ searcher-агент («Исследователь крепости»)        │  GLM + MCP-поиск z.ai
│   только для напитков без названной крепости:    │
│   веб-поиск типичных % об. («жигуль», «вермут»)  │
└──────────────────────────────────────────────────┘
        │
        ▼
модуль return (app/crew/assembler.py — чистый Python, без LLM):
  объём = кол-во × объём единицы, клампы, крепость:
  указана → найдена поиском → fallback-таблица → вопрос-уточнение
        │
        ▼
ParseResponse {status, drinks[], questions[], notes[]}
```

Ключевое решение: агенты отвечают за язык (понять фразу, найти факт),
а вся арифметика и валидация — детерминированный код, числа не проходят через LLM.

## LLM: z.ai (GLM)

По умолчанию используется **OpenAI-совместимый endpoint GLM Coding Plan**:
`https://api.z.ai/api/coding/paas/v4`, модель `glm-5.3-flash` (быстрая, экономит кредиты).

⚠️ Нюансы Coding Plan:
- план формально «ограничен официально поддерживаемыми инструментами» (Claude Code, Cline, …);
  работает технически, но з.ai может ужесточить правила — тогда просто переключись на
  обычный ключ API-платформы: `ZAI_BASE_URL=https://api.z.ai/api/paas/v4`;
- встроенный `web_search` z.ai недоступен на Coding Plan — поэтому searcher ищет через
  встроенный MCP-поиск z.ai `web_search_prime` (Кредиты плана, без внешних ключей),
  с fallback-таблицей типичных крепостей как страховкой;
- кредиты тратятся на 1–2 LLM-вызова на запрос (5-часовые и недельные лимиты).

## Запуск локально

```bash
cd backend
cp .env.example .env      # вписать ZAI_API_KEY
uv sync                   # создаст .venv по uv.lock
uv run uvicorn app.main:app --port 8000 --reload
```

Тесты (без сети): `uv run pytest`
Smoke по живым фразам: `uv run python scripts/smoke_test.py`

## Docker

```bash
cd backend
docker compose up --build -d
curl -s localhost:8000/healthz
```

## API

### `POST /api/assistant/parse`

```bash
curl -s localhost:8000/api/assistant/parse \
  -H 'Content-Type: application/json' \
  -d '{"message":"час назад выпил два бокала пива и рюмку водки"}'
```

```jsonc
{
  "status": "parsed",            // parsed | needs_clarification | empty
  "drinks": [
    { "volume": 1.0, "strength": 5.0, "percentage": 100,
      "raw_description": "два бокала пива", "minutes_ago": 60, "clock_time": null,
      "strength_source": "fallback" },   // specified | searched | fallback
    { "volume": 0.05, "strength": 40.0, "percentage": 100,
      "raw_description": "рюмка водки", "minutes_ago": 60, "clock_time": null,
      "strength_source": "specified" }
  ],
  "questions": [],               // уточнения при неоднозначности
  "notes": []                    // источник крепости, клампы и пр.
}
```

Единицы — как у `Drink` на фронте: объём в литрах, крепость в градусах.
Время — только относительное (`minutes_ago`) или `clock_time` «HH:MM»;
эпоху и дату резолвит фронт (правило «будущее время = вчера» уже есть в `resolvePickedTime`).
`uuid` и `timestamp` генерирует фронт.

### `GET /healthz` → `{"status":"ok"}` — для Docker HEALTHCHECK, без лимитов.

## Переменные окружения

См. [.env.example](.env.example). Основные: `ZAI_API_KEY`, `ZAI_BASE_URL`, `ZAI_MODEL`,
`ALLOWED_ORIGINS` (CORS, origin БЕЗ пути: `https://yahevin.github.io`), `ASSISTANT_API_TOKEN`
(опциональный `X-Api-Token`), лимиты `RATE_LIMIT_*`, таймауты.

## Деплой (GitHub)

`.github/workflows/backend.yml` при изменениях в `backend/**` собирает образ и пушит в GHCR:
`ghcr.io/yahevin/go_home-backend:latest` и `:sha-<commit>`.

GitHub Pages хостит только статику — запустить контейнер там нельзя. Запуск на любом
docker-хосте (VPS, домашний сервер, Render/Fly.io/Railway умеют тянуть образы из GHCR):

```bash
docker run -d --restart unless-stopped -p 8000:8000 \
  -e ZAI_API_KEY=... \
  ghcr.io/yahevin/go_home-backend:latest
```

## Безопасность и ограничения

- **CORS-allowlist** по `ALLOWED_ORIGINS` — с GitHub Pages ходит только фронт.
- **Rate limit** in-process: 10 запросов/час на IP, бёрст 3/мин.
- **`X-Api-Token`** — опциональная заглушка. Токен внутри бандла PWA ≠ защита
  (любой вытащит его из JS) — это только фильтр от случайных запросов; реальную защиту
  даёт связка rate limit + приватность endpoint'а.
- **Синхронный ответ**: полный разбор до ~60 с (intent + поиски); общий таймаут
  `REQUEST_TIMEOUT_SECONDS=75` → 504. Если понадобится быстрее — следующий шаг
  job-режим (202 + опрос `GET /jobs/{id}`).
- Кредиты Coding Plan: 1 запрос = 1–2 вызова LLM; при аккуратном личном использовании
  лимитов Lite-плана хватает с запасом.
