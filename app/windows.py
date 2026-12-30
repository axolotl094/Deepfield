"""Knows which windows are open, and can minimise, restore, focus and close them.

Talks to the desktop directly over Wayland, and sleeps until something changes: Cosmic for COSMIC, Wlr for
Hyprland, Sway, labwc and others like them. X11 desktops are in xwindows.py.
"""
import json
import os
import socket
import struct
import time

MAXIMISED, MINIMISED, ACTIVE, FULL = range(4)          # window states; both protocols use the same numbers


class Wire:
    """The few parts of the Wayland protocol needed here."""

    def __init__(self):
        name = os.environ.get("WAYLAND_DISPLAY", "wayland-0")
        path = name if name.startswith("/") else os.path.join(os.environ["XDG_RUNTIME_DIR"], name)
        self.sock = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM | socket.SOCK_CLOEXEC)
        self.sock.settimeout(3)
        self.sock.connect(path)
        self.buf, self.next, self.on = b"", 2, {1: self.display}

    def new(self, handler=None):
        i, self.next = self.next, self.next + 1
        self.on[i] = handler
        return i

    def send(self, obj, op, *args):
        body = b""
        for a in args:
            if isinstance(a, str):
                raw = a.encode() + b"\0"
                body += struct.pack("=I", len(raw)) + raw + b"\0" * (-len(raw) % 4)
            else:
                body += struct.pack("=I", a)
        self.sock.sendall(struct.pack("=II", obj, (len(body) + 8) << 16 | op) + body)

    def display(self, op, data):
        if op == 0:
            raise OSError("the desktop refused a request: " + text(data[8:]))

    def dispatch(self):
        while len(self.buf) >= 8:
            obj, head = struct.unpack_from("=II", self.buf)
            if len(self.buf) < head >> 16:
                break
            data, self.buf = self.buf[8:head >> 16], self.buf[head >> 16:]
            handler = self.on.get(obj)
            if handler:
                handler(head & 0xFFFF, data)

    def roundtrip(self):
        done = []
        self.send(1, 0, self.new(lambda op, data: done.append(1)))
        while not done:
            data = self.sock.recv(65536)
            if not data:
                raise OSError("the desktop closed the connection")
            self.buf += data
            self.dispatch()


def uint(data, i=0):
    return struct.unpack_from("=I", data, i * 4)[0]


def text(data):
    n = uint(data)
    return data[4:4 + max(0, n - 1)].decode(errors="replace")


def offers():
    """The names of everything this Wayland desktop can do. Empty if this isn't Wayland."""
    if not os.environ.get("WAYLAND_DISPLAY") or not os.environ.get("XDG_RUNTIME_DIR"):
        return set()
    try:
        w, names = Wire(), set()
        w.send(1, 1, w.new(lambda op, d: op == 0 and names.add(text(d[4:]))))
        w.roundtrip()
        w.sock.close()
        return names
    except OSError:
        return set()


class List:
    """What every window list can answer, whichever desktop it comes from."""

    def here(self):
        return list(self.wins.values())

    def get(self, ids):
        return [w for w in self.wins.values() if w["id"] in ids]

    def full_screen(self):
        """Is the window you are using full screen (F11, a video)?"""
        return any(FULL in w["states"] and ACTIVE in w["states"] and MINIMISED not in w["states"] for w in self.here())

    def at_top(self):
        """Is a window where the bar goes?"""
        return any(w["box"] and w["box"][1] < 32 and MINIMISED not in w["states"] for w in self.here())

    def at_left(self):
        """Is a window where the dock goes?"""
        return any(w["box"] and w["box"][0] < 76 and w["box"][0] + w["box"][2] > 0 and w["box"][3] > 200
                   for w in self.here() if MINIMISED not in w["states"])


class Live(List):
    """A list that arrives over Wayland."""

    def fileno(self):
        return self.w.sock.fileno()

    def touch(self):
        self.dirty = True

    def read(self):
        """Take in whatever the desktop has sent, without waiting. Raises OSError if the connection is lost."""
        sock = self.w.sock
        sock.setblocking(False)
        try:
            while True:
                data = sock.recv(65536)
                if not data:
                    raise OSError("the desktop closed the connection")
                self.w.buf += data
        except BlockingIOError:
            pass
        finally:
            sock.settimeout(3)                         # sending may wait a moment, reading never does
        self.w.dispatch()
        if self.dirty:
            self.dirty = False
            self.changed()

    def begin(self, changed, screens=False):
        """Connect. Returns bind(name, version, handler), which gives None for things the desktop can't do."""
        self.w = w = Wire()
        self.changed, self.dirty = changed or (lambda: None), False
        found = {}

        def offered(op, d):
            if op == 0:
                name = text(d[4:])
                found.setdefault(name, (uint(d), struct.unpack("=I", d[-4:])[0]))
                if screens and name == "wl_output":
                    w.send(registry, 0, uint(d), name, 1, w.new())
        registry = w.new(offered)
        w.send(1, 1, registry)
        w.roundtrip()

        def bind(name, version, handler=None):
            if name not in found:
                return None
            i = w.new(handler)
            w.send(registry, 0, found[name][0], name, min(version, found[name][1]), i)
            return i
        return bind


