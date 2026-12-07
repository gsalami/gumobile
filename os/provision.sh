#!/bin/sh
# Laeuft einmal in der VM (von bauen.sh ueber cloud-init gestartet) und macht aus
# einem frischen Alpine Linux das GuOS: Agent als Dienst, Anzeige im Kiosk-Modus.
set -eu
PACK="$(cd "$(dirname "$0")" && pwd)"
GU_UID="${GU_UID:-1000}"

echo "GUOS: Pakete installieren"
apk update -q
apk add -q \
  python3 ca-certificates tzdata agetty openssh-server \
  eudev udev-init-scripts seatd cage chromium mesa-dri-gallium \
  font-dejavu font-noto-emoji dbus \
  pipewire wireplumber pipewire-pulse alsa-utils

echo "GUOS: Benutzer und Dienste"
ln -sf /usr/share/zoneinfo/Europe/Zurich /etc/localtime
echo gumobile > /etc/hostname

# Der Benutzer bekommt die Nummer des Mac-Benutzers, damit er den eingebundenen
# Ordner mit .env und daten/ lesen und schreiben darf.
id gu >/dev/null 2>&1 || adduser -D -u "$GU_UID" -s /bin/sh -g "GuMobile" gu
sed -i 's/^gu:!/gu:*/' /etc/shadow
for g in video input audio seat; do addgroup gu "$g" 2>/dev/null || true; done

# Systemdateien und Agent
cp -R "$PACK/rootfs/." /
chmod 755 /etc/init.d/gumobile-agent /usr/local/bin/gu-kiosk
mkdir -p /opt/gumobile /var/lib/gumobile /var/log/gumobile
cp -R "$PACK/gumobile/." /opt/gumobile/
chmod -R a+rX /opt/gumobile
ln -sfn /var/lib/gumobile/.env /opt/gumobile/.env
ln -sfn /var/lib/gumobile/daten /opt/gumobile/daten
chown -R gu:gu /home/gu /var/lib/gumobile /var/log/gumobile

# SSH nur mit dem Schluessel dieser VM
for h in /root /home/gu; do
  mkdir -p "$h/.ssh"; cp "$PACK/ssh_key.pub" "$h/.ssh/authorized_keys"
  chmod 700 "$h/.ssh"; chmod 600 "$h/.ssh/authorized_keys"
done
chown -R gu:gu /home/gu/.ssh
sed -i 's/^root:!/root:*/' /etc/shadow
cat > /etc/ssh/sshd_config.d/guos.conf <<'SSH'
PasswordAuthentication no
PermitRootLogin prohibit-password
SSH

# Netz ohne cloud-init
cat > /etc/network/interfaces <<'NETZ'
auto lo
iface lo inet loopback

auto eth0
iface eth0 inet dhcp
NETZ

# Schneller ans Netz: keine Wartezeit fuer Adresspruefung und IPv6-Router
printf 'noarp\nnoipv6rs\n' >> /etc/dhcpcd.conf

# Geraete-Verwaltung fuer Anzeige, Maus und Tastatur
setup-devd udev >/dev/null 2>&1 || {
  rc-update add udev sysinit; rc-update add udev-trigger sysinit; rc-update add udev-settle sysinit
}
rc-update add seatd default
rc-update add dbus default
rc-update add sshd default
rc-update add networking boot 2>/dev/null || true
rc-update add gumobile-agent default

# Anmeldung ohne Passwort auf dem ersten Bildschirm, dort startet die Anzeige
# (die Konsolen verwaltet ab hier GuOS selbst, nicht mehr cloud-getty)
sed -i -e '/^tty1:/d' -e '/cloud-getty$/d' /etc/inittab
echo 'tty1::respawn:/sbin/agetty --autologin gu --noclear tty1 linux' >> /etc/inittab

# cloud-init hat seine Arbeit getan
touch /etc/cloud/cloud-init.disabled
for d in cloud-init-local cloud-init cloud-config cloud-final cloud-init-hotplugd cloud-init-ds-identify cloud-getty; do
  rc-update del "$d" default 2>/dev/null || true
  rc-update del "$d" boot 2>/dev/null || true
done

date -u +"GuOS 0.1 (VM), gebaut %Y-%m-%d %H:%M UTC" > /etc/guos-release
rm -rf /var/cache/apk/* /tmp/guos
sync
echo "GUOS-BAU-OK"
