# GuMobile Emulator v0.2 (lokal)

Emulator des GuMobile Zero mit **echter Stimme** (OpenAI Realtime API) und **echtem Internet** (Wetter, Websuche, Webseiten als Markdown). Adressbuch und E-Mails lassen sich per Stimme öffnen und auf dem Display antippen.

## Starten

1. API-Schlüssel von https://platform.openai.com/api-keys holen. Das ChatGPT-Abo reicht dafür nicht, die Realtime API wird nach Nutzung abgerechnet.
2. In diesem Ordner eine Datei `.env` anlegen mit einer Zeile:
   ```
   OPENAI_API_KEY=sk-...
   ```
3. Im Terminal in diesem Ordner:
   ```
   python3 server.py
   ```
4. Im Browser (Chrome oder Safari) öffnen: http://localhost:8765 und das Mikrofon erlauben.

Es braucht nur Python 3, keine Installation von Paketen.

## Bedienung
| Geste | Wirkung |
|---|---|
| Knopf halten (oder Leertaste) | sprechen, loslassen schickt ab |
| Doppelklick | Echtzeit-Modus ein/aus, du kannst ins Wort fallen |
| 1× Klick | Agent unterbrechen, Anruf annehmen/auflegen |
| «TAST» im Display antippen | Tastatur ein/aus, als Ausweg, wenn Sprechen nicht geht |
| 3× Klick | Stumm ein/aus: Antworten nur als Text auf dem Display |
| 5× Klick | ein/aus |
| 1× Klick bei einer Nachfrage | bestätigt das Senden oder Löschen (wie der Tipp auf «Senden») |
| Antippen | Telefonnummer ruft an, E-Mail öffnet sich, Link wird geladen |

## Was echt ist und was nicht
- **Echt:** Spracherkennung, Stimme und Agent (OpenAI Realtime), Wetter (Open-Meteo), Websuche (OpenAI Websuche mit deinem Schlüssel, sonst DuckDuckGo), Webseiten laden, Foto (Webcam des Computers), Lautstärke.
- **Aus Dateien:** Adressbuch `daten/kontakte.json`. Der Agent legt Kontakte per Stimme oder Tastatur an, ändert und löscht sie.
- **E-Mail, echt:** Empfang über IMAP, Versand über SMTP, sobald ein Konto eingerichtet ist (siehe unten). Entwürfe liegen lokal in `daten/entwuerfe.json`. Vor jedem echten Senden und Löschen fragt das Display nach, zusätzlich zur Rückfrage des Agenten.
- **Signal, echt:** über signal-cli als verknüpftes Gerät. Verknüpfen per QR-Code auf http://localhost:8765/einrichten (braucht `brew install signal-cli qrencode`). Chats lesen, Nachrichten und Fotos senden; vor jedem Senden fragt das Display. Nachrichten von vor der Verknüpfung gibt Signal nicht weiter.
- **Slack, echt:** Kanäle und Direktnachrichten lesen, durchsuchen und in deinem Namen schreiben, auch mit Foto. Einrichten auf http://localhost:8765/einrichten: App-Vorlage in Slack einfügen, App installieren, das Token (`xoxp-…`) eintragen. Vor jedem Senden fragt das Gerät.
- **Fotos:** «Mach ein Foto» nimmt mit der Webcam auf und speichert in `daten/fotos/`. Verschicken als Anhang per E-Mail oder über Signal.
- **Simuliert:** Anrufe und SMS (kein SIM-Modul im Emulator).

Der Agent kennt den Stand der Dienste. Ist E-Mail oder Signal nicht verbunden, sagt er das und nennt den Weg zum Verbinden, statt so zu tun als ob. Mit der Zeile `GU_DEMO=1` in `.env` laufen E-Mail und Signal mit Beispieldaten, und der Agent sagt dazu, dass es eine Demo ist.

## Verlauf

Das Gerät schreibt alles mit, wie der Verlauf eines Browsers: was du sagst oder tippst, die Antworten, was auf dem Display stand und welche Werkzeuge liefen. Die Datei `daten/verlauf.jsonl` bleibt auf diesem Computer. Der Agent durchsucht sie nach Stichwort und Datum: «Was habe ich gestern gefragt?», «Wann ging es um das Gehäuse?». «Lösch den Verlauf von heute» löscht nach Rückfrage.

Im Emulator steht der Verlauf zusätzlich als Liste neben dem Gerät, mit Suche und Tagesfilter. Ein Klick öffnet den Eintrag wieder: Anzeigen und Fotos erscheinen auf dem Display, Aktionen wie «E-Mail öffnen» oder «Signal-Chat» werden nochmals ausgeführt, eigene Fragen landen im Textfeld.

## Stimme und Persönlichkeit

