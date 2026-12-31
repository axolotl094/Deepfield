#!/bin/bash
# Deep Field. Run:  bash install.sh        Undo with:  bash ~/.local/share/deepfield/undo.sh
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)/app
data=${XDG_DATA_HOME:-$HOME/.local/share}; config=${XDG_CONFIG_HOME:-$HOME/.config}
app=$data/deepfield
say() { printf '\n\033[1m%s\033[0m\n' "$*"; }
stop() { printf '\n%s\nNothing has been changed.\n' "$*" >&2; exit 1; }

[ "$(id -u)" -ne 0 ] || stop "Run this as yourself, without sudo."
[ -n "${WAYLAND_DISPLAY:-}${DISPLAY:-}" ] || stop "Run this in a terminal inside your desktop."
desktop=${XDG_CURRENT_DESKTOP:-}; cosmic=
case $desktop in *COSMIC*) cosmic=1 ;; esac
if [ "$cosmic" ]; then
  command -v cosmic-settings >/dev/null || stop "cosmic-settings is missing."
  # older COSMIC versions store the bar's settings differently
  if grep -qsE 'None|Some' /usr/share/cosmic/com.system76.CosmicPanel.Panel/v1/autohide; then stop "On COSMIC, this needs version 1.12 or newer. Please update COSMIC first."; fi
fi
if command -v pacman >/dev/null; then need="sudo pacman -Syu --needed python-gobject gtk-layer-shell webkit2gtk-4.1 libwnck3"
elif command -v dnf >/dev/null; then need="sudo dnf install python3-gobject gtk-layer-shell webkit2gtk4.1 libwnck3"
elif command -v apt >/dev/null; then need="sudo apt install python3-gi gir1.2-gtklayershell-0.1 gir1.2-webkit2-4.1 gir1.2-wnck-3.0"
elif command -v zypper >/dev/null; then need="sudo zypper install python3-gobject-Gdk typelib-1_0-GtkLayerShell-0_1 typelib-1_0-WebKit2-4_1 typelib-1_0-Wnck-3_0"
else need="PyGObject, gtk-layer-shell, libwnck 3 and WebKitGTK 4.1 (the GTK 3 version), from your distribution"; fi
wnck=; case $desktop in *GNOME*|*Unity*|*Pantheon*) wnck=1 ;; esac; [ -n "${WAYLAND_DISPLAY:-}" ] || wnck=1
WNCK=$wnck /usr/bin/python3 - <<'P' || stop "Install these first, then run this again:   $need"
import os, sys
try:
    import gi
    for n, v in (("Gdk", "3.0"), ("Gtk", "3.0"), ("GtkLayerShell", "0.1"), ("WebKit2", "4.1")) + ((("Wnck", "3.0"),) if os.environ["WNCK"] else ()):
        gi.require_version(n, v)
except (ImportError, ValueError) as e:
    sys.exit(f"Missing: {e}")
P

say "Saving your current look"
mkdir -p "$app"
if [ -z "$cosmic" ]; then echo "Nothing to save. Outside COSMIC, Deep Field doesn't change your desktop's settings."
elif [ -e "$app/before.tar.gz" ]; then echo "Already saved earlier, so keeping that one."
else
  mkdir -p "$config/cosmic"
  tar -czf "$app/before.tar.gz.part" -C "$config" cosmic && mv "$app/before.tar.gz.part" "$app/before.tar.gz"; echo "Saved to $app/before.tar.gz"
fi

say "Copying the files"
cp "$here"/{deepfield.py,desktop.py,windows.py,xwindows.py,dock.py,icons.py,swipe.py,settings.py,universe.html,tonight.html,dock.html,deepfield.ron,saturn.jpg} "$here/../undo.sh" "$app/"
mkdir -p "$data/fonts/deepfield" "$data/icons/hicolor/scalable/apps" "$data/applications" "$config/autostart"
cp "$here"/SpaceGrotesk.ttf "$here"/SpaceGrotesk-OFL.txt "$data/fonts/deepfield/"; fc-cache -f "$data/fonts" || true
for i in universe tonight; do cp "$here/$i.svg" "$data/icons/hicolor/scalable/apps/deepfield-$i.svg"; done
run="/usr/bin/python3 $app/deepfield.py"
entry() { printf '[Desktop Entry]\nType=Application\n%s\n' "$2" > "$1"; }
entry "$data/applications/deepfield.Universe.desktop" $'Name=Universe\nComment=Fly through the solar system, stars and galaxies\nCategories=Education;Astronomy;\nIcon=deepfield-universe\nExec='"$run universe"
if [ "$cosmic" ]; then                                 # there, a button in the bar opens it
  entry "$data/applications/deepfield.Tonight.desktop"  $'Name=Tonight\nNoDisplay=true\nIcon=weather-clear-night-symbolic\nExec='"$run tonight"
  entry "$data/applications/deepfield.TonightButton.desktop" $'Name=Tonight button\nComment=Opens the Moon, planets and calendar panel\nNoDisplay=true\nIcon=weather-clear-night-symbolic\nExec=cosmic-panel-button deepfield.Tonight\nX-CosmicApplet=true'
