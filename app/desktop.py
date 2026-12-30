"""Works out which desktop this is, and how to sit on it.

Most Wayland desktops (COSMIC, KDE Plasma, Hyprland, Sway, labwc...) let a program use "layers" behind and above
the windows. GNOME doesn't, so there, and on every X11 desktop, Deep Field uses X11's own desktop windows.
Import this before anything opens a window.
"""
import json
import os
import subprocess
import sys

import gi

import windows

NAMES = {n for n in os.environ.get("XDG_CURRENT_DESKTOP", "").lower().split(":") if n}
COSMIC, KDE = "cosmic" in NAMES, "kde" in NAMES
GNOME = bool(NAMES & {"gnome", "gnome-classic", "gnome-flashback", "unity", "pantheon"})
FLOATING = bool(NAMES & {"labwc", "wayfire"})          # of the small Wayland desktops, these don't tile their windows
OFFERS = windows.offers()                              # what the Wayland desktop can do; empty on X11
LAYERS = "zwlr_layer_shell_v1" in OFFERS

for name, version in (("Gdk", "3.0"), ("Gtk", "3.0")) + ((("GtkLayerShell", "0.1"),) if LAYERS else ()):
    gi.require_version(name, version)
if not LAYERS:
    if not os.environ.get("DISPLAY"):
        sys.exit("No desktop found that Deep Field can use. Run this from a terminal inside your desktop.")
    before, os.environ["GDK_BACKEND"] = os.environ.get("GDK_BACKEND"), "x11"
from gi.repository import Gdk, Gio, GLib  # noqa: E402  (this connects to the desktop at once)

if not LAYERS:                                         # only meant for us, not for apps started from the dock
    os.environ.pop("GDK_BACKEND")
    if before:
        os.environ["GDK_BACKEND"] = before
    if "X11" not in type(Gdk.Display.get_default()).__name__:
        sys.exit("Deep Field needs X11 support (Xwayland) on this desktop, and couldn't connect to it.")


class Layers:
    """Wayland with layer-shell."""

    def __init__(self):
        from gi.repository import GtkLayerShell
        self.s, self.back = GtkLayerShell, GtkLayerShell.Layer.BOTTOM   # just above ordinary wallpapers

    def place(self, win, role, width=0):
        s = self.s
        s.init_for_window(win)
        # KDE takes a window called "desktop" as part of the desktop, so "show desktop" doesn't hide it
        s.set_namespace(win, "desktop" if KDE and role == "wallpaper" else "deepfield-" + role)
        s.set_layer(win, self.back if role == "wallpaper" else s.Layer.TOP)
        for edge in (s.Edge.LEFT, s.Edge.TOP, s.Edge.BOTTOM) + (() if width else (s.Edge.RIGHT,)):
            s.set_anchor(win, edge, True)
        if width:
            win.set_size_request(width, -1)            # a strip on the left, below the bar
        else:
            s.set_exclusive_zone(win, -1)              # the whole screen
        if role == "tonight":
            s.set_keyboard_mode(win, s.KeyboardMode.EXCLUSIVE)

    def front(self, win, on):
        """The wallpaper: over everything, or behind everything."""
        if KDE:                                        # part of the desktop can't come to the front, so appear anew
            win.hide()
            self.s.set_namespace(win, "deepfield-front" if on else "desktop")
        self.s.set_layer(win, self.s.Layer.OVERLAY if on else self.back)
        self.s.set_keyboard_mode(win, self.s.KeyboardMode.EXCLUSIVE if on else self.s.KeyboardMode.NONE)
        if KDE:
            win.show()

    def aside(self, win, on):
        pass                                           # the full map covers the dock by itself

    def over(self, win, on):
        """The dock: over full-screen windows too, or only over normal ones."""
        self.s.set_layer(win, self.s.Layer.OVERLAY if on else self.s.Layer.TOP)


