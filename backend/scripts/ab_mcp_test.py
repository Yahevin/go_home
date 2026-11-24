"""A/B-диагностика пустых ответов web_search_prime (MCP-поиск z.ai).

Запуск: cd backend && uv run python scripts/ab_mcp_test.py
Сравнивает выдачу при разных clientInfo.name на одинаковых запросах.
"""
import asyncio
import json
import logging
import os

import httpx
from dotenv import load_dotenv

logging.basicConfig(level=logging.WARNING)
load_dotenv()

key = os.environ.get('ZAI_API_KEY', '')
url = 'https://api.z.ai/api/mcp/web_search_prime/mcp'


def parse(resp: httpx.Response) -> list[dict]:
    if 'event-stream' in resp.headers.get('content-type', ''):
        chunks = [l[5:].strip() for l in resp.text.splitlines() if l.startswith('data:')]
        return [json.loads(c) for c in chunks if c and c != '[DONE]']
    return [resp.json()]


async def attempt(label: str, client_name: str) -> None:
    headers = {
        'Authorization': f'Bearer {key}',
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream',
    }
    init = {
        'jsonrpc': '2.0', 'id': 1, 'method': 'initialize',
        'params': {
            'protocolVersion': '2024-11-05', 'capabilities': {},
            'clientInfo': {'name': client_name, 'version': '0.1'},
        },
    }
    call = {
        'jsonrpc': '2.0', 'id': 2, 'method': 'tools/call',
        'params': {'name': 'web_search_prime',
                   'arguments': {'search_query': 'lost pumpkin beer крепость'}},
    }

    async with httpx.AsyncClient(timeout=25) as client:
        resp = await client.post(url, headers=headers, json=init)
        if session := resp.headers.get('mcp-session-id'):
            headers['mcp-session-id'] = session
        await client.post(url, headers=headers, json={'jsonrpc': '2.0', 'method': 'notifications/initialized'})
        resp = await client.post(url, headers=headers, json=call)
        total = sum(
            len(item.get('text', ''))
            for msg in parse(resp)
            for item in msg.get('result', {}).get('content', [])
        )
        print(f'{label}: длина={total}')


async def main() -> None:
    if not key:
        print('ZAI_API_KEY не задан (см. .env)')
        return
    await attempt('A: "go-home-assistant" (старое имя модуля)', 'go-home-assistant')
    await asyncio.sleep(1)
    await attempt('B: "go-home"              (текущее)        ', 'go-home')
    await asyncio.sleep(1)
    await attempt('C: "claude-code"          (поддерживаемый)  ', 'claude-code')


if __name__ == '__main__':
    asyncio.run(main())
