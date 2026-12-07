#!/bin/sh
# Startet GuOS in einer QEMU-VM auf dem Mac. Vorher einmal ./bauen.sh ausfuehren.
#   ./starten.sh            Fenster mit dem Geraet
#   ./starten.sh --ohne-fenster   ohne Fenster, nur SSH (zum Testen)
# Zugang zur laufenden VM: ssh -p 2222 -i ~/.gumobile/os/ssh_key gu@localhost
set -eu

HIER="$(cd "$(dirname "$0")" && pwd)"
PROJEKT="$(dirname "$HIER")"
ZIEL="${GUOS_DIR:-$HOME/.gumobile/os}"
GERAET="${GUOS_GERAET:-$HOME/.gumobile/geraet}"
RAM="${GUOS_RAM:-2048}"
SSH_PORT="${GUOS_SSH_PORT:-2222}"
MIC_PORT="${GUOS_MIC_PORT:-4712}"

fehler() { echo "Fehler: $*" >&2; exit 1; }
[ -f "$ZIEL/guos.qcow2" ] || fehler "Kein Abbild gefunden. Zuerst $HIER/bauen.sh ausfuehren."
FW="$(dirname "$(dirname "$(command -v qemu-system-aarch64)")")/share/qemu/edk2-aarch64-code.fd"
[ -f "$FW" ] || FW="$(brew --prefix qemu)/share/qemu/edk2-aarch64-code.fd"

# Der Ordner "geraet" ist der Speicher des Handys: Schluessel (.env) und eigene Daten (daten/).
# Er liegt auf dem Mac und wird in die VM eingebunden.
mkdir -p "$GERAET/daten"
chmod 700 "$GERAET"
if [ ! -f "$GERAET/.env" ]; then
  if [ -f "$PROJEKT/emulator-lokal/.env" ]; then
    cp "$PROJEKT/emulator-lokal/.env" "$GERAET/.env"
    echo "Schluessel aus emulator-lokal/.env nach $GERAET/.env uebernommen."
  else
    printf '# OPENAI_API_KEY=sk-...\n' > "$GERAET/.env"
    echo "Hinweis: Trage deinen OpenAI-Schluessel in $GERAET/.env ein, sonst bleibt der Agent stumm."
  fi
  chmod 600 "$GERAET/.env"
fi

ANZEIGE="-display cocoa,zoom-to-fit=off"
[ "${1:-}" = "--ohne-fenster" ] && ANZEIGE="-display none"

cd "$ZIEL"

# Mikrofon: QEMU von Homebrew gibt unter macOS nur Ton aus. Darum nimmt ffmpeg das
# Mikrofon des Mac auf und schickt es in die VM. Laeuft, solange die VM laeuft.
if [ "${GUOS_MIC:-1}" = "1" ] && command -v ffmpeg >/dev/null; then
  (
    sleep 8
    while kill -0 $$ 2>/dev/null; do
      ffmpeg -nostdin -loglevel error -fflags nobuffer -flags low_delay \
        -f avfoundation -i ":${GUOS_MIC_GERAET:-default}" -ac 1 -ar 48000 -f s16le -flush_packets 1 \
        "tcp://127.0.0.1:$MIC_PORT" >> mikrofon.log 2>&1 || true
      sleep 2
    done
  ) &
else
  echo "Hinweis: Ohne ffmpeg (brew install ffmpeg) hat die VM kein Mikrofon."
fi
# Frischer UEFI-Speicher bei jedem Start, damit immer von der Platte gestartet wird
dd if=/dev/zero of=uefi-vars.fd bs=1m count=64 2>/dev/null
exec qemu-system-aarch64 \
  -name "GuMobile" \
  -machine virt -accel hvf -cpu host -smp 4 -m "$RAM" \
  -drive if=pflash,format=raw,readonly=on,file="$FW" \
  -drive if=pflash,format=raw,file=uefi-vars.fd \
  -drive if=none,id=platte,format=qcow2,file=guos.qcow2 \
  -device virtio-blk-pci,drive=platte,bootindex=0 \
  -nic user,ipv6=off,model=virtio-net-pci,hostfwd=tcp:127.0.0.1:"$SSH_PORT"-:22,hostfwd=tcp:127.0.0.1:"$MIC_PORT"-:4712 \
  -virtfs local,path="$GERAET",mount_tag=geraet,security_model=none,id=geraet \
  -device virtio-gpu-pci,xres=640,yres=680 \
  -device qemu-xhci -device usb-kbd -device usb-tablet \
  -audiodev coreaudio,id=ton -device virtio-sound-pci,audiodev=ton \
  -serial file:start.log -monitor unix:monitor.sock,server,nowait \
  $ANZEIGE
