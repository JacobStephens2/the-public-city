#!/bin/sh
# Starts The Public City.
#
# The game's page runs inside Chromium's sandbox, which needs "user namespaces".
# SteamOS and most Linux systems allow them. A few (Ubuntu 24.04 and later, some
# containers) do not, and there Chromium would refuse to start at all. Only then
# is the sandbox left out: the page still has no network and no access to files.
here=$(CDPATH= cd -- "$(dirname -- "$(readlink -f -- "$0")")" && pwd)

sandbox_works() {
  [ "$(id -u)" != 0 ] || return 1
  [ "$(cat /proc/sys/kernel/apparmor_restrict_unprivileged_userns 2>/dev/null || echo 0)" = 0 ] || return 1
  [ "$(cat /proc/sys/kernel/unprivileged_userns_clone 2>/dev/null || echo 1)" = 1 ] || return 1
  [ "$(cat /proc/sys/user/max_user_namespaces 2>/dev/null || echo 1)" != 0 ] || return 1
  command -v unshare >/dev/null 2>&1 || return 0
  unshare -Ur true 2>/dev/null
}

if sandbox_works; then
  exec "$here/the-public-city-game" "$@"
fi
echo "The Public City: this system does not allow Chromium's sandbox, starting without it." >&2
exec "$here/the-public-city-game" --no-sandbox "$@"
