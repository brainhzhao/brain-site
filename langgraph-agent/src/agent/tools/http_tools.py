"""HTTP tools with anti-SSRF protection.

When HTTP_BLOCK_INTERNAL is enabled, requests that resolve to private,
loopback, link-local, or reserved networks are refused. This follows the
security requirement to deny internal network access by default.
"""
from __future__ import annotations

import ipaddress
import socket
from urllib.parse import urlparse

import httpx
from langchain_core.tools import BaseTool, tool

from ..config import Settings

# Extra explicitly-blocked leading octets per security policy.
_BLOCKED_PREFIXES = ("9.", "10.", "11.", "21.", "30.")


def _is_internal(host: str) -> bool:
    """Return True if the host resolves to a non-public address."""
    try:
        infos = socket.getaddrinfo(host, None)
    except socket.gaierror:
        # Cannot resolve -> treat as unsafe.
        return True
    for info in infos:
        ip_str = info[4][0]
        try:
            ip = ipaddress.ip_address(ip_str)
        except ValueError:
            return True
        if (
            ip.is_private
            or ip.is_loopback
            or ip.is_link_local
            or ip.is_reserved
            or ip.is_multicast
            or ip.is_unspecified
        ):
            return True
        if any(ip_str.startswith(p) for p in _BLOCKED_PREFIXES):
            return True
    return False


def get_http_tools(settings: Settings) -> list[BaseTool]:
    block_internal = settings.http_block_internal

    def _guard(url: str) -> str | None:
        parsed = urlparse(url)
        if parsed.scheme not in ("http", "https"):
            return f"Refused: only http/https URLs are allowed, got {parsed.scheme!r}."
        if not parsed.hostname:
            return "Refused: URL has no host."
        if block_internal and _is_internal(parsed.hostname):
            return (
                "BLOCKED: target resolves to an internal/private address "
                "(anti-SSRF). Set HTTP_BLOCK_INTERNAL=false only if you trust it."
            )
        return None

    @tool
    def http_get(url: str, max_chars: int = 12000) -> str:
        """HTTP GET a public URL and return status + body (text).

        Args:
            url: Absolute http/https URL.
            max_chars: Truncate the body beyond this length.
        """
        blocked = _guard(url)
        if blocked:
            return blocked
        try:
            with httpx.Client(follow_redirects=True, timeout=30) as client:
                resp = client.get(url, headers={"User-Agent": "langgraph-agent/0.1"})
            body = resp.text[:max_chars]
            return f"status={resp.status_code}\ncontent-type={resp.headers.get('content-type','')}\n\n{body}"
        except Exception as exc:
            return f"ERROR: {exc}"

    @tool
    def http_post_json(url: str, json_body: dict, max_chars: int = 12000) -> str:
        """HTTP POST a JSON payload to a public URL and return status + body.

        Args:
            url: Absolute http/https URL.
            json_body: JSON-serializable dict to send as the request body.
            max_chars: Truncate the response body beyond this length.
        """
        blocked = _guard(url)
        if blocked:
            return blocked
        try:
            with httpx.Client(follow_redirects=True, timeout=30) as client:
                resp = client.post(
                    url,
                    json=json_body,
                    headers={"User-Agent": "langgraph-agent/0.1"},
                )
            return f"status={resp.status_code}\n\n{resp.text[:max_chars]}"
        except Exception as exc:
            return f"ERROR: {exc}"

    return [http_get, http_post_json]
