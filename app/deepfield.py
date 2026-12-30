#!/usr/bin/python3
"""Deep Field: a live universe behind your windows, a dock and the Tonight panel.

  deepfield.py            start it (this happens by itself when you log in)
  deepfield.py tonight    open or close the Tonight panel
  deepfield.py universe   open the universe with its controls
  deepfield.py down       minimise every window here
  deepfield.py up         bring them back
  deepfield.py quit       stop it
"""
import ctypes
import json
import os
import signal
import socket
import subprocess
import sys
import time
from pathlib import Path
from urllib.parse import quote

HERE = Path(__file__).resolve().parent
SOCKET = os.path.join(os.environ.get("XDG_RUNTIME_DIR", "/tmp"), "deepfield.sock")
CONFIG = Path.home() / ".config/deepfield.json"
COMMANDS = ("tonight", "universe", "down", "up", "quit")


def ask(command):
    with socket.socket(socket.AF_UNIX, socket.SOCK_DGRAM) as s:
        s.connect(SOCKET)
        s.send(command.encode())


if len(sys.argv) > 1:                                  # just passing on a command: quick, loads nothing else
    if sys.argv[1] not in COMMANDS:
        sys.exit(__doc__)
    try:
        ask(sys.argv[1])
    except OSError:
        sys.exit("Deep Field isn't running.")
    sys.exit()

import desktop  # noqa: E402  (first: it decides how windows are opened)
import gi  # noqa: E402

gi.require_version("WebKit2", "4.1")
from gi.repository import Gdk, GLib, Gtk, WebKit2  # noqa: E402

from dock import COSMIC, Dock  # noqa: E402
import swipe  # noqa: E402


BAR = COSMIC / "com.system76.CosmicPanel.Panel/v1"
AWAY = HERE / "bar-away"                               # there only while the bar is hidden for the full map
CLEAR, SOLID = "0.0", "0.94"                           # the bar's opacity over the wallpaper, and over a window


def log(*words):
    print("deepfield:", *words, file=sys.stderr, flush=True)


def config():
    """Your place, and "dock" or "swipe" set to true or false if you want something else than usual."""
    p = {"place": "Bengaluru", "lat": 12.97, "lon": 77.59}
    try:
        p.update(json.loads(CONFIG.read_text()))
    except FileNotFoundError:
        pass
    except (OSError, ValueError) as e:
        log(f"ignoring {CONFIG}: {e}")
    return p


def place():
    p = config()
    return quote(json.dumps({k: p[k] for k in ("place", "lat", "lon")}))


def set_bar(key, value, only_if):
    """Change one of the COSMIC bar's settings, but never one you have changed yourself."""
    if not desktop.COSMIC:
        return False
    file = BAR / key
    try:
        if file.read_text().strip() not in only_if:
            return False
        new = file.with_name(f".{key}.new")
        new.write_text(value)
        new.replace(file)
        return True
    except OSError as e:
        log("could not change the bar:", e)
        return False


def bar_away(away):
    """The bar hides under big windows by itself. For the full map it has to hide as well."""
    if away:
        if set_bar("autohide", "Always", ("OnOverlap",)):
            AWAY.touch()
    elif AWAY.exists():
        set_bar("autohide", "OnOverlap", ("Always",))
        AWAY.unlink()


# the one call PyGObject can't make without an extra package
CAIRO, GDK = ctypes.CDLL("libcairo.so.2"), ctypes.CDLL("libgdk-3.so.0")
CAIRO.cairo_region_create_rectangle.restype = ctypes.c_void_p
CAIRO.cairo_region_destroy.argtypes = [ctypes.c_void_p]
GDK.gdk_window_input_shape_combine_region.argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.c_int, ctypes.c_int]
capsule = ctypes.pythonapi.PyCapsule_GetPointer
capsule.restype, capsule.argtypes = ctypes.c_void_p, [ctypes.py_object, ctypes.c_char_p]


def pointer(obj):
    return capsule(obj.__gpointer__, None)


