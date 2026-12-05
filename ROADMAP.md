# GuMobile – Roadmap zum eigenen, unabhängigen Handy

Stand: 5. Dezember 2026

## Kurzfassung

Ein eigenes Handy ist machbar, aber nicht in einem Schritt. Der realistische Weg führt über drei Stufen, die aufeinander aufbauen. Jede Stufe liefert schon ein nutzbares Ergebnis:

1. **Eigenes, agentisches OS auf fremder Hardware** (Wochen, ein paar hundert CHF): Wir bauen „GuOS“ auf einer offenen Linux-Basis. Bedient wird es über einen Agenten per Stimme oder Text. Zuerst läuft es auf einem bestehenden Handy.
2. **Eigene Hardware als Prototyp** (Monate, ca. 500–2'000 CHF): Wir entwerfen ein eigenes Board um ein fertiges Rechenmodul (Raspberry Pi CM5) und ein LTE-Modem, mit Kamera vorn und hinten und 3D-gedrucktem Gehäuse. Darauf läuft GuOS.
3. **Echtes Produkt** (Jahre, Millionenbereich): eigenes Mainboard mit Handy-Chip, Zertifizierung, Fertigung, Vertrieb. Nur sinnvoll, wenn GuMobile ein Geschäft werden soll.

**GuMobile ist ein Open-Source-Projekt.** Software, Schaltpläne, Platinenlayout und Gehäuse werden von Anfang an öffentlich entwickelt (siehe Abschnitt „Open Source“).

Empfehlung: Stufe 1 und 2 parallel starten. Stufe 3 erst entscheiden, wenn ein funktionierender Prototyp existiert.

## Was „unabhängig“ realistisch heisst

- **Kernel und Betriebssystem komplett selbst schreiben** ist für ein kleines Team nicht machbar (Treiber für Display, Modem, Kamera, Akku etc. sind Mannjahre). Unabhängig heisst hier: wir nehmen den Linux-Kernel und eine offene Basis, aber **das System, die Oberfläche, die Apps und die Updates gehören uns**. Kein Google, kein Apple, kein App-Store-Zwang.
- **Das Mobilfunkmodem bleibt eine Blackbox.** Jedes Handy der Welt hat proprietäre Modem-Firmware (Quectel, Qualcomm etc.). Wir können es aber vom Hauptsystem trennen (separates Modul, eigener Hardware-Schalter).
- **Eigene Chips bauen** ist ausgeschlossen. Wir nutzen fertige SoCs oder Module.

## Entscheid 5.12.2026: so einfach und günstig wie möglich (GuMobile Zero)

Gustavo will den einfachsten Weg: Raspberry Pi Zero, Powerbank als Akku, gebastelter Nerd-Look ist erwünscht. Fokus ist ein **kostengünstiges, agentisches Handy**. Das wird die erste Hardware. Die CM5-Variante weiter unten bleibt als späterer Ausbau stehen.

### Was der Pi Zero 2 W kann und was nicht
- 4 Kerne, **512 MB RAM**, WLAN/Bluetooth, ca. 15–20 CHF.
- **Kein Sprachmodell lokal.** Dafür reichen RAM und Leistung nicht. Das Gerät ist ein schlanker Client, das „Gehirn“ läuft auf dem eigenen Server oder per API.
- **Leichte Agent-Harness geht sehr gut:** PicoClaw (Go, MIT-Lizenz, ca. 12 MB RAM) und ZeroClaw (Rust, Apache 2.0, unter 5 MB RAM) sind genau für solche Boards gebaut. Sie orchestrieren Werkzeuge lokal und rufen das Modell über das Netz auf. Vorschlag: eines davon als Basis für gu-agent prüfen statt alles selbst zu schreiben.
- **Stimme:** Aufweckwort oder Sprechtaste lokal; Spracherkennung besser auf dem Server (Whisper), weil sie auf dem Zero langsam ist. Sprachausgabe mit Piper geht lokal oder ebenfalls vom Server.
- **Ohne Netz** bleibt ein einfaches Notmenü (anrufen, SMS) ohne Agent.
- Betriebssystem: Raspberry Pi OS Lite oder postmarketOS, beides möglich. Für den Start ist Raspberry Pi OS Lite am einfachsten.

### Entscheid: Modell-Anbieter frei konfigurierbar (wie bei OpenClaw)
Das „Gehirn“ ist eine Einstellung, kein fester Bestandteil. Beim Einrichten wählt man den Anbieter: ChatGPT-Abo verbinden (der erwartete Normalfall), API-Schlüssel eines Anbieters, oder eigener Server (Ollama). Standard beim ersten Start ist der Anmelde-Assistent. Zu prüfen: ob PicoClaw / ZeroClaw die Anmeldung per ChatGPT-Abo schon mitbringen oder nur API-Schlüssel, und was die Nutzungsbedingungen des Abos für Drittgeräte erlauben.

### Entscheid: keine Tastatur, kein Touchscreen, Einrichtung per USB und MCP
Das Gerät wird nur per Stimme bedient. Eingerichtet wird es nicht am Gerät, sondern von einem Agenten: Man steckt GuMobile per USB an einen Computer, und Claude oder ChatGPT stellt über MCP alles ein (WLAN, Passwörter, SIM-PIN, Modell-Anbieter, Kontakte, Updates).

**So funktioniert es technisch**
- Der Pi Zero kann sich am USB-Anschluss als Netzwerkgerät ausgeben (USB-Gadget-Modus). Der Computer sieht ihn ohne Treiber als kleine Netzwerkverbindung.
- Auf GuMobile läuft ein eigener MCP-Server „gu-setup“ mit Werkzeugen wie `wlan_setzen`, `anbieter_verbinden`, `sim_pin_setzen`, `kontakte_importieren`, `status`, `update`.
- Der Agent auf dem Computer verbindet sich mit diesem MCP-Server und führt durch die Einrichtung. Geheimnisse (WLAN-Passwort, Schlüssel) werden nur auf dem Gerät gespeichert und können über MCP gesetzt, aber nicht ausgelesen werden.
- Sicherheit: Einrichtung nur, wenn am Gerät eine Taste gedrückt wird (Kopplung), damit nicht jeder Computer mit USB-Kabel Zugriff hat.

**Folgen für die Hardware**
- Der Pi Zero hat nur einen USB-Datenanschluss. Wenn der für die Einrichtung frei bleiben soll, hängt das Modem über die serielle Schnittstelle (UART) statt USB, und es gibt keine USB-Kamera. Mobile Daten sind über UART langsamer, für Sprache und Agent reicht es.
- Das Touchdisplay entfällt. Stattdessen ein kleines Anzeige-Display ohne Touch.
- Bedienelemente: ein einziger Knopf (siehe Bedienkonzept v1), Status-LED. Lautstärke per Sprachbefehl.

**Zu prüfen:** Claude Desktop und Claude Code können lokale MCP-Server direkt einbinden. Ob ChatGPT einen lokalen MCP-Server am USB-Anschluss erreicht oder nur solche im Internet, muss geklärt werden; sonst braucht es dafür ein kleines Hilfsprogramm.

### Entscheid: Bedienkonzept v1 (nur Stimme, ein Knopf)
Festgelegt von Gustavo am 5.12.2026. Es gibt keine Texteingabe, GuMobile ist ein reines Sprachgerät.

**Ein Knopf**
| Geste | Wirkung |
|---|---|
| Gedrückt halten | Mikrofon offen, sprechen. Loslassen schliesst das Mikrofon und schickt die Anfrage ab. |
| Doppelklick | Echtzeit-Gesprächsmodus ein: Mikrofon bleibt offen, freies Gespräch. Erneuter Doppelklick beendet ihn. |
| 5× klicken | Ein- und ausschalten |
| Einfacher Klick (Vorschlag, noch offen) | Anruf annehmen oder auflegen, Agent beim Sprechen unterbrechen |

**Kamera:** nur eine, in einem drehbaren Kopf, der um 180° schwenkt (nach hinten für Fotos, nach vorn für Selfie und Video). Gedruckter Drehkopf mit Anschlägen, damit das Flachbandkabel nicht verdreht wird. Ein kleiner Schalter oder Magnetsensor meldet die Richtung, damit das Bild richtig herum steht. Das spart die zweite Kamera und den Umschalter.

**Display:** klein, ohne Touch. Zeigt dauernd nur das Wichtige (Uhrzeit, Netz, Mikrofon-Zustand, Anrufer) und sonst das, was der Sprachbefehl verlangt (Foto, Karte, Nachricht, Antwort).

**Was technisch daraus folgt**
- **5× Klick zum Einschalten:** Ein ganz ausgeschalteter Pi kann keine Klicks zählen. Einfachste Lösung für v1: „Aus“ ist ein Ruhezustand (Display, Mikrofon und Modem aus, Pi wartet nur auf den Knopf). Wirklich stromlos wird das Gerät durch Herausziehen der Powerbank. Sauberere Lösung später: ein Mini-Mikrocontroller für ca. 1 CHF, der den Knopf überwacht und den Strom schaltet.
- **Echtzeit-Modus:** braucht ein Echtzeit-Sprachmodell beim gewählten Anbieter und eine stabile Datenverbindung. Zu prüfen: ob das mit einem ChatGPT-Abo geht oder nur per API mit Abrechnung nach Nutzung. Damit das Gerät sich nicht selbst hört, braucht es Echounterdrückung oder der Lautsprecher schaltet das Mikrofon kurz stumm.
- **Akkustand:** Eine Powerbank meldet ihren Ladestand nicht über USB. Lösung im Bastel-Stil: Sichtfenster im Gehäuse auf die LEDs der Powerbank.
- Mit nur einer Kamera bleibt der Aufbau einfach; der USB-Anschluss bleibt für die Einrichtung per MCP frei.

### Entscheid: Markdown-Viewer und Touch (5.12.2026, 14:35)
Gilt und ersetzt frühere Aussagen zu „kein Touch“ und „kleines Display“:
- **Board:** Raspberry Pi Zero 2 W. Pi 4 und Pi 5 (beide vorhanden) wurden erwogen, aber wegen Laufzeit (2–4 Stunden statt etwa ein Tag) und Grösse verworfen. Sie eignen sich zum Entwickeln der Software.
- **Anzeige als Markdown-Viewer:** Der Agent gibt jede Antwort als Markdown zurück, auch Webseiten (vom Agenten in Markdown umgewandelt). Kein Browser auf dem Gerät. Links werden nummeriert („öffne Link 3“), Bilder vor dem Senden verkleinert. Der Kamerasucher ist eine eigene Ansicht.
- **Touch-Display 3,5 Zoll, kapazitiv:** Touch nur zum Wischen und Antippen von Links und Bildern. Keine Tastatur, Eingaben bleiben Sprache.
- **Grenze:** Videos, verschiebbare Karten, Formulare und Web-Apps werden nicht angezeigt. Der Agent erledigt solche Aufgaben oder sie gehen auf diesem Gerät nicht.
- **Modem am USB-Anschluss** des Pi, Einrichtung per MCP über einen USB-Seriell-Wandler an den seriellen Pins.

### Offene Punkte, Stand der Abklärung (5.12.2026, 15 Uhr)

**1. Passen Display und Audio-Platine gleichzeitig an die Pins? Ja, auf dem Papier.**
Die Audio-Platine belegt laut Waveshare-Wiki I2C (GPIO 2, 3), I2S (GPIO 18, 19, 20, 21) und einen Taster (GPIO 17). Das Display wird mit einzelnen Kabeln angeschlossen, wir wählen die Pins also selbst:

| Funktion | GPIO (BCM) |
|---|---|
| Audio I2S | 18, 19, 20, 21 |
| I2C gemeinsam für Audio-Chip und Touch | 2, 3 |
| Display SPI (MOSI, MISO, SCLK, CS) | 10, 9, 11, 8 |
| Display DC, Reset, Beleuchtung | 25, 27, 13 |
| Touch Interrupt, Reset | 4, 22 |
| Der Knopf | 23 |
| Kamera-Richtungssensor | 24 |
| Einrichtungs-Anschluss (UART) | 14, 15 |

Einzige Falle: Beispielcode für das Display nutzt oft GPIO 18 für die Beleuchtung, der ist hier vom Ton belegt. Am Tisch bestätigen.

**2. Anmeldung mit ChatGPT-Abo: grundsätzlich ja, Echtzeit-Modus wahrscheinlich nicht.**
PicoClaw kann sich laut Dokumentation per OAuth bei OpenAI anmelden, auch per Gerätecode für Geräte ohne Bildschirm und Tastatur (`picoclaw auth login --provider openai --device-code`). Das passt genau zur Einrichtung per USB. OpenClaw dokumentiert die Anmeldung mit ChatGPT-Konto ausdrücklich. Für Echtzeit-Sprache habe ich keinen Beleg gefunden, dass sie über das Abo läuft; dafür ist vermutlich ein API-Schlüssel mit Abrechnung nach Nutzung nötig. Nicht geprüft: was die Nutzungsbedingungen von OpenAI zu solchen Geräten sagen.

**3. Chimpy: teilweise geklärt.**
Bisheriges Modell 5'000 mAh, neueres mit etwa einem Drittel mehr. Masse, Stromabgabe und Mietpreis liessen sich online nicht abrufen. Bleibt: einmal ausleihen, vermessen, am Pi testen.

**4. VoLTE mit Swisscom und Sunrise: nicht online klärbar.**
Die Trägerliste des PinePhone (gleiches Modem EG25-G) nennt für die Schweiz nur Salt mit funktionierenden Anrufen, ohne Angabe zu VoLTE und zu Swisscom oder Sunrise. Das zeigt nur der Test mit echter SIM. Rückfall bleibt Telefonie über Internet.

**5. Echte Preise:** siehe `docs/EINKAUFSLISTE.md`. Das Modem kostet mit USD 79.99 mehr als geschätzt, das Total liegt neu bei ca. CHF 270–310 plus Versand.

### Entscheid: Adressbuch und E-Mail (5.12.2026, 15:10)
- Das Adressbuch wird per MCP angelegt und gepflegt (Teil von gu-setup), nicht am Gerät getippt.
- Per Stimme öffnen und durchsuchen («zeig mein Adressbuch», «such Anna»). Das Display zeigt die Treffer als Markdown, jede Nummer ist ein antippbarer Link (`tel:`), Antippen ruft an.
- Dasselbe für E-Mails: Konto per MCP einrichten, Posteingang per Stimme öffnen und durchsuchen, Mail antippen zum Öffnen (`mail:ID`), Adresse antippen zum Schreiben (`mailto:`). Der Text wird diktiert, vor dem Senden fragt der Agent nach.
- Umgesetzt im lokalen Emulator `emulator-lokal/` (Kontakte und Mails als Dateien, MCP-Server `gu_setup_mcp.py` für das Adressbuch). Echtes Mail-Konto (IMAP/SMTP) folgt auf dem Gerät.

### Entscheid: Stumm-Modus, knappe Antworten, einfache Tastatur (5.12.2026, 15:25)
- **Stumm-Modus:** Die Stimme lässt sich ausschalten, der Agent antwortet dann nur als Text auf dem Display. Umschalten mit 3× Klick oder per Stimme («sei still», «sprich wieder»).
- **Stil des Agenten:** kurz, nur die verlangte Information. Antwort zuerst, keine Füllwörter, keine ungefragten Zusatzinfos, kein Angebot weiterer Hilfe.
- **Einfache Tastatur auf dem Touch-Display** als Ausweg, wenn Sprechen nicht geht oder ein Wort nicht verstanden wird. Das ersetzt den früheren Entscheid «keine Tastatur». Sprache bleibt die Hauptbedienung, die Tastatur wird über «TAST» in der Statusleiste oder per Stimme eingeblendet.
- Knopf-Gesten damit: halten = sprechen, 1× = annehmen/auflegen/unterbrechen, 2× = Echtzeit, 3× = stumm, 5× = ein/aus.

### Bauteile (Richtpreise, vor dem Kauf prüfen)
| Teil | Vorschlag | ca. CHF |
|---|---|---|
| Rechner | Raspberry Pi Zero 2 W (WH mit Stiftleiste) | 20 |
| Mobilfunk | 4G-HAT für den Zero, z.B. Waveshare SIM7600G-H (steckt direkt auf, mit Audio und GPS) | 70–80 |
| Display | 3,5″ kapazitives Touch-Display, 320×480, SPI (z.B. Waveshare 3.5inch Capacitive Touch LCD) | 25–30 |
| Kamera | eine Pi Camera Module 3 im 180°-Drehkopf, langes Flachbandkabel, Richtungssensor | 30–35 |
| Ton | I2S-Mikrofon und kleiner I2S-Verstärker mit Lautsprecher | 15 |
| Kleinteile | microSD, ein Taster, LED, Kabel, Schrauben | 20 |
| Akku | USB-Powerbank im Einschubfach (z.B. Chimpy) | Miete oder 15–25 |
| **Total** | | **ca. 270–310 plus Versand (massgebend ist docs/EINKAUFSLISTE.md)** |

### Powerbank als Akku
Gute Idee, weil das die ganze Ladeelektronik spart: Der Pi wird einfach über USB mit 5 V versorgt. Das Gehäuse bekommt ein offenes Einschubfach, in das eine Powerbank passt.

- **Chimpy:** ist ein Mietsystem (Powerbank an über 4'000 Standorten in Europa ausleihen und zurückgeben, in der Schweiz u.a. an Kiosken). Reizvoll: leerer Akku wird unterwegs getauscht statt geladen. Zu klären: Kapazität, Masse und Mietbedingungen stehen nicht auf der Website; vor dem Gehäuse-Design eine ausleihen und vermessen.
- Das Fach so konstruieren, dass auch eine beliebige schlanke 5'000-mAh-Powerbank passt, damit das Projekt nicht von einem Anbieter abhängt.
- **Zu beachten:** Beim Akkuwechsel geht das Gerät aus (ausser wir bauen später einen kleinen Pufferakku ein). Das Modem zieht kurze Stromspitzen bis 2 A, die Powerbank muss das liefern. Manche Powerbanks schalten bei kleinem Strom ab.

### Risiko, das wir zuerst testen: Telefonieren in der Schweiz
In der Schweiz sind 2G und 3G abgeschaltet. Normale Anrufe gehen nur noch über VoLTE, und das unterstützen günstige Modem-Module je nach Netzbetreiber nicht zuverlässig. Deshalb als allererster Hardware-Test: Modem plus SIM, Anruf und SMS. Ausweichwege: anderes Modem (Quectel EG25-G gilt als zuverlässiger) oder Telefonie über Internet (SIP/VoIP), was auf dem Zero problemlos läuft.

### SIM-Modul: eigene Nummer bei Swisscom, Sunrise usw.
Das 4G-Modul hat einen normalen Nano-SIM-Schacht. Die bestehende SIM-Karte (oder eine zweite Karte zum selben Abo) kommt hinein, die Nummer bleibt. SMS und mobile Daten sind unkritisch.

Kritisch sind Anrufe: Laut BAKOM ist 2G in der Schweiz abgeschaltet, Swisscom und Sunrise haben 3G bis Ende 2025 abgeschaltet (Salt noch ohne Datum). Anrufe brauchen also VoLTE, und die Netzbetreiber schalten VoLTE oft nur für Geräte frei, die sie kennen. Bei Bastel-Modems ist das Glückssache.

Plan dafür:
1. **Modem-Wahl:** Quectel EG25-G bevorzugen (VoLTE-fähig, im PinePhone erprobt, VoLTE-Profile einstellbar). SIM7600G-H ist als Aufsteckmodul bequemer, hat aber unter Linux bekannte Probleme mit VoLTE und Gesprächston.
2. **Test vor allem anderen:** Modem am Tisch mit Swisscom- und Sunrise-SIM (Prepaid genügt), Anruf rein und raus, SMS.
3. **Rückfall, falls VoLTE nicht geht:** Telefonie über Internet (SIP). Anrufe laufen dann über mobile Daten. Die Mobilnummer bleibt per Rufumleitung erreichbar, oder man nutzt eine SIP-Nummer.
4. Günstige Zweit-SIM zum selben Abo (Multi-SIM-Option der Anbieter), damit das normale Handy während der Bauphase weiterläuft.

### Reihenfolge
1. gu-agent auf dem Mac, dann auf dem Pi Zero (Harness prüfen: PicoClaw / ZeroClaw).
2. Pi Zero + Mikrofon + Lautsprecher + Display: sprechender Agent auf dem Tisch.
3. Modem dazu: Anruf, SMS, mobile Daten.
4. Kameras dazu, Agent kann fotografieren und Bilder verstehen.
5. Gehäuse mit Powerbank-Fach drucken.

## Open Source

Das passt gut zum Weg über postmarketOS und Raspberry Pi CM5, weil beide Vorbilder (postmarketOS, SPIRIT) selbst offen sind und wir darauf aufbauen dürfen.

- **Lizenzen (Vorschlag):** Software unter GPL-3.0 (eigene Apps und Shell), Hardware unter CERN-OHL-S v2 (Schaltplan, Layout, Gehäuse), Dokumentation unter CC BY-SA 4.0. Das sind Copyleft-Lizenzen: wer GuMobile weiterbaut, muss seine Änderungen auch offenlegen. Alternative wäre permissiv (MIT / CERN-OHL-P), falls Firmen es frei einbauen dürfen sollen.
- **Öffentliches Repository** ab Tag 1 (GitHub oder Codeberg), mit README, Lizenzdateien, CONTRIBUTING und offener Stückliste.
- **Upstream first:** Treiber und Geräteunterstützung geben wir an postmarketOS zurück, statt einen dauerhaften Fork zu pflegen. Das spart uns Wartung und bringt Mitstreiter.
- **Grenzen der Offenheit:** Modem-Firmware (Quectel) und Teile der Raspberry-Pi-Firmware sind nicht offen. Das dokumentieren wir transparent; vollständig „blob-frei“ ist heute kein alltagstaugliches Handy.
- **Zertifizierung als Ziel:** OSHWA-Zertifizierung für die Hardware, sobald der Prototyp steht.
- **Finanzierung, falls es wächst:** Fördertöpfe wie NLnet / NGI Zero finanzieren genau solche Projekte (postmarketOS wurde so gefördert); später Crowdfunding (z.B. Crowd Supply).

## Stufe 1 – GuOS: eigenes Betriebssystem

### Optionen für die Basis

| Basis | Was es ist | Für GuMobile |
|---|---|---|
| **postmarketOS** (Alpine Linux) | Echtes Linux für Handys, über 250 Geräte, aktuelle Version v26.06 mit GNOME 50, Plasma 6.6, Phosh | **Empfohlen.** Läuft auch auf dem Raspberry Pi, also später auf unserer Hardware. Wir bauen eine eigene Variante (eigene Pakete, Oberfläche, Branding). |
| **Mobian / Debian** | Debian für Handys | Gute Alternative, weniger Geräte |
| **GrapheneOS / LineageOS / /e/OS** (Android ohne Google) | Android-Apps laufen, sehr ausgereift | Gut für den Alltag, aber kein „eigenes OS“ und kaum auf eigener Hardware machbar. GrapheneOS kommt 2027 auf Motorola-Flaggschiffe. |

### Das Herzstück: GuOS ist agentisch

Die Hauptoberfläche ist kein App-Raster, sondern ein Agent, mit dem man per Stimme oder Text spricht. Der Agent bedient das Handy: anrufen, SMS schreiben, Fotos machen, Termine, Einstellungen, Web.

**Aufbau**

| Schicht | Aufgabe | Bausteine (alle Open Source) |
|---|---|---|
| Agent-Shell | Startbildschirm: Chat, Mikrofon-Taste, Karten mit Ergebnissen | Eigene App (z.B. GTK/Qt oder Web-UI im Vollbild) auf Phosh/Wayland |
| Sprache rein | Aufweckwort und Sprache-zu-Text, läuft auf dem Gerät | openWakeWord, whisper.cpp |
| Sprache raus | Text-zu-Sprache, läuft auf dem Gerät | Piper |
| Agent-Kern | Versteht die Absicht, plant, ruft Werkzeuge auf | Eigener Dienst „gu-agent“ |
| Sprachmodell | Das „Gehirn“ | Austauschbar, siehe unten |
| Werkzeuge | Was der Agent tun darf | Telefon/SMS (ModemManager), Kontakte, Kalender, Kamera (libcamera), Einstellungen, Dateien, Browser; als MCP-Server, damit die Community eigene Werkzeuge beisteuern kann |
| Sicherheit | Rückfrage vor heiklen Aktionen (Anruf, SMS senden, Zahlung, Löschen), Protokoll aller Aktionen | Teil von gu-agent |

**Wo läuft das Sprachmodell?** Das ist die wichtigste Entscheidung für die Unabhängigkeit:

- **Auf dem Gerät:** voll unabhängig und offline, aber ein Raspberry Pi CM5 schafft nur kleine Modelle (wenige Milliarden Parameter), langsam und nur für einfache Befehle zuverlässig.
- **Eigener Server zu Hause** (Mac oder PC mit Ollama / llama.cpp, verbunden über WireGuard): unabhängig und deutlich klüger, braucht aber Netz.
- **Cloud-Anbieter per API:** am klügsten, aber eine neue Abhängigkeit.

Empfehlung: **alle drei als wählbare Einstellung**, Standard ist der eigene Server, mit kleinem lokalem Modell als Offline-Rückfall für Grundbefehle. Spracherkennung und Sprachausgabe laufen immer lokal, die Stimme verlässt das Gerät nie.

**Vorteil für den Start:** gu-agent ist reine Software. Wir können ihn sofort auf dem Mac entwickeln und testen, lange bevor die Hardware steht.

### Was wir konkret bauen
- **gu-agent** und die Agent-Shell (Stimme und Text) als erste eigene Software
- Eigenes postmarketOS-Image „GuOS“ mit `pmbootstrap`, das direkt in die Agent-Shell startet
- Werkzeuge für Telefon, SMS, Kontakte, Kamera; klassische Apps bleiben als Rückfall erreichbar
- Eigener Update-Server

### Testgerät
Ein gebrauchtes Handy mit guter postmarketOS-Unterstützung (Kategorie „main“/„community“ im postmarketOS-Wiki, z.B. OnePlus 6/6T oder Fairphone 5; vor dem Kauf im Wiki prüfen). Kosten ca. 100–300 CHF.

## Stufe 2 (späterer Ausbau) – Stärkerer Prototyp mit CM5 und eigener Platine

Vorbilder, die genau das schon gemacht haben:
- **SPIRIT** (V Electronics, 2026): Raspberry Pi CM5 auf eigenem Trägerboard, Quectel EG25-G LTE + GPS, 5,5″ 720p-Display. Open Source.
- **OURphone**: Raspberry Pi + 4G, komplette Bauanleitung.

### Bauteile (Richtwerte)
- Rechenmodul: Raspberry Pi Compute Module 5 (austauschbar, gut unterstützt)
- Modem: Quectel EG25-G (LTE, GPS; wird auch im PinePhone genutzt, gute Linux-Treiber)
- Display: 5,5–6″ MIPI-DSI mit Touch
- Akku + Lade-/Power-Management-IC, USB-C
- **Kamera vorn und hinten:** hinten z.B. Raspberry Pi Camera Module 3 (12 MP, Autofokus), vorn ein kleines 5–8-MP-Modul. Wichtig fürs Design: das CM5 hat nur zwei MIPI-Anschlüsse, die sich Display und Kameras teilen. Display plus zwei Kameras sind drei Geräte, also braucht es entweder einen CSI-Umschalter für die beiden Kameras (es ist ohnehin immer nur eine aktiv) oder die Frontkamera über USB. Das klären wir beim Tischaufbau.
- **Gutes Mikrofon und Lautsprecher** (wichtig, weil Stimme die Hauptbedienung ist): zwei MEMS-Mikrofone für Geräuschunterdrückung, Vibration
- Gut erreichbare Sprechtaste am Gehäuse
- Hardware-Schalter für Modem, Mikrofon, Kamera (Unabhängigkeits-Feature)

### Selber fertigen: 3D-Druck und Co.

Der Prototyp soll mit Mitteln gebaut werden, die jede und jeder nachmachen kann. Das ist auch der Kern des Open-Source-Gedankens: Dateien herunterladen, drucken, zusammenbauen.

- **Gehäuse aus dem 3D-Drucker:** Konstruktion in **FreeCAD** (offen, passt zur Lizenz) oder OpenSCAD; Dateien als STEP und STL im Repo. Material PETG oder ASA statt PLA, weil PLA in der Hosentasche und im Auto weich wird. Ein normaler FDM-Drucker (z.B. Prusa, Bambu) reicht; für feine Teile wie Tasten optional Resin-Druck.
- **Verbindungen:** Messing-Einschmelzgewinde (M2) und Schrauben statt Kleber, damit das Gerät reparierbar bleibt.
- **Aufbau in Schichten:** Rahmen, Rückdeckel, Displayhalter und Akkufach als einzelne Teile, damit man Varianten drucken kann (z.B. dicker Akku, Tastatur-Rücken).
- **Platine:** Entwurf in **KiCad** (kostenlos, offen). Fertigung der Leiterplatte bei JLCPCB / PCBWay / Aisler (Prototypen ab ca. 50–300 CHF), weil mehrlagige Platinen mit feinen Leiterbahnen zu Hause nicht machbar sind. Bestücken lassen oder selbst löten mit Heissluft und Lötpaste.
- **Erste Version ohne eigene Platine:** fertige Module (CM5 mit kleinem Trägerboard, Modem auf USB-Adapter, Display) im gedruckten Gehäuse verkabeln. So gibt es schnell ein Gerät in der Hand, bevor wir das eigene Board zeichnen.
- **Was man braucht:** 3D-Drucker (oder ein FabLab / Makerspace in der Nähe, oder Druckdienst), Lötstation mit Heissluft, Multimeter, kleines Schraubenzieher-Set.

### Ehrliche Grenzen
Dicker, schwächerer Akku und weniger Leistung als ein normales Smartphone. Es ist ein Prototyp, kein Ersatz für ein iPhone. Aber: 100 % eigene, offene Hardware, auf der unser OS läuft.

## Stufe 3 – Produkt (nur falls gewünscht)

- Eigenes Mainboard mit Handy-SoC (z.B. Qualcomm, MediaTek oder RISC-V), braucht Hardware-Ingenieure und NDAs mit Chipherstellern
- Zertifizierung: CE / Funkanlagenrichtlinie (RED), in der Schweiz BAKOM-Konformität, Netzbetreiber-Tests, ggf. FCC
- Fertigung über einen ODM, Mindestmengen, Garantie, Support
- Realistisches Budget: mehrere Millionen CHF, 2–4 Jahre

Wer so etwas gemacht hat: Purism (Librem 5), Pine64 (PinePhone), Fairphone. Alle zeigen: machbar, aber teuer und langsam.

## Erste Schritte (diese und nächste Woche)

1. **Ziel klären** (siehe offene Fragen unten) und **öffentliches Repo anlegen** mit Lizenzen.
2. **Testgerät kaufen** und postmarketOS installieren.
3. **gu-agent starten:** erster Prototyp auf dem Mac (Text und Stimme, Werkzeuge zunächst simuliert).
4. **Entwicklungsumgebung aufsetzen**: `pmbootstrap` auf dem Mac (über Linux-VM oder Container), erstes eigenes Image bauen.
5. **Hardware-Starterset bestellen**: Raspberry Pi CM5 + IO-Board, Quectel EG25-G auf USB-Adapter, kleines DSI-Display, zwei Kameramodule, Mikrofon und Lautsprecher. Damit testen wir telefonieren und SMS mit GuOS auf dem Tisch, bevor wir eine eigene Platine zeichnen.
6. SPIRIT-Projekt studieren und als Ausgangspunkt für unser Trägerboard nehmen.

## Offene Fragen an Gustavo

1. Was heisst „unabhängig“ für dich: frei von Google/Apple, oder volle Kontrolle bis zur Hardware?
2. Open-Source-Projekt ist gesetzt. Soll daraus später auch ein kaufbares Gerät werden (wie PinePhone), oder bleibt es ein Community-Bauprojekt?
3. Budget und Zeit pro Woche? Hast du schon einen 3D-Drucker und eine Lötstation, oder Zugang zu einem Makerspace?
4. Brauchst du Android-Apps (WhatsApp, Banking-Apps)? Das beeinflusst die OS-Wahl stark.
5. Wo soll das Sprachmodell laufen: eigener Server zu Hause als Standard (Empfehlung), nur auf dem Gerät, oder Cloud-API?
6. Copyleft (GPL / CERN-OHL-S) oder permissiv (MIT)? Und GitHub oder Codeberg?

## Ordnerstruktur (Vorschlag)

```
GuMobile/
  ROADMAP.md      dieses Dokument
  agent/          gu-agent: Agent-Kern, Sprache, Werkzeuge, Shell
  os/             GuOS: pmbootstrap-Konfiguration, eigene Pakete
  hardware/       KiCad-Projekt, Stückliste
  case/           Gehäuse: FreeCAD-Quellen, STEP, STL, Druckeinstellungen
  docs/           Notizen, Datenblätter, Entscheide
```

Die Einkaufsliste mit Shops und Preisen liegt in `docs/EINKAUFSLISTE.md`.

## Entscheide 5. Dezember, 15:30: Einträge per Stimme, Signal

- **Der Agent legt Einträge selbst an.** Kontakte anlegen, ändern und löschen geht per Stimme oder Tastatur, nicht nur über den MCP-Einrichtungsweg. Löschen erst nach Bestätigung.
- **E-Mails gleich.** Der Agent schreibt Mails nach Diktat, speichert sie als Entwurf, ändert sie auf Zuruf und sendet erst nach dem Ja. Ordner: Posteingang, Entwürfe, Gesendet.
- **Signal als Messenger, kein WhatsApp.** GuMobile wird als verknüpftes Gerät an das bestehende Signal-Konto gehängt (Vorschlag: signal-cli, Verknüpfung per QR-Code über den MCP-Einrichtungsweg). Der Agent liest Chats vor oder zeigt sie an und sendet Nachrichten nach Bestätigung. "Nachricht an ..." meint Signal, SMS nur auf Wunsch.
- **Offen bei Signal:** signal-cli braucht Java und ist für 512 MB RAM schwer. Am Gerät zu prüfen sind Speicherbedarf und Startzeit auf dem Pi Zero 2 W, sonst die native Variante von signal-cli oder eine schlankere Bibliothek. Sprachnachrichten und Signal-Anrufe sind nicht Teil von v1.
- **Stand Emulator v0.5:** Kontakte und Mail-Entwürfe werden echt in `daten/` gespeichert.

## Entscheide 5. Dezember, 15:40: echte E-Mail, Dienste-Status

- **E-Mail über IMAP und SMTP**, bei Gmail mit App-Passwort. Eingerichtet wird über den MCP-Einrichtungsweg `gu-setup` (Werkzeug `mail_account_set`, Passwort nur schreibbar). Im Emulator gibt es dafür zusätzlich `mail_einrichten.py`, damit das Passwort in keinem Chat landet. Später prüfen: Anmeldung per OAuth statt App-Passwort.
- **Der Agent kennt den Stand der Dienste.** Beim Start und über `services_status` weiss er, was verbunden ist. Ist E-Mail, Signal oder sonst ein Dienst nicht verbunden, sagt er das und wie man ihn verbindet. Er tut nie so als ob. Beispieldaten gibt es nur noch mit `GU_DEMO=1`, und dann sagt er das dazu.
- **Doppelte Sicherung beim Senden.** Der Agent fragt nach, und das Display verlangt vor jedem echten Senden und Löschen einen Tipp. Text aus E-Mails gilt als Inhalt von aussen und nie als Anweisung.
- **Stand Emulator v0.6:** E-Mail echt, sobald ein Konto eingerichtet ist. Signal im Emulator nicht verbunden.

## Entscheid 5. Dezember, 15:45: Claude Code per Stimme

- **Claude Code wird vom GuMobile aus bedient**, läuft aber nicht auf dem Pi Zero, sondern auf einem Computer oder Server. Der Agent hat dafür das Werkzeug `claude_code`: Aufgabe per Stimme, Ergebnis als kurzes Markdown auf dem Display und vorgelesen. Lange Aufträge laufen im Hintergrund, das Gerät meldet sich.
- **Sicherer Standard:** eigener leerer Arbeitsordner, nur lesen und planen. Anderer Ordner und Schreibrecht nur über die Einrichtung (`GU_CLAUDE_DIR`, `GU_CLAUDE_MODE=acceptEdits`), mit Schreibrecht fragt das Display vor jedem Auftrag. Keine Stufe ohne Berechtigungsprüfung.
- **Offen für das echte Gerät:** Weg vom Handy zum Computer (Vorschlag: Tailscale oder SSH zum eigenen Mac oder Server), und welcher Ordner freigegeben wird.
- **Stand Emulator v0.7:** `claude_code` startet `claude -p` auf dem Mac.

## Entscheide 5. Dezember, 16:00: Ton, Stimme, Persönlichkeit

- **Kein "Ok" am Anfang.** Der Agent beginnt nie mit einem Bestätigungswort und kündigt nicht an, was er gleich tut.
- **Stimme per Sprachbefehl wechselbar** ("Nimm eine andere Stimme"), dauerhaft gespeichert. Technisch verlangt die Realtime-API dafür eine neue Verbindung, der Gesprächsverlauf geht dabei verloren.
- **Persönlichkeit per Sprachbefehl anpassbar** (Ton, Humor, Name, Dialekt), dauerhaft gespeichert. Kürze, Ehrlichkeit über Dienste und Rückfragen vor heiklen Aktionen bleiben als feste Basis darunter.
- **Stand Emulator v0.8:** `set_voice`, `set_personality`, Einstellungen in `daten/einstellungen.json`. E-Mail-Einrichtung über die Seite `/einrichten`.

## Entscheid 5. Dezember, 16:05: Verlauf als Gedächtnis

- **Das Gerät führt einen Verlauf wie ein Browser.** Jede Eingabe, jede Antwort, jede Anzeige und jeder Werkzeugaufruf wird mit Datum und Uhrzeit lokal gespeichert. Der Agent durchsucht ihn nach Stichwort, Datum und Art ("Was habe ich letzten Dienstag gefragt?") und erfindet nichts, was nicht drinsteht.
- **Bleibt auf dem Gerät**, nichts davon geht in eine Cloud. Löschen per Sprachbefehl nach Rückfrage, ganz oder für einen Zeitraum.
- **Später:** auf dem Gerät als SQLite mit Volltextsuche, damit es auch nach Monaten schnell bleibt. Zu klären ist, wie lange aufbewahrt wird und ob der Inhalt geöffneter Mails im Verlauf stehen soll.
- **Stand Emulator v0.9:** `history_search`, `history_delete`, Datei `daten/verlauf.jsonl`.

## Entscheide 5. Dezember, 16:10: Fotos, Signal echt, Repo

- **Fotos verschicken.** Fotos werden auf dem Gerät gespeichert und gehen als Anhang per E-Mail oder über Signal raus, wie jede Nachricht erst nach Bestätigung.
- **Signal echt im Emulator.** signal-cli als verknüpftes Gerät, Verknüpfung per QR-Code auf der Einrichtungsseite. Nachrichten von vor der Verknüpfung sind nicht verfügbar.
- **Öffentliches Open-Source-Repo** mit Emulator, Roadmap, Einkaufsliste und Bauanleitung (`docs/HARDWARE.md`). Persönliche Daten liegen nur in `emulator-lokal/daten/` und `.env` und sind ausgeschlossen.
- **Stand Emulator v0.11.**

## Entscheide 5. Dezember, 16:20: Bestätigung von Hand, Slack

- **Der Agent weiss, dass er auf die Bestätigung wartet.** Heikle Werkzeuge kehren sofort mit "wartet auf Bestätigung" zurück. Bestätigt wird von Hand, per Tipp aufs Display oder mit einem Klick auf den Knopf, und erst dann meldet der Agent das Ergebnis. Bewusst nicht per Stimme, damit das Sprachmodell nicht selbst bestätigen kann.
- **Slack.** Eigene Slack-App mit Nutzer-Token: Kanäle und Direktnachrichten lesen, durchsuchen, im eigenen Namen schreiben, Fotos anhängen. Einrichtung über eine App-Vorlage zum Einfügen und ein Token-Feld.
- **Repo öffentlich:** https://github.com/gsalami/gumobile
- **Stand Emulator v0.13.**

## Quellen
- Pins Audio-Platine: https://www.waveshare.com/wiki/WM8960_Audio_HAT
- PicoClaw Anmeldung: https://www.mintlify.com/sipeed/picoclaw/commands/auth ; OpenClaw: https://docs.openclaw.ai/providers/openai/authentication
- PinePhone Trägerliste: https://wiki.pine64.org/wiki/PinePhone_Carrier_Support
- 2G/3G-Abschaltung Schweiz (BAKOM): https://www.bakom.admin.ch/en/3g-and-2g-shutdown
- SIM7600G-H Gesprächston-Problem: https://gitlab.freedesktop.org/mobile-broadband/ModemManager/-/issues/797
- EG25-G Modem (PinePhone): https://pine64.org/documentation/PinePhone/Modem/
- PicoClaw / ZeroClaw auf Pi Zero 2 W: https://fast.io/resources/openclaw-raspberry-pi-zero-2w-picoclaw-zeroclaw-edge-projects/ und https://www.electronicsforu.com/electronics-projects/raspberry-pi-picoclaw-tutorial
- Chimpy: https://heychimpy.com/
- Waveshare SIM7600 Anrufe: https://www.waveshare.com/wiki/SIM7600X_Raspberry_Pi_Raspbian_Voice_Call
- Sprachbausteine: https://github.com/ggml-org/whisper.cpp, https://github.com/rhasspy/piper, https://github.com/dscripka/openWakeWord, https://ollama.com
- postmarketOS v26.06: https://www.linuxtoday.com/blog/postmarketos-26-06-alpen-avocado-released-with-gnome-50-and-kde-plasma-6-6/
- postmarketOS über 250 Geräte: https://www.hackster.io/news/the-postmarketos-project-celebrates-a-major-milestone-as-it-passes-250-supported-devices-080522940c7a
- SPIRIT (CM5-Smartphone): https://hackaday.com/2026/01/27/pi-compute-module-powers-fully-open-smartphone und https://github.com/V3lectronics/SPIRIT
- OURphone: https://www.hackster.io/news/ourphone-is-a-fully-open-source-smartphone-based-on-linux-60aca685e87d
- Lizenzen: https://ohwr.org/cern_ohl_s_v2.txt, OSHWA-Zertifizierung: https://certification.oshwa.org/, Förderung: https://nlnet.nl/
- PinePhone Pro eingestellt: https://www.theregister.com/2025/08/19/pinephone_pro_riscv/
- GrapheneOS auf Motorola ab 2027: https://www.notebookcheck.net/GrapheneOS-confirms-2027-launch-on-Motorola-phones-starting-with-flagships.1373443.0.html
- Fairphone 6 mit Linux (Fedora): https://www.notebookcheck.net/Fairphone-6-turns-into-a-Linux-phone-running-Fedora-44-with-working-cameras.1372181.0.html
