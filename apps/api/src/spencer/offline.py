"""Errors that mean a local service is down, not that one product failed."""

import httpx


class SearchUnavailable(Exception):
    pass


class ModelUnavailable(SearchUnavailable):
    """The configured Ollama model is not installed locally."""


# Workers pause on these instead of spending a product's retry attempts.
OFFLINE = (httpx.ConnectError, ModelUnavailable)
PAUSE_SECONDS = 60