class Page:
    """One web page on a layer of the desktop."""

    def __init__(self, where, file, role, on_message, related=None, width=0):
        self.win = win = Gtk.Window()
        where.place(win, role, width)
        manager = WebKit2.UserContentManager()
        # sharing one web process between pages keeps memory down
        self.view = WebKit2.WebView(user_content_manager=manager, **({"related_view": related} if related else {}))
        manager.connect("script-message-received::deepfield",
                        lambda _m, r: on_message(r.get_js_value().to_string()))
        manager.register_script_message_handler("deepfield")
        self.view.connect("context-menu", lambda *a: True)
        self.uri = (HERE / file).as_uri()
        win.add(self.view)

    def clear(self):
        """See-through wherever the page draws nothing."""
        self.win.set_app_paintable(True)
        visual = self.win.get_screen().get_rgba_visual()
        if visual:
            self.win.set_visual(visual)
        self.view.set_background_color(Gdk.RGBA(0, 0, 0, 0))

    def takes_mouse(self, x, y, w, h):
        """Clicks outside this area go to whatever is behind."""
        window = self.win.get_window()
        if window:
            region = CAIRO.cairo_region_create_rectangle(ctypes.byref((ctypes.c_int * 4)(x, y, w, h)))
            GDK.gdk_window_input_shape_combine_region(pointer(window), region, 0, 0)
            CAIRO.cairo_region_destroy(region)
            window.invalidate_rect(None, True)         # the new area counts from the next drawn frame

    def js(self, code):
        self.view.evaluate_javascript(code, -1, None, None, None, None)