class Wlr(Live):
    """Hyprland, Sway, labwc, Wayfire... They say which windows exist and their state, but not where they are."""

    def __init__(self, changed=None, tiles=True):
        self.tiles, self.wins = tiles, {}
        bind = self.begin(changed)
        self.seat = bind("wl_seat", 1)
        if not bind("zwlr_foreign_toplevel_manager_v1", 3, self.window):
            raise OSError("this desktop doesn't share its windows")
        self.w.roundtrip()
        self.w.roundtrip()

    def window(self, op, data):
        if op == 0:
            i = uint(data)
            win = self.wins[i] = {"id": str(i), "obj": i, "app": "", "title": "", "states": [], "box": None}

            def event(op, d):
                if op == 0:
                    win["title"] = text(d)
                elif op == 1:
                    win["app"] = text(d)
                elif op == 4:
                    win["states"] = list(struct.unpack_from(f"={uint(d) // 4}I", d, 4))
                elif op == 6:
                    self.wins.pop(i, None)
                    self.w.on.pop(i, None)
                    self.w.send(i, 7)
                else:
                    return
                self.touch()
            self.w.on[i] = event

    def at_left(self):
        # with tiling, a window in use means the screen is full; otherwise only a maximised one covers the edge
        return any(ACTIVE in w["states"] if self.tiles else {MAXIMISED, FULL} & set(w["states"])
                   for w in self.wins.values() if MINIMISED not in w["states"])

    def minimise(self, ids=None):
        todo = [w for w in (self.here() if ids is None else self.get(ids)) if MINIMISED not in w["states"]]
        for w in todo:
            self.w.send(w["obj"], 2)
        return [w["id"] for w in todo]

    def restore(self, ids):
        for w in self.get(ids):
            if MINIMISED in w["states"]:
                self.w.send(w["obj"], 3)

    def focus(self, ids):
        self.restore(ids)
        for w in self.get(ids):
            self.w.send(w["obj"], 4, self.seat)

    def close(self, ids):
        for w in self.get(ids):
            self.w.send(w["obj"], 5)


class Cosmic(Live):
    """COSMIC's own window control."""

    def __init__(self, changed=None):
        bind = self.begin(changed, screens=True)       # COSMIC only tells window positions to those who know the screens
        self.wins, self.active = {}, set()
        self.seat = bind("wl_seat", 1)
        bind("ext_workspace_manager_v1", 1, self.workspace)
        self.info = bind("zcosmic_toplevel_info_v1", 3, lambda op, d: op == 2 and self.touch())
        self.manager = bind("zcosmic_toplevel_manager_v1", 4)
        listing = bind("ext_foreign_toplevel_list_v1", 1, self.window)
        if not (self.info and self.manager and listing):
            raise OSError("this desktop has no COSMIC window control")
        self.w.roundtrip()
        self.w.roundtrip()

    # ---- staying up to date ----
    def workspace(self, op, data):
        if op == 1:
            i = uint(data)

            def event(op, d):
                if op == 3:
                    (self.active.add if uint(d) & 1 else self.active.discard)(i)
                    self.touch()
                elif op == 5:
                    self.active.discard(i)
            self.w.on[i] = event

    def window(self, op, data):
        if op == 0:
            i = uint(data)
            win = self.wins[i] = {"ext": i, "id": "", "app": "", "title": "", "states": [], "spaces": set(), "box": None, "cosmic": None}

            def event(op, d):
                if op == 0:
                    self.wins.pop(i, None)
                    self.w.on.pop(i, None)
                    if win["cosmic"]:
                        self.w.on[win["cosmic"]] = None
                        self.w.send(win["cosmic"], 0)
                    self.w.send(i, 0)
                elif op == 1 and not win["cosmic"]:
                    win["cosmic"] = self.w.new(lambda op, d: self.detail(win, op, d))
                    self.w.send(self.info, 1, win["cosmic"], i)
                elif op == 2:
                    win["title"] = text(d)
                elif op == 3:
                    win["app"] = text(d)
                elif op == 4:
                    win["id"] = text(d)
                self.touch()
            self.w.on[i] = event

    def detail(self, win, op, data):
        if op == 8:
            win["states"] = list(struct.unpack_from(f"={uint(data) // 4}I", data, 4))
        elif op == 9:
            win["box"] = struct.unpack_from("=4i", data, 4)
        elif op == 10:
            win["spaces"].add(uint(data))
        elif op == 11:
            win["spaces"].discard(uint(data))
        self.touch()

    # ---- doing things ----
    def here(self):
        """Windows on the workspace you are looking at (all of them if COSMIC doesn't say)."""
        return [w for w in self.wins.values() if not self.active or not w["spaces"] or w["spaces"] & self.active]

    def get(self, ids):
        return [w for w in self.wins.values() if w["id"] in ids and w["cosmic"]]

    def minimise(self, ids=None):
        todo = [w for w in (self.here() if ids is None else self.get(ids)) if w["cosmic"] and MINIMISED not in w["states"]]
        for w in todo:
            self.w.send(self.manager, 5, w["cosmic"])
        return [w["id"] for w in todo]

    def restore(self, ids):
        for w in self.get(ids):
            if MINIMISED in w["states"]:
                self.w.send(self.manager, 6, w["cosmic"])

    def focus(self, ids):
        self.restore(ids)
        for w in self.get(ids):
            self.w.send(self.manager, 2, w["cosmic"], self.seat)

    def close(self, ids):
        for w in self.get(ids):
            self.w.send(self.manager, 1, w["cosmic"])


if __name__ == "__main__":                             # for testing: print what the desktop says
    now = Cosmic() if "zcosmic_toplevel_info_v1" in offers() else Wlr()
    for _ in range(10):
        time.sleep(0.05)
        now.read()
    print(json.dumps([{**w, "spaces": len(w.get("spaces", ()))} for w in now.wins.values()], indent=1))
