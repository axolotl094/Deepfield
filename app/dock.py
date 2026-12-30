"""The dock: which apps it shows and what happens when you click them. dock.html draws and animates it."""
import json
import os
import re
from pathlib import Path

import gi
from gi.repository import Gdk, Gio, GLib, Gtk

try:                                                   # newer systems keep app entries here
    gi.require_version("GioUnix", "2.0")
    from gi.repository import GioUnix
    AppInfo = GioUnix.DesktopAppInfo
except (ImportError, ValueError, AttributeError):
    AppInfo = Gio.DesktopAppInfo


def ask(info, what, *args):
    """Call an app-entry method. Library versions differ in how; asking the class works in all of them."""
    return getattr(AppInfo, what)(info, *args)


import desktop  # noqa: E402
from icons import Icons  # noqa: E402
from windows import ACTIVE, MINIMISED  # noqa: E402

HOME = Path(os.environ.get("XDG_CONFIG_HOME") or Path.home() / ".config")
COSMIC = HOME / "cosmic"
if desktop.COSMIC:                                     # the same list COSMIC's own dock uses
    PINNED = COSMIC / "com.system76.CosmicAppList/v1/favorites"
    TOOLS = (("com.system76.CosmicLauncher", "Search"), ("com.system76.CosmicAppLibrary", "Apps"))
else:
    PINNED, TOOLS = HOME / "deepfield/dock", ()
TERMINALS = ("org.gnome.Ptyxis", "org.gnome.Console", "org.gnome.Terminal", "org.kde.konsole", "kitty", "Alacritty", "com.mitchellh.ghostty",
             "org.wezfurlong.wezterm", "foot", "xfce4-terminal", "mate-terminal", "com.gexperts.Tilix", "debian-xterm", "xterm")


def setting(component, key, default=""):
    for base in (COSMIC, Path("/usr/share/cosmic")):
        try:
            return (base / component / "v1" / key).read_text()
        except OSError:
            pass
    return default


