"""Tiny in-memory rate limiter (per process). Swap for Redis when running several workers."""
import time
from collections import defaultdict, deque

from fastapi import HTTPException, status

_hits: dict[str, deque] = defaultdict(deque)


def _prune(key: str, window: int) -> deque:
    q = _hits[key]
    now = time.monotonic()
    while q and now - q[0] > window:
        q.popleft()
    return q


def record(key: str) -> None:
    _hits[key].append(time.monotonic())


def ensure_not_blocked(key: str, limit: int, window: int, message: str) -> None:
    if len(_prune(key, window)) >= limit:
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, message)


def hit(key: str, limit: int, window: int, message: str = "Too many requests. Try again later.") -> None:
    """Count one request and reject it when over the limit."""
    ensure_not_blocked(key, limit, window, message)
    record(key)


def clear(key: str) -> None:
    _hits.pop(key, None)
