"""Three-finger swipes, read straight from the touchpad.

It only listens (the desktop still gets everything), only opens the touchpad, never a keyboard, and does
nothing at all while your fingers are off the pad.
"""
import fcntl
import glob
import os
import struct

EVENT = struct.Struct("llHHi")
SYN, KEY, ABS = 0, 1, 3
SLOT, MT_X, MT_Y, TRACK, X, Y = 0x2F, 0x35, 0x36, 0x39, 0, 1
THREE, FOUR, FIVE = 0x14E, 0x14F, 0x148
TRAVEL_MM = 11


def touchpads():
    for path in sorted(glob.glob("/dev/input/event*")):
        try:
            st = os.stat(path).st_rdev
            with open(f"/run/udev/data/c{os.major(st)}:{os.minor(st)}") as f:
                if "E:ID_INPUT_TOUCHPAD=1" in f.read():
                    yield path
        except OSError:
            pass


def axis(fd, code):
    """(minimum, maximum, units per mm) of one touchpad axis."""
    buf = fcntl.ioctl(fd, 0x80184540 + code, bytes(24))
    _, low, high, _, _, res = struct.unpack("6i", buf)
    return low, high, res


class Swipe:
    def __init__(self, path, action):
        self.fd = os.open(path, os.O_RDONLY | os.O_NONBLOCK | os.O_CLOEXEC)
        self.action = action
        low, high, res = axis(self.fd, Y)
        self.need = res * TRAVEL_MM if res else (high - low) * 0.18
        self.slot, self.pos, self.start, self.armed = 0, {}, {}, False
        self.single = [None, None]

    def reset(self, armed):
        self.armed, self.start = armed, {}

    def read(self):
        """Handle whatever has arrived. Returns False if the touchpad has gone away."""
        while True:
            try:
                data = os.read(self.fd, EVENT.size * 64)
            except BlockingIOError:
                return True
            except OSError:
                return False
            if not data:
                return False
            for _, _, kind, code, value in EVENT.iter_unpack(data):
                self.event(kind, code, value)

    def event(self, kind, code, value):
        if kind == ABS:
            if code == SLOT:
                self.slot = value
            elif code == TRACK:
                if value < 0:
                    self.pos.pop(self.slot, None)
                    self.start.pop(self.slot, None)
                else:
                    self.pos[self.slot] = [None, None]
            elif code in (MT_X, MT_Y):
                self.pos.setdefault(self.slot, [None, None])[code - MT_X] = value
            elif code in (X, Y):
                self.single[code] = value
        elif kind == KEY and code == THREE:
            self.reset(bool(value))
        elif kind == KEY and code in (FOUR, FIVE) and value:
            self.reset(False)
        elif kind == SYN and self.armed:
            self.check()

    def check(self):
        points = {s: p for s, p in self.pos.items() if None not in p} or {-1: self.single}
        moved = []
        for s, p in points.items():
            if None in p:
                return
            a = self.start.setdefault(s, tuple(p))
            moved.append((p[0] - a[0], p[1] - a[1]))
        dx = sum(m[0] for m in moved) / len(moved)
        dy = sum(m[1] for m in moved) / len(moved)
        if abs(dy) > self.need and abs(dy) > 1.7 * abs(dx):
            self.reset(False)                          # once per swipe
            self.action("down" if dy > 0 else "up")