class X11:
    """X11 desktops, and GNOME on Wayland through its X11 support."""

    def __init__(self):
        self.placed = {}
        screen = Gdk.Screen.get_default()
        for signal in ("monitors-changed", "size-changed", "composited-changed"):
            screen.connect(signal, lambda *_: GLib.timeout_add(400, self.fit))

    def monitor(self):
        d = Gdk.Display.get_default()
        return d.get_primary_monitor() or d.get_monitor(0)

    def place(self, win, role, width=0):
        self.placed[win] = role, width
        win.connect("destroy", lambda w: self.placed.pop(w, None))
        win.set_decorated(False)
        win.set_skip_taskbar_hint(True)
        win.set_skip_pager_hint(True)
        win.set_title("Deep Field")
        win.stick()
        hint = Gdk.WindowTypeHint
        win.set_type_hint({"wallpaper": hint.DESKTOP, "dock": hint.DOCK}.get(role, hint.NORMAL))
        if role == "wallpaper":
            win.set_keep_below(True)
        else:
            win.set_keep_above(True)
        if role == "dock":
            win.set_accept_focus(False)
        self.size(win)
        win.connect("map-event", lambda w, _e: GLib.idle_add(self.size, w) and False)   # GNOME first puts it below its bar

    def size(self, win):
        if win not in self.placed:
            return False
        role, width = self.placed[win]
        m = self.monitor()
        r = m.get_workarea() if role == "dock" else m.get_geometry()
        win.set_default_size(width or r.width, r.height)
        win.set_size_request(width or r.width, r.height)
        win.resize(width or r.width, r.height)
        win.move(r.x, r.y)
        return False

    def fit(self):
        for win in list(self.placed):
            self.size(win)
        return False

    def front(self, win, on):
        # window managers only look at what kind of window it is when it appears
        win.hide()
        win.set_type_hint(Gdk.WindowTypeHint.NORMAL if on else Gdk.WindowTypeHint.DESKTOP)
        self.states(win, on)
        self.size(win)
        win.show()
        self.states(win, on)                           # and some forget everything else at that moment
        if on:
            win.present()

    def states(self, win, on):
        win.set_skip_taskbar_hint(True)
        win.set_skip_pager_hint(True)
        win.stick()
        win.set_keep_below(not on)
        win.set_keep_above(on)
        (win.fullscreen if on else win.unfullscreen)()

    def over(self, win, on):
        pass                                           # it is already above everything

    def aside(self, win, on):
        """The dock would also be above the full map, so it leaves meanwhile."""
        if on:
            win.hide()
        else:
            self.size(win)
            win.show()


def place():
    return Layers() if LAYERS else X11()


def connect(changed):
    """The live list of windows, in whichever way this desktop offers it. None if it doesn't."""
    if "zcosmic_toplevel_info_v1" in OFFERS:
        return windows.Cosmic(changed)
    if "zwlr_foreign_toplevel_manager_v1" in OFFERS:
        return windows.Wlr(changed, tiles=not FLOATING)
    if LAYERS or GNOME:                                # KDE and GNOME keep the list to themselves
        return None
    import xwindows
    return xwindows.XWindows(changed)


def own_dock():
    """Does this desktop come with a dock or window list that Deep Field's dock would only repeat?"""
    return GNOME or KDE


def own_swipes():
    return GNOME or KDE


def run(*command):
    return subprocess.run(command, capture_output=True, text=True, timeout=2, check=True).stdout


class Clear:
    """Clears the screen on desktops where windows can't be minimised one by one."""

    def __init__(self):
        self.back = None

    def works(self):
        return KDE or GNOME or bool(os.environ.get("SWAYSOCK") or os.environ.get("HYPRLAND_INSTANCE_SIGNATURE"))

    def go(self, down):
        if KDE and LAYERS:
            Gio.bus_get_sync(Gio.BusType.SESSION).call_sync("org.kde.KWin", "/KWin", "org.kde.KWin", "showDesktop",
                                                            GLib.Variant("(b)", (down,)), None, Gio.DBusCallFlags.NONE, 2000)
        elif KDE or GNOME:
            import xwindows
            xwindows.show_desktop(down)
        elif os.environ.get("HYPRLAND_INSTANCE_SIGNATURE"):   # these two tile, so go to an empty workspace instead
            here = json.loads(run("hyprctl", "-j", "activeworkspace"))
            if down and here["windows"]:
                self.back = str(here["id"])
                run("hyprctl", "dispatch", "workspace", "empty")
            elif not down and self.back:
                run("hyprctl", "dispatch", "workspace", self.back)
                self.back = None
        else:
            spaces = json.loads(run("swaymsg", "-t", "get_workspaces"))
            here = next(s for s in spaces if s["focused"])
            if down and (here.get("focus") or here.get("floating_nodes")):
                self.back = here["name"]
                used = {s["num"] for s in spaces}
                run("swaymsg", "workspace", "number", str(next(n for n in range(1, 100) if n not in used)))
            elif not down and self.back:
                run("swaymsg", "workspace", self.back)
                self.back = None
