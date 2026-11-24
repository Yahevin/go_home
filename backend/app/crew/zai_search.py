"""Веб-поиск через встроенный MCP-сервер z.ai (web_search_prime).

Эксклюзив GLM Coding Plan: тарифицируется кредитами плана, внешних ключей не нужно.
Поиск чувствителен к формулировке запроса (часть вариантов возвращается пустой),
поэтому на одной MCP-сессии пробуем несколько формулировок до первой непустой выдачи.
"""

import json

import httpx

from app.config import settings


class EmptySearchError(RuntimeError):
    """Все формулировки запроса вернули пустую выдачу."""


def _parse_messages(resp: httpx.Response) -> list[dict]:
    """Ответ приходит либо JSON-ом, либо SSE-потоком data:-строк."""
    if 'event-stream' in resp.headers.get('content-type', ''):
        chunks = [line[5:].strip() for line in resp.text.splitlines() if line.startswith('data:')]
        return [json.loads(chunk) for chunk in chunks if chunk and chunk != '[DONE]']
    return [resp.json()]


def _format_results(raw: str) -> str:
    """Выдача тула бывает дважды закодирована в JSON (строка со строкой с массивом),
    поэтому разворачиваем до списка; при неожиданном формате отдаем как есть."""
    try:
        results = json.loads(raw)
        if isinstance(results, str):
            results = json.loads(results)
    except json.JSONDecodeError:
        return raw

    if not isinstance(results, list):
        return raw

    return '\n\n'.join(
        f"{row.get('title', '')}\n{row.get('link', '')}\n{row.get('content', '')}"
        for row in results
        if isinstance(row, dict)
    )


async def _mcp_initialize(client: httpx.AsyncClient, headers: dict) -> None:
    init = await client.post(
        settings.zai_search_mcp_url,
        headers=headers,
        json={
            'jsonrpc': '2.0',
            'id': 1,
            'method': 'initialize',
            'params': {
                'protocolVersion': '2024-11-05',
                'capabilities': {},
                'clientInfo': {'name': 'go-home-assistant', 'version': '0.1'},
            },
        },
    )
    init.raise_for_status()
    if session := init.headers.get('mcp-session-id'):
        headers['mcp-session-id'] = session

    # уведомление без ответа - сервер ждет его перед tools/call
    await client.post(
        settings.zai_search_mcp_url,
        headers=headers,
        json={'jsonrpc': '2.0', 'method': 'notifications/initialized'},
    )


async def _mcp_search_once(client: httpx.AsyncClient, headers: dict, query: str) -> str:
    call = await client.post(
        settings.zai_search_mcp_url,
        headers=headers,
        json={
            'jsonrpc': '2.0',
            'id': 2,
            'method': 'tools/call',
            'params': {'name': 'web_search_prime', 'arguments': {'search_query': query[:70]}},
        },
    )
    call.raise_for_status()

    parts = []
    for message in _parse_messages(call):
        for item in message.get('result', {}).get('content', []):
            if item.get('type') == 'text' and item.get('text'):
                parts.append(_format_results(item['text']))

    text = '\n\n'.join(part for part in parts if part)
    if not text:
        raise EmptySearchError('пустая выдача')

    return text


async def zai_web_search(queries: str | list[str]) -> str:
    """Ищет по списку формулировок (или одной строке), возвращает первую непустую выдачу."""
    variants = [queries] if isinstance(queries, str) else queries
    headers = {
        'Authorization': f'Bearer {settings.zai_api_key}',
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream',
    }

    errors: list[str] = []
    async with httpx.AsyncClient(timeout=settings.search_timeout_seconds + 10) as client:
        try:
            await _mcp_initialize(client, headers)
        except Exception as e:
            raise RuntimeError(f'MCP-handshake не удался: {e}') from e

        for query in variants:
            try:
                return await _mcp_search_once(client, headers, query)
            except Exception as e:
                errors.append(f'{query[:70]!r}: {e}')

    raise EmptySearchError('; '.join(errors[-3:]))
