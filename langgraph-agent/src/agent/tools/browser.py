"""Browser UI automation tools built on Playwright (sync API).

Two operating modes:

1. LAUNCH mode (default): the agent launches its own Chromium instance
   (headless on servers). Good for isolated, reproducible web tasks.

2. TAKEOVER mode (CDP): when ``BROWSER_CDP_URL`` is set, the agent CONNECTS to
   an already-running Chrome over the DevTools Protocol and drives the user's
   *existing* browser -- current tabs, cookies and login state included.

   Start Chrome with a debugging port first, e.g.:
       Google Chrome --remote-debugging-port=9222 \
           --user-data-dir="$HOME/.chrome-agent"
   then set BROWSER_CDP_URL=http://localhost:9222

A single browser + "current page" is kept alive across tool calls via a
module-level manager so a multi-step task operates on one continuous session.

Requires the optional dependency group:
    pip install '.[browser]'
    playwright install chromium
"""
from __future__ import annotations

from pathlib import Path

from langchain_core.tools import BaseTool, tool

from ..config import Settings
from ..logging_config import get_logger

logger = get_logger(__name__)


class BrowserManager:
    """Launches or connects to a browser and tracks the active page/tab."""

    def __init__(
        self,
        headless: bool = True,
        browser_type: str = "chromium",
        cdp_url: str = "",
        screenshot_dir: Path | None = None,
    ) -> None:
        self.headless = headless
        self.browser_type = browser_type
        self.cdp_url = cdp_url
        self.screenshot_dir = screenshot_dir or Path("screenshots")
        self._pw = None
        self._browser = None
        self._context = None
        self._page = None
        self._connected = False  # True when attached via CDP (do not close user's browser)

    # -- lifecycle ---------------------------------------------------------
    def _ensure(self):
        if self._page is not None:
            return
        from playwright.sync_api import sync_playwright

        self._pw = sync_playwright().start()

        if self.cdp_url:
            # TAKEOVER: attach to the user's running Chrome.
            self._browser = self._pw.chromium.connect_over_cdp(self.cdp_url)
            self._connected = True
            # Reuse the existing (default) context so login state is available.
            contexts = self._browser.contexts
            self._context = contexts[0] if contexts else self._browser.new_context()
            pages = self._context.pages
            # Pick the last (usually the front-most / most recently used) tab.
            self._page = pages[-1] if pages else self._context.new_page()
            logger.info(
                "Connected to existing browser via CDP %s (%d tab(s))",
                self.cdp_url,
                len(pages),
            )
        else:
            # LAUNCH: our own fresh browser.
            launcher = getattr(self._pw, self.browser_type)
            self._browser = launcher.launch(headless=self.headless)
            self._context = self._browser.new_context()
            self._page = self._context.new_page()
            logger.info("Launched %s (headless=%s)", self.browser_type, self.headless)

    def page(self):
        """Return the current active page, initializing on first use."""
        self._ensure()
        return self._page

    def pages(self) -> list:
        """Return all open tabs in the current context."""
        self._ensure()
        return list(self._context.pages)

    def switch(self, index: int):
        """Make tab ``index`` the active page and bring it to front."""
        pages = self.pages()
        if index < 0 or index >= len(pages):
            raise IndexError(f"tab index {index} out of range (0..{len(pages) - 1})")
        self._page = pages[index]
        try:
            self._page.bring_to_front()
        except Exception:  # pragma: no cover - best effort
            pass
        return self._page

    def close(self) -> None:
        try:
            # Never close a browser we merely attached to -- it's the user's.
            if self._browser and not self._connected:
                self._browser.close()
            if self._pw:
                self._pw.stop()
        finally:
            self._pw = self._browser = self._context = self._page = None
            self._connected = False


_manager: BrowserManager | None = None


def _get_manager(settings: Settings) -> BrowserManager:
    global _manager
    if _manager is None:
        _manager = BrowserManager(
            headless=settings.browser_headless,
            browser_type=settings.browser_type,
            cdp_url=settings.browser_cdp_url,
            screenshot_dir=settings.workdir_path / "screenshots",
        )
    return _manager


