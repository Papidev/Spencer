"""Human-readable log of what the background workers are doing, kept in memory only."""

import time
from collections import deque
from typing import Any, Literal

Level = Literal["info", "ok", "warn", "error"]

# ponytail: process-local ring buffer, lost on restart; persist only if history must survive.
_events: deque[dict[str, Any]] = deque(maxlen=300)
_next_id = 1


def log(text: str, level: Level = "info") -> None:
    global _next_id
    _events.append({"id": _next_id, "time": time.time(), "level": level, "text": text})
    _next_id += 1


def since(after: int = 0) -> list[dict[str, Any]]:
    return [event for event in _events if event["id"] > after]
