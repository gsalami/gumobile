# GuOS: das Betriebssystem des GuMobile

GuOS ist ein schlankes Linux, das direkt in den GuMobile-Agenten startet. Es gibt keinen Desktop und keine Apps: Das System fährt hoch, startet den Agenten als Dienst und zeigt das Gerät bildschirmfüllend an.

Diese erste Fassung läuft als **virtuelle Maschine auf einem Mac mit Apple-Chip**. Dieselbe Basis (Alpine Linux arm64, dieselbe wie bei postmarketOS) läuft später auf dem Raspberry Pi.

## Unterschied zum Emulator

| | Emulator (`emulator-lokal/`) | GuOS in der VM |
|---|---|---|
| Was läuft | eine Webseite im Browser des Mac | ein eigenes Linux mit eigenem Kernel |
| Start | `python3 server.py`, dann Browser öffnen | VM starten, das System macht den Rest |
| Agent | Prozess auf dem Mac | Dienst `gumobile-agent` im GuOS |
| Anzeige | Tab im Browser | Kiosk: cage (Wayland) mit Chromium, ohne Desktop |
| Daten | `emulator-lokal/daten/` | `~/.gumobile/geraet/` auf dem Mac, in die VM eingebunden |

Der Agent ist derselbe Code. Beim Bauen wird er aus `emulator-lokal/` ins Abbild kopiert.

## Voraussetzungen

- Mac mit Apple-Chip (M1 oder neuer)
- QEMU: `brew install qemu`
- für das Mikrofon: `brew install ffmpeg`
- rund 2 GB freier Speicher

Docker und UTM braucht es nicht.

## Bauen und starten

```
./os/bauen.sh
./os/starten.sh
```

`bauen.sh` lädt Alpine Linux (rund 200 MB), startet es einmal ohne Fenster, installiert die Pakete und richtet alles ein. Das dauert einige Minuten. Das fertige Abbild liegt in `~/.gumobile/os/guos.qcow2`, also bewusst ausserhalb des Projektordners, damit weder Git noch Dropbox es mitnehmen.

`starten.sh` öffnet ein Fenster mit dem Gerät. Dasselbe macht ein Doppelklick auf `os/GuMobile.command` im Finder. Vom Start bis zur Anzeige vergehen rund 20 Sekunden. Fenster schliessen schaltet die VM aus.

Beim ersten Start kopiert `starten.sh` die Datei `emulator-lokal/.env` nach `~/.gumobile/geraet/.env`. Damit kennt das GuOS dieselben Zugänge wie der Emulator, also auch E-Mail und Slack, falls sie dort eingerichtet sind. Wie im Emulator fragt das Gerät vor jedem Senden nach. Wer das nicht will, löscht die Zeilen aus `~/.gumobile/geraet/.env`.

Nach einer Änderung am Agenten oder an den Systemdateien: `./os/bauen.sh` erneut ausführen. Die Daten in `~/.gumobile/geraet/` bleiben dabei erhalten.

## Bedienung in der VM

- Der orange Knopf: mit der Maus halten oder die Leertaste drücken.
- «TAST» oben im Display blendet die Tastatur ein.
- Ins Fenster klicken fängt die Maus nicht ein. Falls doch: `Ctrl` + `Alt` + `G` gibt sie frei.

## Was echt ist und was simuliert

| Teil | In der VM |
|---|---|
| Kernel, Systemstart, Dienste, Netz | echt (Alpine Linux, OpenRC) |
| Agent, Wetter, Websuche, E-Mail, Slack | echt, wie im Emulator |
| Display 320 × 480 mit Touch | Fenster, Maus statt Finger |
| Der eine Knopf | gezeichneter Knopf oder Leertaste |
| Lautsprecher | über den Mac (virtio-snd, PipeWire) |
| Mikrofon | Mikrofon des Mac, über `ffmpeg` in die VM geschickt |
| Kamera | simuliert, die VM hat keine |
| SIM, Anrufe, SMS | simuliert, es gibt kein Modem |
| Signal | nicht eingerichtet, `signal-cli` fehlt im Abbild |
| Claude Code per Stimme | nicht im Abbild, läuft später auf einem Server |

## Aufbau

