# Auf dem ersten Bildschirm startet direkt die Anzeige des GuMobile.
if [ "$(tty)" = "/dev/tty1" ] && [ -z "${WAYLAND_DISPLAY:-}" ]; then
  exec /usr/local/bin/gu-kiosk
fi
