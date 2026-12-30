"""The window list on X11 desktops, through libwnck. Works like the ones in windows.py."""
import time

import gi

gi.require_version("Wnck", "3.0")
from gi.repository import Gdk, GdkX11, Gtk, Wnck  # noqa: E402

from windows import ACTIVE, FULL, MINIMISED, List  # noqa: E402


def now():
    return Gtk.get_current_event_time() or GdkX11.x11_get_server_time(Gdk.get_default_root_window()) or int(time.time())


def show_desktop(on):
    screen = Wnck.Screen.get_default()
    screen.force_update()
    screen.toggle_showing_desktop(on)


class XWindows(List):
    def __init__(self, changed):
        self.wins, self.changed = {}, changed
        self.screen = Wnck.Screen.get_default()
        self.screen.force_update()
        self.screen.connect("window-opened", lambda _s, w: self.add(w))
        self.screen.connect("window-closed", self.gone)
        self.screen.connect("active-window-changed", lambda *_: self.refresh())
        self.screen.connect("active-workspace-changed", lambda *_: self.refresh())
        for w in self.screen.get_windows():
            self.add(w)

    def add(self, w):
        for signal in ("state-changed", "geometry-changed", "name-changed", "workspace-changed", "class-changed"):
            w.connect(signal, lambda *_: self.refresh())
        self.refresh()

    def gone(self, _screen, _w):
        self.refresh()

    def refresh(self):
        new, active = {}, self.screen.get_active_window()
        scale = Gdk.Display.get_default().get_monitor(0).get_scale_factor()
        for w in self.screen.get_windows():
            if w.is_skip_tasklist() or w.get_window_type() in (Wnck.WindowType.DESKTOP, Wnck.WindowType.DOCK):
                continue
            i, states = str(w.get_xid()), []
            if w.is_minimized():
                states.append(MINIMISED)
            if w == active:
                states.append(ACTIVE)
            if w.is_fullscreen():
                states.append(FULL)
            new[i] = {"id": i, "app": w.get_class_group_name() or w.get_class_instance_name() or "", "title": w.get_name() or "",
                      "states": states, "box": tuple(v // scale for v in w.get_geometry()), "window": w}
        if new != self.wins:
            self.wins = new
            self.changed()

    def fileno(self):
        return None                                    # news arrives through GTK by itself

    def here(self):
        space = self.screen.get_active_workspace()
        return [w for w in self.wins.values() if not space or w["window"].is_visible_on_workspace(space) or w["window"].is_on_workspace(space)]

    def minimise(self, ids=None):
        todo = [w for w in (self.here() if ids is None else self.get(ids)) if MINIMISED not in w["states"]]
        for w in todo:
            w["window"].minimize()
        return [w["id"] for w in todo]

    def restore(self, ids):
        for w in self.get(ids):
            if MINIMISED in w["states"]:
                w["window"].unminimize(now())

    def focus(self, ids):
        for w in self.get(ids):
            space = w["window"].get_workspace()
            if space and space != self.screen.get_active_workspace():
                space.activate(now())
            w["window"].activate(now())

    def close(self, ids):
        for w in self.get(ids):
            w["window"].close(now())
