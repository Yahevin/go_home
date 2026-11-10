"""Ручной smoke-тест: несколько живых фраз против локального сервера.

Запуск: uv run python scripts/smoke_test.py [base_url]
По умолчанию http://localhost:8000. Требует настроенный .env с ZAI_API_KEY на сервере.
"""

import json
import sys

import httpx

BASE_URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8000'

PHRASES = [
    'час назад выпил два бокала пива и рюмку водки',
    'вечером жиганул жигуля и вермута, в 20:30',
    'выпил пива',  # ожидаем needs_clarification по объёму
]

with httpx.Client(timeout=90) as client:
    for phrase in PHRASES:
        print(f'\n>>> {phrase}')
        resp = client.post(f'{BASE_URL}/api/assistant/parse', json={'message': phrase})
        print(f'HTTP {resp.status_code}')
        print(json.dumps(resp.json(), ensure_ascii=False, indent=2))