Per Sprachbefehl: «Nimm eine andere Stimme», «Nimm eine männliche Stimme», «Sei frecher», «Du heisst ab jetzt Gu», «Sei wieder normal». Beides wird in `daten/einstellungen.json` gespeichert und gilt auch nach einem Neustart. Beim Stimmenwechsel verbindet das Gerät kurz neu, dabei geht der bisherige Gesprächsverlauf verloren. Die Regeln zu Kürze und Rückfragen bleiben unter jeder Persönlichkeit bestehen.

## Claude Code vom GuMobile aus

Sag zum Beispiel «Frag Claude Code, was in diesem Projekt als Nächstes ansteht». Der Agent gibt die Aufgabe an Claude Code auf diesem Computer weiter (`claude -p`), meldet sich, wenn es fertig ist, und zeigt das Ergebnis als kurzes Markdown. Folgeaufträge setzen dasselbe Gespräch fort.

- Standard: Claude Code arbeitet im leeren Ordner `claude-arbeitsordner` und darf nur lesen und planen.
- Anderer Ordner: Zeile `GU_CLAUDE_DIR=/pfad/zum/projekt` in `.env`.
- Dateien ändern erlauben: Zeile `GU_CLAUDE_MODE=acceptEdits` in `.env`. Dann fragt das Display vor jedem Auftrag nach. Befehle, die eine Freigabe brauchen, lehnt Claude Code in diesem Betrieb weiterhin ab.

Am echten Gerät läuft Claude Code nicht auf dem Pi Zero, sondern auf einem Computer oder Server, den das Handy übers Netz erreicht.

## E-Mail einrichten (Gmail)

1. In deinem Google-Konto die Bestätigung in zwei Schritten aktivieren, dann unter https://myaccount.google.com/apppasswords ein App-Passwort erzeugen (16 Zeichen).
2. http://localhost:8765/einrichten öffnen, Adresse und App-Passwort einfügen, «Verbinden und prüfen». Das Passwort geht nur an den lokalen Server und landet in `.env`. Dasselbe im Terminal: `python3 mail_einrichten.py`.
3. Die Seite neu laden. Ein Neustart des Servers ist nicht nötig.

Derselbe Schritt geht über den MCP-Server `gu-setup` mit dem Werkzeug `mail_account_set`; das ist der Weg am echten Gerät. Dann läuft das Passwort allerdings durch den Chat mit Claude oder ChatGPT. Bei einem Firmenkonto (Google Workspace) kann die Verwaltung App-Passwörter oder IMAP gesperrt haben. Andere Anbieter gehen mit `GU_MAIL_IMAP_HOST` und `GU_MAIL_SMTP_HOST`.

## Adressbuch per MCP anlegen
`gu_setup_mcp.py` ist ein kleiner MCP-Server. Er ist der Anfang von «gu-setup», mit dem ein Agent das Gerät einrichtet. Einbinden in Claude Desktop unter Einstellungen > Entwickler > Konfiguration bearbeiten:

```json
{
  "mcpServers": {
    "gumobile": { "command": "python3", "args": ["/PFAD/ZU/gumobile/emulator-lokal/gu_setup_mcp.py"] }
  }
}
```

Danach kannst du Claude sagen: «Leg in GuMobile den Kontakt Peter Beispiel mit der Nummer +41 79 000 00 00 an.» Der Emulator sieht den Kontakt sofort.

## Einstellungen (optional, in `.env`)
- `GU_MODEL` (Standard `gpt-realtime-2.1`)
- `GU_VOICE` (Standard `marin`)
- `GU_TRANSCRIBE_MODEL` (Standard `gpt-4o-mini-transcribe`, nur für das Protokoll)
- `GU_SEARCH_MODEL` (Standard `gpt-5.6-terra`, für die Websuche)
- `GU_PORT` (Standard `8765`)
- `GU_NOISE` (Standard `far_field`): Geräuschfilter vor der Spracherkennung. `near_field` für ein Headset, `aus` schaltet ihn ab.

## Dateien
- `server.py`: Server. Hält den Schlüssel, vermittelt die Sprachverbindung, führt Internet-Werkzeuge aus.
- `index.html`: das Gerät im Browser.
- `gu_setup_mcp.py`: MCP-Server für das Adressbuch.
- `gu_claude.py`: Brücke zu Claude Code.
- `gu_mail.py`: IMAP und SMTP. `mail_einrichten.py`: Konto einrichten.
- `gu_signal.py`: Signal über signal-cli.
- `gu_slack.py`: Slack über die Web API.
- `daten/`: deine eigenen Daten (Kontakte, Entwürfe, Verlauf, Fotos, Signal). Der Ordner wird nie ins Repo übernommen.
- `beispieldaten/`: erfundene Kontakte, Mails und Chats für die Demo (`GU_DEMO=1`).

`.env` nie veröffentlichen oder in Git einchecken.
