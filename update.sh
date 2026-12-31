#!/bin/bash
# Gets the newest Deep Field and installs it over the one you have. Your settings and saved look are kept.
{
  set -euo pipefail
  cd "$(dirname "$0")"
  [ -d .git ] || { echo "This folder wasn't made with 'git clone', so it can't update itself. See Updating in README.md." >&2; exit 1; }
  git pull --ff-only
  DEEPFIELD_UPDATE=1 bash install.sh
  exit
}
