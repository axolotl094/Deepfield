#!/usr/bin/env python3
"""Rebuilds app/universe.html, app/tonight.html and app/dock.html from the files in this folder.

You only need this if you change something here. It downloads the HYG star catalogue (34 MB) once.
"""
import base64
import csv
import json
import math
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
APP = HERE.parent / "app"
STARS = HERE / "hygdata_v41.csv"
URL = "https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v41.csv"
# J2000 equatorial to galactic coordinates
G = [[-0.0548755, -0.8734371, -0.4838350], [0.4941094, -0.4448296, 0.7469822], [-0.8676661, -0.1980764, 0.4559838]]
# dwarf planets: a, e, i, node, argument of perihelion, mean anomaly, epoch (JD)
DWARFS = {
    "Ceres": (2.7691652, .0760091, 10.594067, 80.305532, 73.597694, 77.372096, 2458600.5),
    "Haumea": (43.116, .19642, 28.2137, 122.167, 239.041, 218.205, 2459200.5),
    "Makemake": (45.499, .1604, 29.002, 79.441, 296.065, 170.497, 2461000.5),
    "Eris": (67.69, .44, 44.18, 36.02, 151.66, 205.11, 2461000.5),
}


def small(x):
    return json.dumps(x, separators=(",", ":"))


def catalogue():
    """Stars you can see (magnitude 6.8 or brighter) plus everything within 10 parsecs."""
    stars, speeds, names = [], [], []
    cepheids = {str(c[1]): c[4] / 3.26156 for c in json.loads(read("cepheids.json"))}      # better distances, in parsecs
    with open(STARS, newline="") as f:
        for r in csv.DictReader(f):
            dist, mag = float(r["dist"] or 0), float(r["mag"])
            better = cepheids.get(r["hip"])
            if not better and (not (0 < dist < 100000) or not (mag <= 6.8 or dist <= 10)):
                continue
            place = [float(r[k]) for k in "xyz"]
            if better:
                place = [a * better / dist for a in place]
            speed = [float(r[k] or 0) * 1e6 for k in ("vx", "vy", "vz")]
            if sum(a * a for a in speed) ** .5 > 600:      # impossible speeds come from bad distances
                speed = [0, 0, 0]
            speeds += [round(sum(a * b for a, b in zip(row, speed)), 1) for row in G]
            ci = float(r["ci"] or 0.6)
            colour = "#AFC3FF" if ci < 0 else "#DCE3F5" if ci < 0.45 else "#FFF1D6" if ci < 0.8 else "#FFD9A0" if ci < 1.3 else "#FFB489"
            if (r["hip"] or r["bayer"]) and ((r["bayer"] and mag <= 5.5) or round(mag, 2) <= 6 or r["proper"]):
                names.append([len(stars), r["bayer"] if mag <= 5.5 else "", r["con"] if mag <= 5.5 else "", r["hip"]])
            stars.append([round(sum(a * b for a, b in zip(row, place)), 3) for row in G] + [round(mag, 2), colour] + ([r["proper"]] if r["proper"] else []))
    return stars, speeds, names


def figures(stars):
    """The 88 constellations, each line point snapped to the star it stands on."""
    def unit(v):
        n = math.sqrt(sum(a * a for a in v))
        return [a / n for a in v]
    sky = [(unit(s[:3]), i, s[3]) for i, s in enumerate(stars) if s[3] <= 6.8 and any(s[:3])]
    out, worst = [], 0
    for name, lines, hindi in json.loads(read("constellations.json")).values():
        picked = []
        for line in lines:
            ids = []
            for ra, dec in line:
                a, d = math.radians(ra), math.radians(dec)
                place = [math.cos(d) * math.cos(a), math.cos(d) * math.sin(a), math.sin(d)]
                want = [sum(x * y for x, y in zip(row, place)) for row in G]
                dots = [(sum(x * y for x, y in zip(u, want)), i, mag) for u, i, mag in sky]
                near = [t for t in dots if t[0] > math.cos(math.radians(.15))]
                best = min(near, key=lambda t: t[2]) if near else max(dots)
                worst = max(worst, math.degrees(math.acos(min(1, best[0]))))
                ids.append(best[1])
            picked.append(ids)
        out.append([name, picked, hindi])
    print(f"{len(out)} constellations, worst star match {worst:.2f} degrees")
    return out


def dwarfs():
    out = {}
    for name, (a, e, i, node, peri, anomaly, epoch) in DWARFS.items():
        rate = 0.9856076686 / a ** 1.5
        out[name] = [a, e, i, (anomaly + peri + node - rate * (epoch - 2451545)) % 360, (peri + node) % 360, node, 0, 0, 0, rate * 36525, 0, 0]
    out["Pluto"] = [39.48211675, .2488273, 17.14001206, 238.92903833, 224.06891629, 110.30393684,
                    -.00031596, 5.17e-05, 4.818e-05, 145.20780515, -.04062942, -.01183482]
    return {k: out[k] for k in ("Ceres", "Pluto", "Haumea", "Makemake", "Eris")}


def read(name):
    return (HERE / name).read_text()


def main():
    if not STARS.exists():
        print("Downloading the star catalogue...")
        urllib.request.urlretrieve(URL, STARS)
    stars, speeds, names = catalogue()
    font = base64.b64encode((HERE / "SpaceGrotesk-latin.woff2").read_bytes()).decode()
    script = "const ALT=" + small(names) + ", FIGURES=" + small(figures(stars)) + ", CEPHEIDS=" + read("cepheids.json") + ";\n" + read("data.js").replace("__DWARFS__", small(dwarfs())) + read("sky.js") + read("engine.js")
    script = script.replace("__STARS__", small(stars)).replace("__VEL__", small(speeds)).replace("__LAND__", read("land.b64"))
    hindi = base64.b64encode((HERE / "NotoSansDevanagari.woff2").read_bytes()).decode()
    pages = {
        "universe.html": "<!DOCTYPE html>\n<html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>Deep Field universe</title>\n<style>\n"
        + read("style.css").replace("__FONT__", font).replace("__HINDI__", hindi) + "</style></head><body>\n" + read("body.html") + "<script>\n" + script + "</script></body></html>\n",
        "tonight.html": read("tonight.src.html").replace("__FONT__", font).replace("/*CORE*/", read("core.js") + read("sky.js")),
        "dock.html": read("dock.src.html").replace("__FONT__", font),
    }
    for name, page in pages.items():
        (APP / name).write_text(page)
        print(name, len(page))


if __name__ == "__main__":
    main()
