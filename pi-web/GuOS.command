#!/bin/bash
# Läuft auf dem Mac. Nur die explizit aufgeführten Dateien verlassen den Rechner.
set -euo pipefail
cd "$(dirname "$0")/.."
url=http://127.0.0.1:8792
target=gu@gumobile.local
key="${GU_PI_KEY:-$HOME/.ssh/gumobile_ed25519}"
ssh_opts=(-o StrictHostKeyChecking=yes -o IdentitiesOnly=yes -o IdentityAgent=none -o ForwardAgent=no
          -o ConnectTimeout=8 -o BatchMode=yes -o ServerAliveInterval=10 -o ServerAliveCountMax=3 -i "$key")
ready() {
  curl -fsS --max-time 3 "$url/status" 2>/dev/null | grep -q '"host": "gumobile"'
}
if ready; then
  echo "GuOS läuft schon auf $url"
  if [[ ${1:-} != --no-open ]]; then open "$url"; fi
  exit
fi
echo 'Verbinde mit dem Pi …'
remote=$(COPYFILE_DISABLE=1 tar --no-xattrs -cf - pi-web/{server.py,pi.js,pi.css,assistant.js} emulator-lokal/index.html \
  emulator-lokal/beispieldaten/{kontakte,mails,signal}.json |
  ssh "${ssh_opts[@]}" "$target" '
    set -eu
    umask 077
    dir=$(mktemp -d /tmp/guos-test.XXXXXXXX)
    tar -xf - -C "$dir"
    echo "$dir"')
[[ $remote =~ ^/tmp/guos-test\.[a-zA-Z0-9]{8}$ ]] || exit 1
echo "GuOS auf $url – mit Ctrl+C beenden."
ssh "${ssh_opts[@]}" -o ExitOnForwardFailure=yes -L 127.0.0.1:8792:127.0.0.1:8792 \
  -tt "$target" "cd '$remote' || exit 1; trap 'rm -rf -- $remote' EXIT; python3 -B pi-web/server.py" </dev/null &
pid=$!
python=python3
if [[ -x /opt/homebrew/bin/python3 ]]; then python=/opt/homebrew/bin/python3; fi
"$python" -B pi-web/voice.py &
voice=$!
trap 'kill "$pid" "$voice" 2>/dev/null || true' EXIT
sleep 2
if ! kill -0 "$pid" "$voice" 2>/dev/null || ! ready; then
  echo "GuOS antwortet noch nicht. Prüfe die SSH-Verbindung und Port 8792."
  exit 1
fi
if [[ ${1:-} != --no-open ]]; then open "$url"; fi
wait "$pid"
