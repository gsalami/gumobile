# GuMobile

**Ein unabhängiges, günstiges Handy zum Selberbauen, das man per Stimme bedient.** Ein Raspberry Pi Zero 2 W, ein kleines Touch-Display, ein einziger Knopf, eine drehbare Kamera, eine Powerbank als Akku und ein 3D-gedrucktes Gehäuse. Statt Apps gibt es einen Agenten: Du redest, er erledigt es und zeigt das Ergebnis als Markdown auf dem Display.

*English summary: GuMobile is an open-source, DIY, voice-first "agentic" phone built around a Raspberry Pi Zero 2 W. No apps, one button, a small Markdown display. This repository contains the concept, the hardware build guide, the parts list and a working desktop emulator of the agent. Documentation is in German for now.*

Auf dem Pi Zero 2 W laufen Raspberry Pi OS Lite und der [GuOS-Webtest](pi-web/README.md). Die Weitwinkelkamera liefert Livebild und Fotos. Das Mikrofon des Computers ersetzt im Test die noch ausstehende Audioplatine. Das eigenständige GuOS-Systemabbild läuft bisher in der VM.

## Idee

- **Ein Knopf.** Halten heisst sprechen. Doppelklick schaltet den Echtzeit-Modus ein und aus. Ein Klick nimmt einen Anruf an, legt auf oder unterbricht den Agenten. Dreimal Klick schaltet stumm, fünfmal Klick ein und aus.
- **Display als Markdown-Viewer.** 3,5 Zoll, 320 × 480, Touch zum Wischen und Antippen. Der Agent liefert alles als Markdown, auch Webseiten. Eine einfache Bildschirmtastatur gibt es als Ausweg.
- **Der Agent fasst sich kurz.** Nur die Information, keine Füllwörter, kein "Ok" am Anfang. Stimme und Persönlichkeit lassen sich per Sprachbefehl ändern.
- **Er sagt, was verbunden ist.** Fehlt E-Mail oder Signal, sagt er das und wie man es verbindet, statt so zu tun als ob.
- **Einrichtung über USB und MCP.** WLAN, Konten und Kontakte stellt ein Agent wie Claude oder ChatGPT über den MCP-Server `gu-setup` ein.
- **Modell-Anbieter frei wählbar.** Abo, API-Schlüssel oder eigener Server.
- **Eigene Nummer.** LTE-Modem mit SIM für Anrufe und SMS.

## Was der Agent heute im Emulator kann

| Bereich | Stand |
|---|---|
| Sprache in Echtzeit, Stumm-Modus, Tastatur | läuft (OpenAI Realtime API) |
| Wetter, Websuche, Webseiten als Markdown | läuft mit echtem Internet |
| Adressbuch anlegen, ändern, durchsuchen | läuft, lokal gespeichert |
| E-Mail lesen, schreiben, senden, Foto anhängen | läuft über IMAP und SMTP mit eigenem Konto |
| Signal lesen und senden, auch Fotos | läuft über signal-cli als verknüpftes Gerät |
| Slack lesen, durchsuchen, schreiben | läuft über eine eigene Slack-App mit Nutzer-Token |
| Claude Code per Stimme bedienen | läuft auf dem Computer, standardmässig nur lesend |
| Verlauf aller Gespräche, durchsuchbar nach Datum | läuft, lokal gespeichert |
| Stimme und Persönlichkeit wechseln | läuft |
| Anrufe und SMS | simuliert, braucht das Modem am echten Gerät |

Vor jedem echten Senden oder Löschen fragt der Agent nach, und das Gerät verlangt zusätzlich eine Bestätigung von Hand: ein Tipp aufs Display oder ein Klick auf den Knopf.

## Schnellstart Emulator

Braucht nur Python 3.9 oder neuer und einen OpenAI-API-Schlüssel.

```
cd emulator-lokal
echo "OPENAI_API_KEY=dein-schlüssel" > .env
python3 server.py
```

Dann http://localhost:8765 öffnen. E-Mail und Signal verbindest du auf http://localhost:8765/einrichten. Alles Weitere steht in [emulator-lokal/README.md](emulator-lokal/README.md).

## Inhalt

| Ordner | Inhalt |
|---|---|
| [docs/HARDWARE.md](docs/HARDWARE.md) | Bauanleitung: Teile, Verdrahtung, Zusammenbau, Gehäuse |
| [docs/EINKAUFSLISTE.md](docs/EINKAUFSLISTE.md) | Teile mit Preisen und Links (Schweiz und EU) |
| [ROADMAP.md](ROADMAP.md) | Entscheide, Stand, offene Punkte, Quellen |
| [pi-web/](pi-web/) | GuOS im Browser mit Pi-Kamera, Systemdaten und lokalen Funktionstests |
| [emulator-lokal/](emulator-lokal/) | Der Emulator mit echter Stimme und echtem Internet |
| [os/](os/) | GuOS: das eigene Linux-Abbild. Startet als virtuelle Maschine auf dem Mac direkt in den Agenten |
| [emulator/](emulator/) | Frühe Fassung des Emulators als einzelne HTML-Seite, ohne Server |
| [docs/uebersicht/](docs/uebersicht/) | Bebilderte Übersicht der Bauteile |
| `agent/`, `hardware/`, `case/` | Platz für Agent, Schaltpläne und Gehäuse-Dateien |

## Deine Daten bleiben bei dir

Schlüssel und Passwörter stehen in `emulator-lokal/.env`. Kontakte, Entwürfe, Verlauf, Fotos und Signal-Nachrichten liegen in `emulator-lokal/daten/`. Beides ist in `.gitignore` ausgeschlossen und gehört nie in einen Commit. Im Repo liegen nur erfundene Beispieldaten.

## Mitmachen

Das Projekt steht am Anfang. Am meisten helfen Tests am echten Gerät: Telefonie über VoLTE mit Schweizer SIM-Karten, Laufzeit mit Powerbank, signal-cli auf dem Pi Zero 2 W. Fehler und Ideen bitte als Issue.

## Lizenz

Software: GPL-3.0-or-later, siehe [LICENSE](LICENSE). Hardware, Gehäuse und Dokumentation: CERN-OHL-S v2, siehe [hardware/LICENSE](hardware/LICENSE).