else
  entry "$data/applications/deepfield.Tonight.desktop"  $'Name=Tonight\nComment=The Moon, planets and a calendar\nCategories=Education;Astronomy;\nIcon=deepfield-tonight\nExec='"$run tonight"
fi
# at login: start it, and start it again if it ever crashes (up to five times, while the desktop is still there)
cat > "$app/start.sh" <<S
#!/bin/sh
n=0
there() { if [ -n "\$WAYLAND_DISPLAY" ]; then [ -S "\$XDG_RUNTIME_DIR/\$WAYLAND_DISPLAY" ]; else [ -n "\$DISPLAY" ]; fi; }
until $run >"$app/log.txt" 2>&1 </dev/null; do n=\$((n+1)); sleep 2; [ \$n -lt 5 ] && there || exit 1; done
S
entry "$config/autostart/deepfield.desktop" $'Name=Deep Field\nIcon=deepfield-universe\nExec=sh '"$app/start.sh"

if [ ! -e "$config/deepfield.json" ]; then
  say "Where are you?"
  /usr/bin/python3 "$app/settings.py" place "$config/deepfield.json" </dev/tty 2>/dev/null || /usr/bin/python3 "$app/settings.py" place "$config/deepfield.json" </dev/null
fi

if [ "$cosmic" ] && [ -z "${DEEPFIELD_UPDATE:-}" ]; then
  say "Colours and bar"
  cosmic-settings appearance import "$app/deepfield.ron" || echo "The colours could not be applied. In Settings > Desktop > Appearance, import $app/deepfield.ron yourself."
  /usr/bin/python3 "$app/settings.py"
fi

case $desktop in
*GNOME*|*KDE*|*Unity*|*Pantheon*) ;;                   # these have touchpad swipes of their own
*)
  say "Three-finger swipe"
  echo "This needs your password once. It lets your own login read the touchpad (only the touchpad, never the keyboard)."
  rule='ACTION!="remove", SUBSYSTEM=="input", KERNEL=="event*", ENV{ID_INPUT_TOUCHPAD}=="1", TAG+="uaccess"'
  if [ "$(cat /etc/udev/rules.d/70-deepfield-touchpad.rules 2>/dev/null)" = "$rule" ]; then echo "Already set up."
  elif printf '%s\n' "$rule" | sudo tee /etc/udev/rules.d/70-deepfield-touchpad.rules >/dev/null; then
    sudo udevadm control --reload && sudo udevadm trigger --subsystem-match=input --action=change && sudo udevadm settle || true
  else echo "Skipped. Everything else still works."; fi ;;
esac

say "Starting it"
setsid -f sh "$app/start.sh" >/dev/null 2>&1 </dev/null
sleep 3; cat "$app/log.txt" 2>/dev/null || true
if [ "${DEEPFIELD_UPDATE:-}" ]; then say "Updated."; exit 0; fi
say "Done.${cosmic:+ Log out and back in once to finish.}"
line="sh $app/start.sh"
case $desktop in                                       # the first three don't start things at login by themselves
*Hyprland*) printf 'To start it at every login, add this line to %s/hypr/hyprland.conf:\n\n  exec-once = %s\n\n' "$config" "$line" ;;
*sway*)     printf 'To start it at every login, add this line to %s/sway/config:\n\n  exec %s\n\n' "$config" "$line" ;;
*labwc*)    printf 'To start it at every login, add this line to %s/labwc/autostart:\n\n  %s &\n\n' "$config" "$line" ;;
*GNOME*|*KDE*|*COSMIC*|*XFCE*|*innamon*|*MATE*|*LXQt*|*Budgie*) echo "It will start by itself at every login." ;;
*)          printf 'If it does not start at your next login, have your desktop run:  %s\n' "$line" ;;
esac
echo "To undo everything:  bash $app/undo.sh"