class DeepField:
    def __init__(self):
        self.mode, self.hidden, self.tonight, self.crashes = "desktop", [], None, []
        bar_away(False)                                # in case it was stopped while the map was open
        self.where, self.clearing, settings = desktop.place(), desktop.Clear(), config()
        self.wall = Page(self.where, "universe.html", "wallpaper", self.from_map)
        self.wall.view.connect("web-process-terminated", self.crashed)
        self.wall.win.connect("key-press-event", self.key)
        self.load()
        self.wall.win.show_all()
        self.live = self.strip = self.dock = None
        self.over, self.solid = False, None
        if settings.get("dock", not desktop.own_dock()) and self.wall.win.get_screen().is_composited():
            self.add_dock()
        self.connect_windows()
        self.pads = []
        if settings.get("swipe", not desktop.own_swipes()):
            self.find_pads()
        self.listen()

    def add_dock(self):
        self.strip = Page(self.where, "dock.html", "dock", self.from_dock, self.wall.view, 380)
        self.strip.clear()
        self.dock = Dock(self.strip, lambda: self.live, log)
        for widget in (self.strip.view, self.strip.win):
            widget.add_events(Gdk.EventMask.LEAVE_NOTIFY_MASK)
            widget.connect("leave-notify-event", self.dock_left)
        self.strip.view.load_uri(self.strip.uri)
        self.strip.win.show_all()
        self.strip.takes_mouse(0, 0, 1, 1)

    # ---- wallpaper ----
    def load(self):
        self.wall.view.load_uri(f"{self.wall.uri}#wallpaper{place()}")

    def crashed(self, *_):
        self.close_tonight()
        self.set_mode("desktop")
        self.crashes = [t for t in self.crashes if time.time() - t < 60] + [time.time()]
        if len(self.crashes) > 3:
            log("the map keeps crashing, so it was stopped")
            Gtk.main_quit()
        else:
            self.load()
            if self.dock:
                self.dock.ready = False
                self.strip.view.load_uri(self.strip.uri)

    def set_mode(self, mode):
        """desktop: behind everything. clean / explore: over the bars and windows."""
        front = mode != "desktop"
        if front != (self.mode != "desktop"):
            self.where.front(self.wall.win, front)
            if self.strip:
                self.where.aside(self.strip.win, front)
            bar_away(front)
        self.mode = mode
        self.raise_dock()
        self.wall.js(f"setView('{mode}')")

    def from_map(self, message):
        word, _, mode = message.partition(" ")
        if word == "view" and mode in ("desktop", "clean", "explore"):
            self.set_mode(mode)

    def key(self, _win, event):
        # handled here, not in the page, so Esc always gets you out
        if event.keyval == Gdk.KEY_Escape and self.mode != "desktop":
            self.set_mode("desktop")
            return True
        return False

    # ---- Tonight panel ----
    def toggle_tonight(self):
        if self.tonight:
            return self.close_tonight()
        if self.mode != "desktop":
            self.set_mode("desktop")
        page = self.tonight = Page(self.where, "tonight.html", "tonight", lambda _m: self.close_tonight(), self.wall.view)
        page.clear()
        page.win.connect("key-press-event", lambda _w, e: e.keyval == Gdk.KEY_Escape and (self.close_tonight() or True))
        page.view.load_uri(f"{page.uri}#{place()}")
        page.win.show_all()
        page.win.present()

    def close_tonight(self):
        if self.tonight:
            page, self.tonight = self.tonight, None
            GLib.idle_add(page.win.destroy)

    # ---- windows and dock ----
    def windows_changed(self):
        self.raise_dock()
        solid = bool(self.live and self.live.at_top())     # so the bar stays readable on top of a window
        if solid != self.solid:
            self.solid = solid
            set_bar("opacity", SOLID if solid else CLEAR, (CLEAR, SOLID))
        if self.dock:
            self.dock.show()
        return False

    def raise_dock(self):
        """A full-screen window is drawn over everything except the top layer, so the dock goes there meanwhile."""
        over = bool(self.live and self.strip and self.mode == "desktop" and self.live.full_screen())
        if over != self.over:
            self.over = over
            self.where.over(self.strip.win, over)

    def connect_windows(self):
        try:
            self.live = desktop.connect(lambda: GLib.idle_add(self.windows_changed))
        except (ImportError, ValueError) as e:         # no libwnck
            log("the dock can only start apps, because the open windows can't be read:", e)
            return False
        except (OSError, KeyError) as e:
            log("could not reach the windows:", e)
            GLib.timeout_add_seconds(5, self.connect_windows)
            return False
        if self.live and self.live.fileno() is not None:
            GLib.io_add_watch(self.live.fileno(), GLib.PRIORITY_DEFAULT, GLib.IO_IN | GLib.IO_HUP | GLib.IO_ERR, self.windows_ready, self.live)
        return self.windows_changed()

    def windows_ready(self, _fd, _condition, live):
        try:
            live.read()
            return True
        except OSError as e:
            log("lost the windows:", e)
            self.live = None
            GLib.timeout_add_seconds(2, self.connect_windows)
            return False

    def dock_left(self, _widget, event):
        if event.detail != Gdk.NotifyType.INFERIOR and event.mode == Gdk.CrossingMode.NORMAL:
            self.strip.js("left()")
        return False

    def from_dock(self, message):
        try:
            m = json.loads(message)
            if m.get("do") == "region":
                self.strip.takes_mouse(*m["r"])
            else:
                self.dock.message(m)
        except (OSError, ValueError, TypeError) as e:
            log("dock:", e)

    def windows(self, way):
        self.close_tonight()
        try:
            if self.clearing.works():
                self.clearing.go(way == "down")
            elif not self.live:
                return
            elif way == "down":
                self.hidden = self.live.minimise() or self.hidden
            elif self.hidden:
                self.live.restore(self.hidden)
                self.hidden = []
        except (OSError, ValueError, KeyError, StopIteration, ImportError, GLib.Error, subprocess.SubprocessError) as e:
            log("could not reach the windows:", e)

    # ---- touchpad ----
    def find_pads(self):
        for path in swipe.touchpads():
            try:
                pad = swipe.Swipe(path, self.windows)
            except PermissionError:
                log(f"no permission to read the touchpad ({path}); swipes are off until you log in again")
                continue
            except OSError as e:
                log(path, e)
                continue
            self.pads.append(pad)
            GLib.io_add_watch(pad.fd, GLib.PRIORITY_DEFAULT, GLib.IO_IN | GLib.IO_HUP | GLib.IO_ERR, self.pad_ready, pad)
        return False

    def pad_ready(self, _fd, _condition, pad):
        if pad.read():
            return True
        os.close(pad.fd)                               # unplugged, or gone during sleep: look again shortly
        self.pads.remove(pad)
        GLib.timeout_add_seconds(3, self.find_pads)
        return False

    # ---- commands from the bar ----
    def listen(self):
        try:
            os.unlink(SOCKET)
        except FileNotFoundError:
            pass
        self.sock = socket.socket(socket.AF_UNIX, socket.SOCK_DGRAM | socket.SOCK_CLOEXEC | socket.SOCK_NONBLOCK)
        self.sock.bind(SOCKET)
        os.chmod(SOCKET, 0o600)
        GLib.io_add_watch(self.sock.fileno(), GLib.PRIORITY_DEFAULT, GLib.IO_IN, self.command)

    def command(self, *_):
        word = self.sock.recv(64).decode(errors="replace")
        if word == "tonight":
            self.toggle_tonight()
        elif word == "universe":
            self.close_tonight()
            self.set_mode("desktop" if self.mode == "explore" else "explore")
        elif word in ("down", "up"):
            self.windows(word)
        elif word == "quit":
            Gtk.main_quit()
        return True


def main():
    if not Gtk.init_check([])[0]:
        sys.exit("No desktop found. Run this from a terminal inside your desktop.")
    try:
        ask("quit")                                    # replace an older copy instead of running twice
        time.sleep(0.5)
    except OSError:
        pass
    WebKit2.WebContext.get_default().set_cache_model(WebKit2.CacheModel.DOCUMENT_VIEWER)   # keep memory low
    field = DeepField()
    for s in (signal.SIGINT, signal.SIGTERM):
        GLib.unix_signal_add(GLib.PRIORITY_HIGH, s, lambda *_: Gtk.main_quit())
    Gtk.main()
    if field.mode != "desktop":
        bar_away(False)


if __name__ == "__main__":
    main()
    try:
        os.unlink(SOCKET)
    except OSError:
        pass
    sys.stdout.flush()
    os._exit(0)                                        # leave at once; WebKit can hang while closing
