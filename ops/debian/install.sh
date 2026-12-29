#!/bin/bash
# The release builder appends a gzip archive after this shell program.
set -Eeuo pipefail
export PATH=/usr/sbin:/usr/bin:/sbin:/bin
umask 022
fail() { printf '%s\n' "$*" >&2; exit 1; }
[ "$(id -u)" = 0 ] || fail 'Run as root on the Debian server.'
[ "$(uname -m)" = x86_64 ] || fail 'This build is for 64-bit x86 Debian servers only.'
[ -d /run/systemd/system ] && command -v systemctl >/dev/null || fail 'This server needs systemd.'
case "${1:-}" in ''|80|3000) ;; *) fail 'Optional argument must be 80 or 3000.' ;; esac
[ "$#" -le 1 ] || fail 'Unexpected arguments.'
exec 9>/run/floorzero-install.lock
flock -n 9 || fail 'Another Floor Zero installation is in progress.'

base=/opt/floorzero
name=floorzero.service
unit=/etc/systemd/system/$name
digest=@DIGEST@
size=@SIZE@
stage=''
unit_temp=''
installed=0
registered=0
success=0
cleanup() {
  saved=$?
  set +e
  if [ "$success" = 0 ]; then
    if [ "$registered" = 1 ]; then
      systemctl disable --now "$name" >/dev/null 2>&1
      rm -f -- "$unit"
      systemctl daemon-reload
    fi
    if [ "$installed" = 1 ]; then rm -rf -- "$base"; fi
  fi
  if [ -n "$stage" ]; then rm -rf -- "$stage"; fi
  if [ -n "$unit_temp" ]; then rm -f -- "$unit_temp"; fi
  exit "$saved"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM HUP

report() {
  local ip="${FLOORZERO_PUBLIC_IP:-}"
  if [ -z "$ip" ] && [ -n "${SSH_CONNECTION:-}" ]; then
    read -r _ _ ip _ <<< "$SSH_CONNECTION"
  fi
  [[ "$ip" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]] || ip=SERVER_IP
  local suffix=":$port"
  if [ "$port" = 80 ]; then suffix=''; fi
  printf 'Floor Zero ready on TCP %s\nhttp://%s%s/\n' "$port" "$ip" "$suffix"
}

if [ -e "$base" ] || [ -L "$base" ] || [ -e "$unit" ] || [ -L "$unit" ] ||
   [ "$(systemctl show "$name" --property=LoadState --value)" != not-found ]; then
  # No in-place upgrades or forced restarts. Keep any active co-op rooms.
  if [ ! -L "$base" ] && [ ! -L "$unit" ] && [ -f "$base/.build" ] && [ -f "$unit" ] &&
     [ "$(cat "$base/.build")" = "$digest" ] && systemctl is-active --quiet "$name"; then
    port=$(sed -n 's/^Environment=PORT=//p' "$unit")
    [ -z "${1:-}" ] || [ "$port" = "$1" ] || fail 'A release is already active on a different port.'
    systemctl is-enabled --quiet "$name" || fail 'The previous release has been disabled.'
    # Both the unit and the previous installation must be root-owned.
    [ "$(stat -c '%u:%a' "$base")" = 0:755 ] && [ "$(stat -c '%u:%a' "$unit")" = 0:644 ] ||
      fail 'Unexpected ownership. Existing installation was left untouched.'
    "$base/node" "$base/probe.mjs" live "$port"
    echo 'Already deployed. No restart required.'
    report
    success=1
    exit 0
  fi
  fail 'Existing /opt/floorzero or floorzero.service found. Nothing was replaced.'
fi

[ -d /opt ] || install -d -m 0755 /opt
stage=$(mktemp -d /opt/.floorzero-install-XXXXXXXX)
printf 'Checking the release...\n'
tail -c "$size" -- "$0" > "$stage/archive"
printf '%s  %s\n' "$digest" "$stage/archive" | sha256sum -c --status - || fail 'Incomplete or damaged installer.'
mkdir "$stage/app"
tar --no-same-owner -xzf "$stage/archive" -C "$stage/app"
app="$stage/app"
chmod 0755 "$app"
printf '%s\n' "$digest" > "$app/.build"
"$app/node" "$app/probe.mjs" test
port=$("$app/node" "$app/probe.mjs" port "${1:-}")
if [ "$port" = 3000 ]; then echo 'Using TCP 3000. Existing HTTP services will not be changed.'; fi
unit_temp=$(mktemp /etc/systemd/system/.floorzero-XXXXXXXX)
sed "s/@PORT@/$port/g" "$app/floorzero.service" > "$unit_temp"
chmod 0644 "$unit_temp"
mv -Tn "$app" "$base"
[ ! -d "$app" ] || fail 'Target directory already exists.'
installed=1
ln "$unit_temp" "$unit"
registered=1
systemctl daemon-reload
systemctl enable --now "$name"
for _ in {1..35}; do
  if systemctl is-active --quiet "$name" && (exec 8<>"/dev/tcp/127.0.0.1/$port") 2>/dev/null; then
    break
  fi
  sleep 1
done
if ! systemctl is-active --quiet "$name" || ! systemctl is-enabled --quiet "$name" ||
   ! "$base/node" "$base/probe.mjs" live "$port"; then
  journalctl -u "$name" -n 12 --no-pager >&2 || true
  fail 'Health check failed. Rolling back the new installation.'
fi
success=1
report
exit 0
