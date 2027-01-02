# Deep Field

A Linux desktop for astronomers and space lovers. Your wallpaper is a live, 3D map of the universe.
It runs on top of the desktop you already have.

### [▶ Try the universe in your browser](https://axolotl094.github.io/Deepfield/)

Nothing to install. It works on phones too: drag to turn, pinch or scroll to zoom, tap a name to fly there, and search for anything from Titan to the Crab Nebula.

![The Deep Field desktop](screenshots/desktop.png)

## What it does

- **Live universe wallpaper.** Planets, dwarf planets and moons sit where they are right now. Fly from Saturn's rings out to nearby stars, nebulae, the Milky Way and other galaxies. Search about 5,000 stars by name.
- **Tonight panel.** The Moon's phase, which planets are up and when, and a calendar with the Moon for every day.
- **Animated dock.** Icons swell smoothly under the cursor. It slides away when a window needs the space. Touch the left edge of the screen to bring it back.
- **Three-finger swipe.** Down clears your windows away, up brings them back.
- **Just the universe.** Double-click the wallpaper to hide everything else, and double-click again to bring it back.
- **Still your desktop.** Your own settings, shortcuts and apps keep working.
- **Light.** The map draws nothing while nothing moves. In testing it used about 0.2% of one processor core when idle, and about 450 MB of memory.

On GNOME:

![Deep Field on GNOME](screenshots/gnome.png)

| Tonight | Exploring |
|---|---|
| ![Moon phase, planets and calendar](screenshots/tonight.png) | ![Saturn and its moons](screenshots/universe.png) |

## Constellations

Press the **Constellations** button (or C) to draw all 88, or search for one by name, in English or Hindi (`Leo`, `सिंह`, `singh`).

## Cepheid variables

Press **Cepheids** (or V) to watch twelve well-known ones pulse, or search a name like `Delta Cephei`. Their periods and brightness ranges are real, shown with one day every second; distances are approximate.

## Just want the map?

[Open it in your browser](https://axolotl094.github.io/Deepfield/), or download [`app/universe.html`](app/universe.html) to use it offline. It is one file and works on any computer.

## Which desktops does it work on?

You don't need any particular desktop. What you get depends on what yours allows:

| Desktop | Universe wallpaper and Tonight | Dock | Three-finger swipe | Tested on |
|---|---|---|---|---|
| **COSMIC** 1.12 or newer | Yes | Yes | Yes | 1.12, on a real laptop |
| **GNOME** | Yes | Keeps its own | Keeps its own | 46 (Wayland) |
| **KDE Plasma** | Yes | Keeps its own | Keeps its own | 5.27 (Wayland) |
| **Cinnamon, Xfce** | Yes | Yes | Yes | 6.0, 4.18 |
| **Sway, labwc** | Yes | Yes | Yes | 1.9, 0.7 |
| **Openbox** and other X11 window managers | Yes | With a compositor such as picom | Yes | 3.6 |
| **Hyprland** | Should work | Should work | Should work | Not tested yet |

On COSMIC you also get a matching blue theme, and a see-through bar that hides behind big windows. Everywhere else your bar and colours stay as they are.

Apart from COSMIC, these were tested in virtual sessions rather than on real laptops, so the swipe has not been tried there with a real touchpad. Deep Field appears on your main screen only. If something is off, please open an issue.

## Install

1. Install the packages it needs:

   | Distribution | Command |
   |---|---|
   | Arch | `sudo pacman -Syu --needed python-gobject gtk-layer-shell webkit2gtk-4.1 libwnck3` |
   | Fedora | `sudo dnf install python3-gobject gtk-layer-shell webkit2gtk4.1 libwnck3` |
   | Ubuntu, Debian, Mint, Pop!_OS | `sudo apt install python3-gi gir1.2-gtklayershell-0.1 gir1.2-webkit2-4.1 gir1.2-wnck-3.0` |
   | openSUSE | `sudo zypper install python3-gobject-Gdk typelib-1_0-GtkLayerShell-0_1 typelib-1_0-WebKit2-4_1 typelib-1_0-Wnck-3_0` |

2. Download it and run the installer, as yourself and without `sudo`:

   ```bash
   git clone https://github.com/axolotl094/deepfield.git
   cd deepfield
   bash install.sh
   ```

3. On COSMIC, log out and back in once. On Hyprland, Sway and labwc, add the line the installer shows you, so that it starts at every login. Elsewhere it starts by itself.

The installer asks for your location, for rise and set times. It stays on your computer. Where the swipe is used, it also asks for your password once, to let your login read the touchpad. It never reads the keyboard.

The Ubuntu command has been tested. The others are given in good faith, so please open an issue if a name is wrong.

## Updating

Run this from the folder you cloned. It downloads what's new and installs it over your copy:

```sh
bash update.sh
```

No need to undo or delete anything first. Your town and your saved old look are kept.

## Undo it

```bash
bash ~/.local/share/deepfield/undo.sh
```

This removes it from your desktop. COSMIC's settings, the only ones it changes, go back exactly as they were.

## Using it

| Do this | To |
|---|---|
| Double-click the wallpaper | Hide or show everything else |
| Drag and scroll on the wallpaper | Turn and zoom |
| Open **Universe** from the dock or your app menu | Fly around, with search and time controls (Esc closes it) |
| Open **Tonight** from the dock, your app menu, or the bar on COSMIC | See the Moon and planets |
| Right-click a dock icon | See its windows, pin it or close it |
| Touch the left edge of the screen | Bring back a hidden dock (and the top edge for the bar, on COSMIC) |

Your settings are in `~/.config/deepfield.json`. Change your location there, or add `"dock": false` or `"swipe": false` to turn those off (`true` turns them on where they are normally off). Then log out and in.

## If something goes wrong

- **Your bar disappeared (Hyprland, Sway):** it may be on the same layer as the map. In Waybar's config, set `"layer": "top"`.
- **Desktop icons disappeared:** the map covers them. That is a limitation for now.
- **Anything else:** look in `~/.local/share/deepfield/log.txt`, and include it when you open an issue, along with your distribution, desktop and version.

## How accurate is it?

Planets are within a fraction of a degree for dates between 1800 and 2050, and moons within a few degrees along their orbits. Rise and set times are good to about two minutes. Planet surfaces and the shapes of nebulae and galaxies are illustrations. Please don't use this for navigation or telescope pointing.

## Changing it

The desktop part is plain Python in `app/`. `desktop.py` decides how it sits on each desktop. The map, dock and Tonight panel are built from `src/`:

```bash
python3 src/build.py
```

## Licence

MIT for the code. The star data is CC BY-SA 4.0. See [CREDITS.md](CREDITS.md).
