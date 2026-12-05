# GuMobile Zero – Bauanleitung Hardware

Stand: 5. Dezember 2026.

> **Ehrlich vorweg:** Diese Anleitung ist ein Bauplan, kein Baubericht. Die Pinbelegung ist anhand der Datenblätter geprüft, das Gerät ist aber noch nicht gebaut. Schritte mit **[am Gerät prüfen]** sind erst am Tisch bestätigt, wenn sie jemand gemacht hat. Wer baut, hilft dem Projekt am meisten mit einer Rückmeldung.

## 1. Überblick

```
        ┌────────────── Kamera im Drehkopf (180°) ──────────────┐
        │  CSI-Flachbandkabel, Sensor meldet die Blickrichtung  │
        └───────────────────────────┬───────────────────────────┘
                                    │
  Touch-Display 3,5" ── SPI + I2C ──┤
  Audio-Platine WM8960 ─ I2S + I2C ─┤   Raspberry Pi Zero 2 W
  Der eine Knopf ────── GPIO 23 ────┤
  Einrichtung (CP2102) ─ UART ──────┤
                                    ├── USB (OTG) ── LTE-Modem EG25-G + SIM + 2 Antennen
                                    └── 5 V ──────── Powerbank im Einschubfach
```

## 2. Teile

Preise und Links stehen in der [Einkaufsliste](EINKAUFSLISTE.md). Kurzfassung:

| Teil | Wofür |
|---|---|
| Raspberry Pi Zero 2 W, am besten „WH“ mit aufgelöteter Stiftleiste | Rechner |
| microSD-Karte 32 GB | System |
| Waveshare 3.5inch Capacitive Touch LCD, 320 × 480 (ST7796S, Touch FT6336U) | Display |
| Waveshare WM8960 Audio HAT mit Lautsprecher | Mikrofone, Verstärker, Lautsprecher |
| Raspberry Pi Camera Module 3 Weitwinkel, Kabel Standard auf Mini (22-polig), ca. 30 cm | Kamera |
| Hall-Sensor oder Mikroschalter | meldet, ob die Kamera nach vorn oder hinten zeigt |
| Taster, 12 mm oder grösser | der eine Knopf |
| USB-Seriell-Wandler CP2102 (3,3 V) | Einrichtungs-Anschluss |
| Quectel EG25-G (Mini-PCIe), Adapter Mini-PCIe auf USB mit SIM-Schacht, 2 LTE-Antennen, Micro-USB-OTG-Adapter | Mobilfunk |
| Schlanke Powerbank mit 5'000 mAh oder mehr, kurzes gewinkeltes Micro-USB-Kabel | Strom |
| Jumperkabel, M2-Schrauben, Einschmelzgewinde, PETG-Filament | Kleinteile und Gehäuse |

Werkzeug: Lötkolben, Seitenschneider, kleiner Kreuzschraubenzieher, Multimeter, 3D-Drucker oder Zugang zu einem Makerspace.

## 3. Verdrahtung

Die Audio-Platine steckt direkt auf der Stiftleiste und belegt damit ihre Pins fest. Das Display wird mit einzelnen Kabeln angeschlossen, seine Pins sind so gewählt, dass nichts kollidiert.

| Funktion | GPIO (BCM) | Pin auf der Stiftleiste |
|---|---|---|
| I2C SDA, gemeinsam für Audio-Chip und Touch | 2 | 3 |
| I2C SCL, gemeinsam für Audio-Chip und Touch | 3 | 5 |
| Audio I2S: Takt, Wortwahl, Daten ein, Daten aus | 18, 19, 20, 21 | 12, 35, 38, 40 |
| Taster auf der Audio-Platine (bleibt frei) | 17 | 11 |
| Display SPI MOSI | 10 | 19 |
| Display SPI MISO | 9 | 21 |
| Display SPI SCLK | 11 | 23 |
| Display SPI CS | 8 | 24 |
| Display DC | 25 | 22 |
| Display Reset | 27 | 13 |
| Display Beleuchtung | 13 | 33 |
| Touch Interrupt | 4 | 7 |
| Touch Reset | 22 | 15 |
| Der eine Knopf (gegen Masse, interner Pull-up) | 23 | 16 |
| Kamera-Richtungssensor | 24 | 18 |
| Einrichtung UART TX (zum RX des CP2102) | 14 | 8 |
| Einrichtung UART RX (zum TX des CP2102) | 15 | 10 |
| 3,3 V für Display und Sensor | | 1 oder 17 |
| 5 V | | 2 oder 4 |
| Masse | | 6, 9, 14, 20, 25, 30, 34, 39 |

Drei Dinge, die gern schiefgehen:

- **Beleuchtung nicht an GPIO 18.** Viele Beispiele für dieses Display nutzen GPIO 18. Der ist hier vom Ton belegt, darum GPIO 13. **[am Gerät prüfen]**
- **CP2102 nur mit 3,3-V-Pegel**, und seine 5-V-Leitung nicht mit dem Pi verbinden, wenn der Pi schon über die Powerbank läuft. Nur TX, RX und Masse.
- **Die Audio-Platine verdeckt die Stiftleiste.** Entweder eine Stiftleiste mit langen Beinen (Stacking Header) verwenden und die Displaykabel oben abgreifen, oder die Kabel vor dem Aufstecken von unten anlöten. **[am Gerät prüfen]**

Das Modem hängt am einzigen USB-Datenanschluss des Zero (der innere der beiden Micro-USB-Stecker) über den OTG-Adapter. Der äussere Stecker ist nur für Strom.

## 4. Zusammenbau in Etappen

Baue in dieser Reihenfolge und teste nach jeder Etappe. So weisst du immer, welches Teil ein Problem macht.

**Etappe 1: Pi allein.** Raspberry Pi OS Lite (64 Bit) mit dem Raspberry Pi Imager auf die Karte schreiben, dabei WLAN und SSH einstellen. Starten, per SSH anmelden.

**Etappe 2: Ton.** Audio-Platine aufstecken, Treiber für den WM8960 nach dem Waveshare-Wiki einrichten, Lautsprecher anschliessen. Test: eine Aufnahme machen und abspielen (`arecord`, `aplay`).

**Etappe 3: Display und Touch.** Nach der Tabelle verdrahten. SPI und I2C einschalten. Test: `i2cdetect -y 1` zeigt den Audio-Chip und den Touch-Controller, ein Testbild erscheint, Tippen liefert Koordinaten. **[am Gerät prüfen]**

**Etappe 4: Knopf und Kamera.** Taster zwischen GPIO 23 und Masse. Kamera mit dem Flachbandkabel anschliessen (Kontakte zeigen zur Platine). Test: `rpicam-still -o test.jpg`. Sensor so montieren, dass er in einer der beiden Endlagen des Drehkopfs schaltet.

**Etappe 5: Einrichtungs-Anschluss.** CP2102 an GPIO 14, 15 und Masse, serielle Konsole einschalten. Test: vom Computer aus über USB anmelden.

**Etappe 6: Mobilfunk.** Modem in den Adapter, Antennen anstecken, SIM einlegen, über OTG an den Pi. Test: Das Modem meldet sich im Netz an, eine SMS kommt an, ein Anruf klingelt. **[am Gerät prüfen]** In der Schweiz sind 2G und 3G abgeschaltet, Anrufe gehen nur über VoLTE. Ob das mit Swisscom und Sunrise klappt, ist offen. Rückfall ist Telefonie über das Internet (SIP).

**Etappe 7: Strom.** Auf die Powerbank umstecken. Test: Das Gerät läuft auch dann stabil, wenn das Modem sendet (Spitzen bis etwa 2 A), und die Powerbank schaltet im Ruhezustand nicht ab. **[am Gerät prüfen]**

**Etappe 8: Agent.** Den Agenten installieren und als Dienst starten. Bis er auf dem Pi läuft, lässt sich alles im [Emulator](../emulator-lokal/) ausprobieren.

## 5. Gehäuse

Das Gehäuse darf gebastelt aussehen. Vorgaben für den Entwurf:

- **Aufbau als Stapel:** Display vorn, dahinter Pi mit Audio-Platine, dahinter das Fach für die Powerbank. Das Modem liegt seitlich neben dem Pi.
- **Drehkopf oben** für die Kamera, 180° drehbar, mit Anschlag an beiden Enden. Das Flachbandkabel braucht eine Schlaufe, damit es beim Drehen nicht knickt.
- **Der Knopf seitlich**, gross genug für den Daumen.
- **Einschubfach für die Powerbank**, offen, damit man sie unterwegs tauschen kann. Mass erst festlegen, wenn die Powerbank vermessen ist.
- **Öffnungen:** Lautsprecher, zwei Mikrofone der Audio-Platine, SIM-Schacht, Einrichtungs-Anschluss, microSD.
- **Antennen** möglichst weit auseinander und nicht hinter Metall.
- **Druck:** PETG, 0,2 mm Schichthöhe, 3 Wände, M2-Einschmelzgewinde für die Schrauben.

Die Dateien (FreeCAD, STEP, STL) kommen in den Ordner `case/`, sobald die Teile vermessen sind.

## 6. Offen und noch zu testen

| Punkt | Warum offen |
|---|---|
| Anrufe über VoLTE mit Swisscom und Sunrise | lässt sich nur mit echter SIM klären |
| Pinbelegung Display neben der Audio-Platine | auf dem Papier geprüft, nicht am Tisch |
| Powerbank: Masse, Stromspitzen, Abschalten bei wenig Last | hängt vom Modell ab |
| Laufzeit | noch nie gemessen |
| signal-cli auf 512 MB RAM | braucht Java, könnte zu schwer sein |
| Echtzeit-Sprache mit Abo statt API-Schlüssel | kein Beleg gefunden |

## Lizenz

Diese Anleitung und alle Hardware-Dateien stehen unter CERN-OHL-S v2.
