#!/usr/bin/python3
"""Changes COSMIC's own bar and background settings. install.sh backs them up first."""
import json
import os
import re
import sys
from pathlib import Path

CONFIG = Path(os.environ.get("XDG_CONFIG_HOME") or Path.home() / ".config") / "cosmic"
SYSTEM = Path("/usr/share/cosmic")
HERE = Path(__file__).resolve().parent
RIGHT = ["InputSources", "A11y", "StatusArea", "Tiling", "Audio", "Bluetooth", "Network", "Battery", "Notifications", "Power"]


def read(component, key):
    """Your setting, or COSMIC's own default if you never changed it."""
    for base in (CONFIG, SYSTEM):
        try:
            return (base / component / "v1" / key).read_text()
        except OSError:
            pass
    return ""


def write(component, values):
    folder = CONFIG / component / "v1"
    folder.mkdir(parents=True, exist_ok=True)
    for key, value in values.items():
        new = folder / f".{key}.new"
        new.write_text(value)
        new.replace(folder / key)                      # all at once, so COSMIC never reads half a file


def names(items):
    return "[" + ", ".join(f'"{i}"' for i in items) + "]"


def main():
    # bar: see-through, apps and workspaces on the left, clock and Tonight in the middle, all your own icons on the right
    lists = [re.findall(r'"([^"]+)"', part) for part in re.findall(r"\[([^\]]*)\]", read("com.system76.CosmicPanel.Panel", "plugins_wings"))]
    right = lists[1] if len(lists) == 2 and lists[1] else [f"com.system76.CosmicApplet{n}" for n in RIGHT]
    left = ["com.system76.CosmicPanelAppButton", "com.system76.CosmicPanelWorkspacesButton", "com.system76.CosmicAppletWorkspaces"]
    right = [r for r in right if r not in left and r != "com.system76.CosmicAppletTime"]
    write("com.system76.CosmicPanel.Panel", {
        "anchor": "Top", "anchor_gap": "false", "expand_to_edges": "true", "margin": "0", "size": "XS",
        "opacity": "0.0", "background": "ThemeDefault",
        # slides away when a window reaches the top, and comes back when the cursor touches the top edge
        "autohide": "OnOverlap", "exclusive_zone": "false", "layer": "Overlay",
        "autohide_behavior": "(\n    wait_time: 350,\n    transition_time: 180,\n    handle_size: 2,\n    unhide_delay: 120,\n)",
        "plugins_wings": f"Some(({names(left)}, {names(right)}))",
        "plugins_center": 'Some(["com.system76.CosmicAppletTime", "deepfield.TonightButton"])',
    })
    # the dock on the left is Deep Field's own, so COSMIC only shows its bar
    write("com.system76.CosmicPanel", {"entries": '["Panel"]'})
    pinned = re.findall(r'"([^"]+)"', read("com.system76.CosmicAppList", "favorites"))
    if pinned and "deepfield.Universe" not in pinned:
        write("com.system76.CosmicAppList", {"favorites": "[\n" + "".join(f'    "{p}",\n' for p in pinned + ["deepfield.Universe"]) + "]"})
    write("com.system76.CosmicTheme.Mode", {"is_dark": "true"})   # the colours are for dark mode
    # a still picture for the lock screen, and behind the live wallpaper while it loads
    picture = f'''(
    output: "all",
    source: Path("{HERE / 'saturn.jpg'}"),
    filter_by_theme: false,
    rotation_frequency: 3600,
    transition_duration: 500,
    filter_method: Lanczos,
    scaling_mode: Zoom,
    sampling_method: Alphanumeric,
)'''
    for component in ("com.system76.CosmicBackground", "com.system76.CosmicBackground.Dark"):
        write(component, {"all": picture, "same-on-all": "true"})


def guess():
    """The city of your time zone, from the system's own list."""
    try:
        zone = os.path.realpath("/etc/localtime").split("zoneinfo/")[1]
        for line in Path("/usr/share/zoneinfo/zone.tab").read_text().splitlines():
            part = line.split("\t")
            if not line.startswith("#") and part[2] == zone:
                def degrees(text):                     # +2232 or +0223214, degrees then minutes (then seconds)
                    n = 3 if len(text) in (6, 8) else 2
                    rest = text[1 + n:]
                    value = int(text[1:1 + n]) + int(rest[:2]) / 60 + int(rest[2:] or 0) / 3600
                    return round(-value if text[0] == "-" else value, 2)
                lat, lon = re.match(r"([+-]\d+)([+-]\d+)$", part[1]).groups()
                return {"place": zone.split("/")[-1].replace("_", " "), "lat": degrees(lat), "lon": degrees(lon)}
    except (OSError, IndexError, AttributeError, ValueError):
        pass
    return {"place": "Greenwich", "lat": 51.48, "lon": 0.0}


def place(file):
    """Asks where you are, for rise and set times. It stays on your computer."""
    p = guess()
    print(f"Rise and set times need a location. From your time zone: {p['place']} ({p['lat']}, {p['lon']}).")
    print("Press Enter to use that, or type your own like this:  Bengaluru, 12.97, 77.59")
    while True:
        try:
            text = input("> ").strip()
        except EOFError:
            text = ""
        if not text:
            break
        try:
            name, lat, lon = text.rsplit(",", 2)
            lat, lon = float(lat), float(lon)
            if not (-90 <= lat <= 90 and -180 <= lon <= 180):
                raise ValueError
            p = {"place": name.strip() or "Home", "lat": lat, "lon": lon}
            break
        except ValueError:
            print("Please type a name, latitude and longitude, separated by commas.")
    Path(file).write_text(json.dumps(p, ensure_ascii=False) + "\n")
    print(f"Using {p['place']}. You can change it later in {file}")


if __name__ == "__main__":
    if sys.argv[1:2] == ["place"]:
        place(sys.argv[2])
    else:
        main()
