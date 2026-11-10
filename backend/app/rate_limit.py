import time
from collections import defaultdict, deque


class RateLimiter:
    """Простой in-process sliding window по IP — без внешних зависимостей.

    Два окна: часовое (rate_limit_per_hour) и минутный бёрст (rate_limit_burst_per_minute).
    Для одиночного сервиса на одного пользователя этого достаточно.
    """

    _MAX_TRACKED_IPS = 10_000  # защита от роста словаря — при переполнении просто сбрасываем

    def __init__(self, per_hour: int, burst_per_minute: int):
        self._per_hour = per_hour
        self._burst = burst_per_minute
        self._hour: defaultdict[str, deque[float]] = defaultdict(deque)
        self._minute: defaultdict[str, deque[float]] = defaultdict(deque)

    def check(self, ip: str) -> bool:
        """True — запрос разрешён (и засчитан), False — лимит исчерпан."""
        now = time.monotonic()
        if len(self._hour) > self._MAX_TRACKED_IPS:
            self._hour.clear()
            self._minute.clear()

        hour, minute = self._hour[ip], self._minute[ip]
        while hour and now - hour[0] >= 3600:
            hour.popleft()
        while minute and now - minute[0] >= 60:
            minute.popleft()

        if len(hour) >= self._per_hour or len(minute) >= self._burst:
            return False

        hour.append(now)
        minute.append(now)
        return True
