#!/bin/sh
# Baut das GuOS-Abbild fuer die VM: Alpine Linux arm64 plus GuMobile-Agent und Kiosk-Anzeige.
# Laeuft auf einem Mac mit Apple-Chip und QEMU (brew install qemu). Kein Docker noetig.
# Das Abbild liegt danach in ~/.gumobile/os/guos.qcow2, nicht im Projektordner.
set -eu

HIER="$(cd "$(dirname "$0")" && pwd)"
PROJEKT="$(dirname "$HIER")"
ZIEL="${GUOS_DIR:-$HOME/.gumobile/os}"
ALPINE="${GUOS_ALPINE:-3.25.0}"
ZWEIG="v${ALPINE%.*}"
BASIS="alpine-${ALPINE}-aarch64-cloudinit-r0.qcow2"
URL="https://dl-cdn.alpinelinux.org/alpine/${ZWEIG}/releases/cloud/${BASIS}"
GROESSE="${GUOS_DISK:-4G}"

fehler() { echo "Fehler: $*" >&2; exit 1; }

[ "$(uname -s)" = "Darwin" ] && [ "$(uname -m)" = "arm64" ] || fehler "Dieses Skript ist fuer Macs mit Apple-Chip."
command -v qemu-system-aarch64 >/dev/null || fehler "QEMU fehlt. Installieren mit: brew install qemu"
FW="$(dirname "$(dirname "$(command -v qemu-system-aarch64)")")/share/qemu/edk2-aarch64-code.fd"
[ -f "$FW" ] || FW="$(brew --prefix qemu)/share/qemu/edk2-aarch64-code.fd"
[ -f "$FW" ] || fehler "UEFI-Firmware von QEMU nicht gefunden."

mkdir -p "$ZIEL/cache"
cd "$ZIEL"

# 1. Basis laden und pruefen
if [ ! -f "cache/$BASIS" ]; then
  echo "Lade $BASIS (rund 200 MB) ..."
  curl -fL --retry 3 -o "cache/$BASIS.teil" "$URL"
  SOLL="$(curl -fsSL "$URL.sha512" | awk '{print $1}')"
  IST="$(shasum -a 512 "cache/$BASIS.teil" | awk '{print $1}')"
  [ "$SOLL" = "$IST" ] || fehler "Pruefsumme von $BASIS stimmt nicht."
  mv "cache/$BASIS.teil" "cache/$BASIS"
fi

# 2. Schluessel fuer den Zugang per SSH (nur fuer diese VM)
[ -f ssh_key ] || ssh-keygen -q -t ed25519 -N "" -C "guos-vm" -f ssh_key

# 3. Paket mit Agent, Systemdateien und Einrichtungsskript
SAAT="$(mktemp -d)"
trap 'rm -rf "$SAAT"' EXIT
mkdir -p "$SAAT/pack/gumobile" "$SAAT/iso"
(cd "$PROJEKT/emulator-lokal" && cp ./*.py ./*.html "$SAAT/pack/gumobile/" && cp -R beispieldaten "$SAAT/pack/gumobile/")
cp -R "$HIER/rootfs" "$SAAT/pack/rootfs"
cp "$HIER/provision.sh" "$SAAT/pack/provision.sh"
cp ssh_key.pub "$SAAT/pack/ssh_key.pub"
find "$SAAT/pack" -name .DS_Store -delete
COPYFILE_DISABLE=1 tar -C "$SAAT/pack" -czf "$SAAT/iso/guos.tgz" .

cat > "$SAAT/iso/meta-data" <<META
instance-id: guos-bau-$(date +%s)
local-hostname: gumobile
META
cat > "$SAAT/iso/user-data" <<USER
#cloud-config
runcmd:
  - |
    exec > /dev/ttyAMA0 2>&1
    echo "GUOS: Einrichtung beginnt"
    n=0; until ip -4 route | grep -q default || [ \$n -ge 30 ]; do n=\$((n+1)); sleep 1; done
    mkdir -p /mnt/saat /tmp/guos
    modprobe isofs 2>/dev/null
    mount -t iso9660 -o ro /dev/vdb /mnt/saat || mount -o ro LABEL=cidata /mnt/saat
    tar -C /tmp/guos -xzf /mnt/saat/guos.tgz
    GU_UID=$(id -u) sh /tmp/guos/provision.sh || echo "GUOS-BAU-FEHLER"
    umount /mnt/saat
    poweroff
USER
rm -f saat.iso
hdiutil makehybrid -quiet -iso -joliet -default-volume-name cidata -o saat.iso "$SAAT/iso"

# 4. Platte anlegen und einmal starten: cloud-init richtet das System ein und schaltet aus
rm -f guos.qcow2.teil bau.log
cp "cache/$BASIS" guos.qcow2.teil
qemu-img resize -q guos.qcow2.teil "$GROESSE"
dd if=/dev/zero of=uefi-vars.fd bs=1m count=64 2>/dev/null

echo "Richte das System ein. Das dauert einige Minuten. Protokoll: $ZIEL/bau.log"
qemu-system-aarch64 \
  -machine virt -accel hvf -cpu host -smp 4 -m 2048 \
  -drive if=pflash,format=raw,readonly=on,file="$FW" \
  -drive if=pflash,format=raw,file=uefi-vars.fd \
  -drive if=none,id=platte,format=qcow2,file=guos.qcow2.teil \
  -device virtio-blk-pci,drive=platte,bootindex=0 \
  -drive if=virtio,format=raw,readonly=on,file=saat.iso \
  -nic user,ipv6=off,model=virtio-net-pci \
  -display none -serial file:bau.log -monitor none

grep -a -q "GUOS-BAU-OK" bau.log || fehler "Einrichtung fehlgeschlagen. Siehe $ZIEL/bau.log"
mv guos.qcow2.teil guos.qcow2
rm -f saat.iso
echo "Fertig: $ZIEL/guos.qcow2 ($(du -h guos.qcow2 | awk '{print $1}'))"
echo "Starten mit: $HIER/starten.sh"
