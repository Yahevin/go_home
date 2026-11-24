"""Тесты разбора выдачи web_search_prime - включая двойное JSON-кодирование."""

import json

from app.crew.zai_search import _format_results, _parse_messages


def make_sse(payload: dict) -> str:
    return 'id:1\nevent:message\ndata:' + json.dumps(payload, ensure_ascii=False)


def test_format_plain_array():
    raw = json.dumps([{'title': 'T', 'link': 'L', 'content': 'C'}], ensure_ascii=False)
    assert _format_results(raw) == 'T\nL\nC'


def test_format_double_encoded_array():
    # реальный формат тула: строка, содержащая JSON-массив
    inner = json.dumps([{'title': 'Jaws', 'link': 'https://x', 'content': 'ABV 6.9%'}], ensure_ascii=False)
    double = json.dumps(inner, ensure_ascii=False)
    formatted = _format_results(double)
    assert 'Jaws' in formatted
    assert 'ABV 6.9%' in formatted


def test_format_non_json_passthrough():
    assert _format_results('просто текст') == 'просто текст'


def test_parse_sse_stream():
    body = make_sse({'jsonrpc': '2.0', 'id': 2, 'result': {'content': [{'type': 'text', 'text': 'hi'}]}})
    messages = _parse_messages(_FakeResponse(body, 'text/event-stream'))
    assert messages[0]['result']['content'][0]['text'] == 'hi'


def test_parse_plain_json():
    messages = _parse_messages(_FakeResponse('{"a": 1}', 'application/json'))
    assert messages == [{'a': 1}]


class _FakeResponse:
    def __init__(self, text: str, content_type: str):
        self.text = text
        self.headers = {'content-type': content_type}

    def json(self) -> dict:
        return json.loads(self.text)
