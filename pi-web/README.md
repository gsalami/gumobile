# GuOS im Browser testen

Der Webtest verwendet das Display, die Knopfgesten, den Markdown-Viewer, die Bildschirmtastatur und die Anrufsimulation aus dem GuOS-Kiosk. Die Testseite läuft mit Python auf Raspberry Pi OS Lite. Für diesen Test bleiben die VM, die KI-Dienste und die echten Benutzerkonten ausgeschaltet.

## Auf dem Mac starten

Vorausgesetzt sind ein Pi im gleichen Netz, ein bereits geprüfter SSH-Hostschlüssel, SSH-Anmeldung mit Schlüssel und ein Raspberry Pi OS mit Python 3 und den Programmen `rpicam-vid` und `rpicam-still`. Das Startskript verwendet `gu@gumobile.local` und `~/.ssh/gumobile_ed25519`. Ein anderer Schlüssel lässt sich über `GU_PI_KEY` angeben.

1. Auf `GuOS.command` doppelklicken oder im Projektordner `./pi-web/GuOS.command` ausführen.
2. [GuOS auf dem Mac öffnen](http://127.0.0.1:8792/). Das Terminal für die Verbindung offen lassen.
3. Im Terminal mit **Ctrl+C** beenden. Bei einem Neustart des Pi die Verbindung erneut starten.

Beide Seiten lauschen nur auf der Loopback-Adresse. Das Startskript kopiert die Oberfläche, drei Beispieldateien und den Testserver in ein temporäres Verzeichnis auf dem Pi. Es überträgt weder die Datei `.env` noch private Daten aus dem Emulator. Es installiert keinen Autostart.

## Ausprobieren

- **Kamera** öffnet die Bedienelemente. «Livebild» startet die Pi-Kamera für maximal zwei Minuten. «Foto» stoppt die Vorschau und löst in voller Auflösung aus. Auf der Kameraseite löst auch ein kurzer Druck auf den orangen Knopf aus. Die Drehung gilt für die nächste Aufnahme. «Speichern» lädt das letzte Bild herunter. Beim Neuladen gehen ungespeicherte Bilder verloren.
- **Gerätestatus** liest Temperatur, WLAN, Laufzeit und verfügbaren Speicher vom Pi. Der Schalter unter dem Display legt die Oberfläche schlafen. Er fährt den Pi nicht herunter.
- **Anruf testen** lässt einen simulierten Anruf eingehen. Ein kurzer Klick auf den orangen Knopf nimmt ab, der nächste legt auf. Nummern im Adressbuch starten ebenfalls Testanrufe.
- **Leertaste oder orangen Knopf halten** nimmt am Computer bis zu 15 Sekunden auf. Loslassen spielt den Ton im Browser ab. Doppelklick startet oder stoppt die Pegelanzeige, drei Klicks schalten stumm, fünf wechseln in den Ruhezustand oder zurück. Ton wird im Tab verarbeitet.
- **Tastatur** oder Eingabefeld akzeptieren lokale Befehle wie `Status`, `Kamera`, `Post`, `Kontakte`, `Signal`, `Anruf` und `Start`. Die Beispieldaten lassen sich lesen. Es wird nichts versendet.

## Test

Mit laufendem Tunnel, Node.js, Playwright und Chrome auf dem Mac prüft `node pi-web/test.cjs` die Bedienung mit Testaudio. Der Test blockiert externe Anfragen und alle Kameraaufrufe. Die echte Kamera lässt sich separat über die Oberfläche prüfen.
