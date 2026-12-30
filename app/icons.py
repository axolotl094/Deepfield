"""Finds the picture file for an app's icon, following the freedesktop icon theme rules."""
import configparser
import os
from pathlib import Path


def places():
    home = Path.home()
    data = [os.environ.get("XDG_DATA_HOME") or home / ".local/share"]
    data += (os.environ.get("XDG_DATA_DIRS") or "/usr/local/share:/usr/share").split(":")
    return [home / ".icons"] + [Path(d) / "icons" for d in data if d], [Path(d) / "pixmaps" for d in data if d]


class Icons:
    def __init__(self, theme):
        self.roots, self.pixmaps = places()
        self.folders, seen, todo = [], set(), [theme or "hicolor", "Cosmic", "Pop", "Adwaita", "hicolor"]
        while todo:
            name = todo.pop(0)
            if name in seen or (name == "hicolor" and todo):   # hicolor always comes last
                continue
            seen.add(name)
            sizes, inherits = self.read(name)
            todo[:0] = inherits
            # drawings first, then the largest pictures
            self.folders += [root / name / d for d, _ in sorted(sizes.items(), key=lambda x: -x[1]) for root in self.roots if (root / name / d).is_dir()]
        self.cache = {}

    def read(self, name):
        for root in self.roots:
            file = configparser.ConfigParser(interpolation=None, strict=False)
            file.optionxform = str
            try:
                file.read_string((root / name / "index.theme").read_text(errors="replace"))
                main = file["Icon Theme"]
            except (OSError, configparser.Error, KeyError):
                continue
            sizes = {}
            for d in main.get("Directories", "").split(",") + main.get("ScaledDirectories", "").split(","):
                d = d.strip()
                if d and file.has_section(d) and "symbolic" not in d:
                    try:
                        size = int(file[d].get("Size", "0")) * int(file[d].get("Scale", "1"))
                    except ValueError:
                        size = 0
                    sizes[d] = 100000 if file[d].get("Type") == "Scalable" or "scalable" in d else size
            return sizes, [i.strip() for i in main.get("Inherits", "").split(",") if i.strip()]
        return {}, []

    def find(self, names):
        """The first of these names (or full paths) that has a picture, as a Path, or None."""
        for name in names:
            if name not in self.cache:
                self.cache[name] = self.look(name)
            if self.cache[name]:
                return self.cache[name]
        return None

    def look(self, name):
        if name.startswith("/"):
            return Path(name) if Path(name).is_file() else None
        stem = name[:-4] if name.endswith((".png", ".svg", ".xpm")) else name
        for folder in self.folders + self.pixmaps:
            for kind in (".svg", ".png"):
                if (folder / (stem + kind)).is_file():
                    return folder / (stem + kind)
        return None