class Dock:
    def __init__(self, page, windows, log):
        """page: where it is drawn. windows(): the live window list, or None. log(): for problems."""
        self.page, self.windows, self.log = page, windows, log
        self.ready, self.sent, self.starting = False, None, {}
        self.icons, self.entries, self.classes = None, {}, None
        self.apps = Gio.AppInfoMonitor.get()
        self.apps.connect("changed", lambda *_: self.forget())
        PINNED.parent.mkdir(parents=True, exist_ok=True)
        self.watch = Gio.File.new_for_path(str(PINNED.parent)).monitor_directory(Gio.FileMonitorFlags.NONE, None)
        self.watch.connect("changed", lambda *_: GLib.timeout_add(150, self.show))

    # ---- apps ----
    def forget(self):
        self.icons, self.entries, self.classes = None, {}, None
        GLib.timeout_add(500, self.show)

    def entry(self, app):
        """The installed app for a name such as "firefox", or None."""
        if app not in self.entries:
            try:
                found = AppInfo.new(app + ".desktop")
            except TypeError:                          # how Python sees "no such app"
                found = None
            if not found:
                if self.classes is None:               # some windows use another name than their app does
                    self.classes = {}
                    for info in Gio.AppInfo.get_all():
                        i = (info.get_id() or "").removesuffix(".desktop")
                        wm = ask(info, "get_startup_wm_class") if isinstance(info, AppInfo) else None
                        for n in (wm, i, i.rsplit(".", 1)[-1]):
                            if n:
                                self.classes.setdefault(n.lower(), i)
                other = self.classes.get(app.lower())
                if other and other != app:
                    found = self.entry(other)
            self.entries[app] = found
        return self.entries[app]

    def key(self, app):
        info = self.entry(app)
        return info.get_id().removesuffix(".desktop") if info and info.get_id() else app

    def icon(self, info):
        if self.icons is None:
            if desktop.COSMIC:
                theme = re.findall(r'"([^"]+)"', setting("com.system76.CosmicTk", "icon_theme")) or ["Cosmic"]
            else:
                theme = [Gtk.Settings.get_default().get_property("gtk-icon-theme-name")]
            self.icons = Icons(theme[0])
        gicon, names = info.get_icon() if info else None, []
        if isinstance(gicon, Gio.ThemedIcon):
            names = list(gicon.get_names())
        elif isinstance(gicon, Gio.FileIcon):
            names = [gicon.get_file().get_path() or ""]
        found = self.icons.find(names + ["application-x-executable", "application-default-icon"])
        return found.as_uri() if found else ""

    def pinned(self):
        if desktop.COSMIC:
            return re.findall(r'"([^"]+)"', setting("com.system76.CosmicAppList", "favorites"))
        try:
            return re.findall(r'"([^"]+)"', PINNED.read_text())
        except OSError:
            return self.first_apps()

    def first_apps(self):
        """To begin with: your browser, files, a terminal and an editor."""
        def usual(kind):
            info = Gio.AppInfo.get_default_for_type(kind, False)
            return (info.get_id() or "").removesuffix(".desktop") if info else ""
        terminal = next((t for t in TERMINALS if self.entry(t)), "")
        apps = [usual("x-scheme-handler/https"), usual("inode/directory"), terminal, usual("text/plain"), "deepfield.Universe", "deepfield.Tonight"]
        return list(dict.fromkeys(a for a in apps if a))

    def pin(self, apps):
        new = PINNED.with_name(".favorites.new")
        new.write_text("[\n" + "".join(f"    {json.dumps(a)},\n" for a in apps) + "]")
        new.replace(PINNED)
        self.show()

    # ---- what the page shows ----
    def open_windows(self):
        groups, live = {}, self.windows()
        for w in (live.wins.values() if live else ()):
            if w["app"] or w["title"]:
                groups.setdefault(self.key(w["app"]), []).append(w)
        return groups

    def show(self, *_):
        if not self.ready:
            return False
        groups, items = self.open_windows(), []
        for app, name in TOOLS:
            info = self.entry(app)
            if info:
                items.append({"id": app, "name": name, "icon": self.icon(info), "tool": True, "wins": []})
        order = [self.key(a) for a in self.pinned() if self.entry(a)]
        for app in dict.fromkeys(order + list(groups)):
            info, wins = self.entry(app), groups.get(app, [])
            if wins:
                self.starting.pop(app, None)
            items.append({
                "id": app, "name": info.get_name() if info else app or "App", "icon": self.icon(info),
                "pinned": app in order, "known": bool(info), "busy": app in self.starting,
                "actions": [[a, ask(info, "get_action_name", a)] for a in ask(info, "list_actions")][:4] if info else [],
                "wins": [{"id": w["id"], "title": w["title"] or "Untitled", "min": MINIMISED in w["states"],
                          "active": ACTIVE in w["states"]} for w in wins]})
        model = json.dumps({"items": items, "covered": self.covered()})
        if model != self.sent:
            self.sent = model
            self.page.js(f"update({model})")
        return False

    def covered(self):
        """Is a window using the left edge? Then the dock steps aside."""
        live = self.windows()
        return bool(live and live.at_left())

    # ---- clicks ----
    def start(self, app, action=None):
        info = self.entry(app)
        if not info:
            return
        context = Gdk.Display.get_default().get_app_launch_context()
        try:
            if action:
                ask(info, "launch_action", action, context)
            else:
                info.launch([], context)
        except GLib.Error as e:
            return self.log("could not start", app, e.message)
        if app not in dict(TOOLS) and not self.open_windows().get(app):
            token = self.starting[app] = object()
            GLib.timeout_add_seconds(8, lambda: self.starting.get(app) is token and self.starting.pop(app) and self.show() or False)
            self.show()

    def click(self, app):
        wins, live = self.open_windows().get(app, []), self.windows()
        if not wins or not live:
            return self.start(app)
        front = [w for w in wins if ACTIVE in w["states"] and MINIMISED not in w["states"]]
        if len(wins) == 1 and front:
            live.minimise([wins[0]["id"]])
        else:
            live.focus([wins[0]["id"]])

    def message(self, m):
        do, app, live = m.get("do"), m.get("app", ""), self.windows()
        mine = {w["id"] for w in self.open_windows().get(app, [])}
        if do == "ready":
            self.ready, self.sent = True, None
            self.show()
        elif do == "click":
            self.click(app)
        elif do == "new":
            self.start(app, m.get("action"))
        elif do == "focus" and live:
            live.focus(mine & {m.get("win")})
        elif do == "quit" and live:
            live.close(mine)
        elif do == "pin":
            self.pin([a for a in self.pinned() if self.key(a) != app] + ([app] if m.get("on") else []))
        elif do == "order":
            want, now = m.get("apps", []), self.pinned()
            known = {self.key(a): a for a in now}
            new = [known[a] for a in want if a in known]
            self.pin(new + [a for a in now if a not in new])