def get_browser_tools(settings: Settings) -> list[BaseTool]:
    # Import here so a missing Playwright install raises ImportError and the
    # registry can disable this group gracefully.
    import playwright.sync_api  # noqa: F401

    mgr = _get_manager(settings)

    @tool
    def browser_list_tabs() -> str:
        """List all open browser tabs as 'index: title -> url'.

        Useful in takeover mode to see the user's existing tabs before acting.
        The currently active tab is marked with '*'.
        """
        pages = mgr.pages()
        active = mgr.page()
        lines = []
        for i, p in enumerate(pages):
            mark = "*" if p is active else " "
            try:
                title = p.title()
            except Exception:
                title = "(unavailable)"
            lines.append(f"{mark}{i}: {title[:60]} -> {p.url}")
        return "\n".join(lines) if lines else "(no open tabs)"

    @tool
    def browser_switch_tab(index: int) -> str:
        """Switch the active tab that subsequent actions operate on.

        Args:
            index: Tab index from browser_list_tabs (0-based).
        """
        try:
            page = mgr.switch(index)
        except IndexError as exc:
            return str(exc)
        return f"Switched to tab {index}: {page.title()[:60]} -> {page.url}"

    @tool
    def browser_navigate(url: str) -> str:
        """Open a URL in the active tab and wait for it to load.

        Args:
            url: Absolute http/https URL to visit.
        """
        page = mgr.page()
        page.goto(url, wait_until="domcontentloaded", timeout=30000)
        return f"Navigated to {page.url} | title: {page.title()}"

    @tool
    def browser_click(selector: str) -> str:
        """Click the first element matching a CSS selector or text.

        Use CSS (e.g. 'button#submit', '.login') or Playwright text engine
        (e.g. 'text=Sign in').

        Args:
            selector: CSS selector or 'text=...' locator.
        """
        page = mgr.page()
        page.click(selector, timeout=15000)
        return f"Clicked: {selector} | now at {page.url}"

    @tool
    def browser_type(selector: str, text: str, submit: bool = False) -> str:
        """Type text into an input matched by selector, optionally pressing Enter.

        Args:
            selector: CSS selector of the input/textarea.
            text: The text to type.
            submit: If true, press Enter after typing.
        """
        page = mgr.page()
        page.fill(selector, text, timeout=15000)
        if submit:
            page.press(selector, "Enter")
        return f"Typed into {selector}" + (" and submitted" if submit else "")

    @tool
    def browser_read_text(selector: str = "body", max_chars: int = 8000) -> str:
        """Return the visible text of an element (default: whole page body).

        Args:
            selector: CSS selector to read text from.
            max_chars: Truncate output beyond this length.
        """
        page = mgr.page()
        text = page.inner_text(selector, timeout=15000)
        return text[:max_chars]

    @tool
    def browser_get_links(max_links: int = 40) -> str:
        """List clickable links on the active tab as 'text -> href'.

        Args:
            max_links: Maximum number of links to return.
        """
        page = mgr.page()
        anchors = page.eval_on_selector_all(
            "a[href]",
            "els => els.map(e => ({t: e.innerText.trim(), h: e.href}))",
        )
        lines = [f"{a['t'][:60]} -> {a['h']}" for a in anchors if a["t"]][:max_links]
        return "\n".join(lines) if lines else "(no links found)"

    @tool
    def browser_screenshot(name: str = "screenshot") -> str:
        """Capture a screenshot of the active tab to the workspace.

        Args:
            name: File name stem (without extension).
        """
        page = mgr.page()
        out_dir = settings.workdir_path / "screenshots"
        out_dir.mkdir(parents=True, exist_ok=True)
        path = out_dir / f"{name}.png"
        page.screenshot(path=str(path), full_page=True)
        return f"Saved screenshot: {path}"

    @tool
    def browser_wait_for(selector: str, timeout_seconds: int = 15) -> str:
        """Wait until an element appears (useful after navigation/clicks).

        Args:
            selector: CSS selector to wait for.
            timeout_seconds: Max seconds to wait.
        """
        page = mgr.page()
        page.wait_for_selector(selector, timeout=timeout_seconds * 1000)
        return f"Element appeared: {selector}"

    return [
        browser_list_tabs,
        browser_switch_tab,
        browser_navigate,
        browser_click,
        browser_type,
        browser_read_text,
        browser_get_links,
        browser_screenshot,
        browser_wait_for,
    ]
