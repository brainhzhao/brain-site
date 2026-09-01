"""Desktop UI automation tools built on pyautogui.

Enables the agent to control the physical desktop: move/click the mouse, type
on the keyboard, press hotkeys, and screenshot the screen. Requires a
graphical display and the optional dependency group:
    pip install '.[desktop]'

Safety: pyautogui's failsafe is enabled -- slamming the mouse to a screen
corner aborts automation. Clicks are bounded to the actual screen size.
"""
from __future__ import annotations

from langchain_core.tools import BaseTool, tool

from ..config import Settings
from ..logging_config import get_logger

logger = get_logger(__name__)


def get_desktop_tools(settings: Settings) -> list[BaseTool]:
    # Import at build time so missing dep / no-display raises and the registry
    # disables this group gracefully.
    import pyautogui

    pyautogui.FAILSAFE = True
    pyautogui.PAUSE = 0.2
    screen_w, screen_h = pyautogui.size()

    def _clamp(x: int, y: int) -> tuple[int, int]:
        return max(0, min(x, screen_w - 1)), max(0, min(y, screen_h - 1))

    @tool
    def desktop_screen_info() -> str:
        """Return the screen resolution and current mouse position."""
        x, y = pyautogui.position()
        return f"screen={screen_w}x{screen_h}; mouse=({x},{y})"

    @tool
    def desktop_screenshot(name: str = "desktop") -> str:
        """Capture a full-screen screenshot to the workspace.

        Args:
            name: File name stem (without extension).
        """
        out_dir = settings.workdir_path / "screenshots"
        out_dir.mkdir(parents=True, exist_ok=True)
        path = out_dir / f"{name}.png"
        pyautogui.screenshot(str(path))
        return f"Saved desktop screenshot: {path}"

    @tool
    def desktop_click(x: int, y: int, button: str = "left", clicks: int = 1) -> str:
        """Move the mouse to (x, y) and click.

        Args:
            x: X coordinate in pixels.
            y: Y coordinate in pixels.
            button: 'left', 'right', or 'middle'.
            clicks: Number of clicks (2 = double-click).
        """
        cx, cy = _clamp(x, y)
        pyautogui.click(x=cx, y=cy, clicks=clicks, button=button)
        return f"Clicked {button} x{clicks} at ({cx},{cy})"

    @tool
    def desktop_move(x: int, y: int, duration: float = 0.3) -> str:
        """Move the mouse cursor to (x, y) over the given duration.

        Args:
            x: X coordinate in pixels.
            y: Y coordinate in pixels.
            duration: Seconds for the movement (smoothness).
        """
        cx, cy = _clamp(x, y)
        pyautogui.moveTo(cx, cy, duration=max(0.0, min(duration, 3.0)))
        return f"Moved to ({cx},{cy})"

    @tool
    def desktop_type(text: str, interval: float = 0.02) -> str:
        """Type text with the keyboard at the current focus.

        Args:
            text: Text to type.
            interval: Seconds between keystrokes.
        """
        pyautogui.write(text, interval=max(0.0, min(interval, 0.5)))
        return f"Typed {len(text)} characters"

    @tool
    def desktop_hotkey(keys: str) -> str:
        """Press a keyboard hotkey combination.

        Args:
            keys: Plus-separated keys, e.g. 'ctrl+c', 'command+space', 'enter'.
        """
        parts = [k.strip() for k in keys.split("+") if k.strip()]
        pyautogui.hotkey(*parts)
        return f"Pressed hotkey: {keys}"

    @tool
    def desktop_scroll(amount: int) -> str:
        """Scroll vertically. Positive scrolls up, negative scrolls down.

        Args:
            amount: Scroll clicks (e.g. -500 to scroll down).
        """
        pyautogui.scroll(amount)
        return f"Scrolled {amount}"

    return [
        desktop_screen_info,
        desktop_screenshot,
        desktop_click,
        desktop_move,
        desktop_type,
        desktop_hotkey,
        desktop_scroll,
    ]