```
os/
  bauen.sh        baut das Abbild (läuft auf dem Mac)
  starten.sh      startet die VM (läuft auf dem Mac)
  GuMobile.command  dasselbe per Doppelklick
  provision.sh    richtet das System ein (läuft einmal in der VM)
  rootfs/         Dateien, die ins System kopiert werden
    etc/init.d/gumobile-agent   der Agent als Dienst
    usr/local/bin/gu-kiosk      startet die Anzeige
    home/gu/.profile            Anmeldung auf tty1 startet gu-kiosk
```

Ablauf beim Hochfahren: UEFI, Kernel, OpenRC. OpenRC startet Netz, `seatd`, `sshd` und `gumobile-agent`. Auf dem ersten Bildschirm meldet sich der Benutzer `gu` ohne Passwort an, sein Profil startet `gu-kiosk`, und das zeigt `http://localhost:8765/?geraet=1` an.

Der Ordner `~/.gumobile/geraet/` ist der Speicher des Handys. Die VM bindet ihn über 9p unter `/var/lib/gumobile` ein. Dort liegen `.env` mit den Schlüsseln und `daten/` mit Kontakten, Verlauf und Entwürfen.

## Hineinschauen

```
ssh -p 2222 -i ~/.gumobile/os/ssh_key root@localhost
```

Nützlich in der VM:

- `rc-status` zeigt die Dienste.
- `tail -f /var/log/gumobile/agent.log` zeigt, was der Agent tut.
- `rc-service gumobile-agent restart` startet den Agenten neu.
- `cat /tmp/gu-kiosk.log` zeigt Meldungen der Anzeige.

Der Schlüssel `ssh_key` wird beim Bauen eigens für diese VM erzeugt. Der Zugang ist nur vom Mac selbst erreichbar (`127.0.0.1`).

## Einstellungen

| Variable | Wirkung | Standard |
|---|---|---|
| `GUOS_DIR` | Ordner für Abbild und Zwischenstände | `~/.gumobile/os` |
| `GUOS_GERAET` | Speicher des Handys auf dem Mac | `~/.gumobile/geraet` |
| `GUOS_RAM` | Arbeitsspeicher der VM in MB | `2048` |
| `GUOS_SSH_PORT` | Port für SSH auf dem Mac | `2222` |
| `GUOS_MIC` | `0` schaltet das Mikrofon ab | `1` |
| `GUOS_MIC_GERAET` | Name oder Nummer des Mikrofons, Liste mit `ffmpeg -f avfoundation -list_devices true -i ""` | `default` |
| `GUOS_ALPINE` | Version von Alpine Linux | `3.25.0` |

## Bekannte Grenzen

- **Mikrofon über einen Umweg:** QEMU von Homebrew kann unter macOS nur Ton ausgeben, kein Mikrofon aufnehmen. Darum nimmt `starten.sh` das Standard-Mikrofon des Mac mit `ffmpeg` auf und schickt den Ton über Port 4712 in die VM. Dort erscheint er als Tonquelle «Mikrofon des Mac». Solange die VM läuft, zeigt macOS den orangen Mikrofon-Punkt. Beim ersten Start fragt macOS, ob das Terminal das Mikrofon benutzen darf. Meldungen stehen in `~/.gumobile/os/mikrofon.log`. Die QEMU-Meldung `Could not create a backend for voice` ist dabei normal.
- **Kein Ins-Wort-Fallen per Stimme:** Der Ton läuft über Lautsprecher und Mikrofon des Mac, und das Gerät würde sich selbst hören. Darum bleibt im Echtzeit-Modus das Mikrofon zu, solange der Agent spricht. Unterbrechen geht mit einem Klick auf den Knopf.
- **Ton:** Das GuOS erkennt die Soundkarte. Ob die Stimme am Mac sauber klingt, ist noch nicht von Hand geprüft.
- **Arbeitsspeicher:** Chromium braucht deutlich mehr als die 512 MB des Pi Zero 2 W. Für das echte Gerät braucht es eine leichtere Anzeige.
- **Kein Abbild für den Pi:** Dieses Abbild startet über UEFI in QEMU. Für den Pi fehlen noch Bootloader, Gerätebaum und die Treiber für Display, Knopf, Kamera und Modem.
