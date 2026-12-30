#!/bin/bash
# Puts your desktop back the way it was before Deep Field.
set -euo pipefail
data=${XDG_DATA_HOME:-$HOME/.local/share}; config=${XDG_CONFIG_HOME:-$HOME/.config}; app=$data/deepfield; old=
[ -e "$app/deepfield.py" ] || { echo "Deep Field isn't installed here. Nothing has been changed." >&2; exit 1; }
if [ -e "$app/before.tar.gz" ]; then
  tar -tzf "$app/before.tar.gz" >/dev/null || { echo "Your saved settings are damaged. Nothing has been changed." >&2; exit 1; }
fi
/usr/bin/python3 "$app/deepfield.py" quit 2>/dev/null || true
if [ -e "$app/before.tar.gz" ]; then                   # COSMIC's settings are the only ones it ever changes
  old=$config/cosmic.deepfield-$(date +%Y%m%d-%H%M%S)
  mv "$config/cosmic" "$old"
  tar -xzf "$app/before.tar.gz" -C "$config"
fi
rm -f "$config/autostart/deepfield.desktop" "$data"/applications/deepfield.{Tonight,Universe,TonightButton}.desktop "$data"/icons/hicolor/scalable/apps/deepfield-{universe,tonight}.svg
rm -rf "$data/fonts/deepfield"
if [ -e /etc/udev/rules.d/70-deepfield-touchpad.rules ]; then
  echo "Your password is needed once, to remove the touchpad rule."
  sudo rm -f /etc/udev/rules.d/70-deepfield-touchpad.rules && sudo udevadm control --reload || true
fi
if [ "$old" ]; then
  echo "Your old look is back. Log out and in again to see all of it."
  echo "The Deep Field settings were kept in $old, and the program in $app. You can delete both."
else
  echo "Deep Field is off. If you added a line for it to your desktop's own config file, remove that too."
  echo "The program is still in $app. You can delete it."
fi
