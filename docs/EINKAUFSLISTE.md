# GuMobile Zero – Einkaufsliste

Stand: 5. Dezember 2026, 15 Uhr. Spalte „Preis“: **geprüft** heisst, ich habe den Preis heute auf der verlinkten Shop-Seite gesehen. Alles andere ist ein Richtwert. Lagerbestand und Preise ändern sich, vor dem Bestellen kurz prüfen. Bestellt ist nichts.

Konfiguration: Raspberry Pi Zero 2 W, 3,5″-Touch-Display als Markdown-Viewer, Audio-Platine, eine Kamera im Drehkopf, LTE-Modem mit SIM, Powerbank, ein Knopf.

## Paket A – Agent, Display, Ton, Kamera

| Teil | Preis | Shop und Link | Hinweis |
|---|---|---|---|
| Raspberry Pi Zero 2 W | **CHF 28.50 geprüft** | [Digitec](https://www.digitec.ch/en/s1/product/raspberry-pi-zero-2-w-single-board-computer-kits-47938039) | Ob die Stiftleiste aufgelötet ist, steht nicht auf der Seite. Die Version „WH“ kostet bei [BerryBase](https://www.berrybase.de/en/raspberry-pi-zero-2-wh) EUR 20.90, ist dort aber gerade nicht lieferbar. Sonst Stiftleiste 2×20 selbst anlöten (ca. CHF 2). |
| Touch-Display 3,5″ kapazitiv, 320×480 (Waveshare 3.5inch Capacitive Touch LCD, ST7796S + FT6336U) | **USD 18.99 geprüft** direkt bei [Waveshare](https://www.waveshare.com/3.5inch-Capacitive-Touch-LCD.htm), oder **EUR 29.50 geprüft** bei [Opencircuit NL](https://opencircuit.shop/product/3.5inch-capacitive-touch-display-module-320) | | Opencircuit erst ab 20.12. lieferbar. Bei Schweizer Händlern nicht gefunden. Modul 61 × 92 mm. |
| Audio-Platine WM8960 mit Lautsprecher (Waveshare WM8960 Audio HAT) | **EUR 20.00 geprüft**, 87 an Lager | [BerryBase](https://www.berrybase.de/en/wm8960-hi-fi-stereo-sound-hat-fuer-raspberry-pi) | Alternativ [welectron](https://welectron.com/Waveshare-15668-WM8960-Audio-HAT) EUR 18.90 geprüft. Lautsprecher 8 Ω liegt bei. |
| Raspberry Pi Camera Module 3 Weitwinkel | **CHF 36.00 geprüft**, an Lager | [Digitec](https://www.digitec.ch/en/s1/product/raspberry-pi-camera-module-3-wide-angle-120-camera-electronics-modules-24041966) | |
| Kamerakabel Standard auf Mini, 30 cm | **CHF 4.50 geprüft**, 5 an Lager | [Digitec](https://www.digitec.ch/de/s1/product/raspberry-pi-rasp-cam-fpc-30-kamera-kabel-1x-csi-1x-csi-030-m-entwicklungsboard-zubehoer-39976873) | Für den Pi 5 angeschrieben; der schmale 22-Pin-Stecker ist derselbe wie am Zero. Kürzere Alternative: [Joy-it 15 cm](https://www.digitec.ch/en/s1/product/joy-it-c-sb-camerazero15-camera-cable-1500-cm-development-board-accessories-21603692) CHF 10.50 geprüft. |
| Kleinteile: 2–3 Taster, Hall-Sensor oder Mikroschalter, microSD 32 GB, Jumperkabel, Steckbrett | ca. CHF 25 | bastelgarage.ch, Digitec | Richtwert |
| USB-Seriell-Wandler CP2102 | ca. CHF 3–5 | bastelgarage.ch | Richtwert. Einrichtungs-Anschluss für MCP. |
| **Summe Paket A** | **ca. CHF 140–150** | | plus Versand |

## Paket B – Mobilfunk

| Teil | Preis | Shop und Link | Hinweis |
|---|---|---|---|
| LTE-Modem Quectel EG25-G, Mini-PCIe | **USD 79.99 geprüft** | [Waveshare](https://www.waveshare.com/EG25-G-mPCIe.htm) | Nur das Modul, ohne Antennen. Bei [Galaxus](https://www.galaxus.ch/en/s1/product/quectel-eg25-g-mini-pcie-iotm2m-optimized-lte-cat-4-module-network-cards-22896180) gelistet, aber nicht an Lager. Das Modem ist teurer als zuerst geschätzt. |
| Mini-PCIe-auf-USB-Adapter mit SIM-Schacht | ca. CHF 10–15 | z.B. [eBay](https://www.ebay.de/itm/394045040568) | Richtwert, Seite liess sich nicht prüfen |
| 2 LTE-Antennen mit U.FL/IPEX-Stecker | ca. CHF 10 | bastelgarage.ch, Waveshare | Richtwert |
| Micro-USB-OTG-Adapter | ca. CHF 3 | Digitec | Richtwert |
| Prepaid-SIM Swisscom und Sunrise | je ca. CHF 10–20 | Shop, Kiosk | Für den VoLTE-Test |
| **Summe Paket B** | **ca. CHF 115–140** | | plus Versand |

**Alternative zum Modem:** Das Aufsteckmodul für den Zero kostet bei [Digitec CHF 111.00 geprüft](https://www.digitec.ch/en/s1/product/waveshare-4g-hat-for-raspberry-pi-0-development-board-accessories-44167997) bzw. als SIM7600G-H 4G HAT (B) [USD 75.99 geprüft bei Waveshare](https://waveshare.com/sim7600g-h-4g-hat-b.htm). Antennen, SIM-Schacht und Ton sind dabei, es steckt ohne Kabel auf den Zero. Preislich ist es damit gleichauf mit dem EG25-G. Der Nachteil bleibt das [bekannte Problem mit dem Gesprächston unter Linux](https://gitlab.freedesktop.org/mobile-broadband/ModemManager/-/issues/797). Ich bleibe bei der Empfehlung EG25-G.

## Strom

| Teil | Preis | Hinweis |
|---|---|---|
| Chimpy-Powerbank | Miete | Laut einem [Ricardo-Inserat](https://www.ricardo.ch/de/a/powerbank-chimpy-5000-mah-ab-005-1202127126/) hat das bisherige Modell 5'000 mAh; Chimpy hat laut 20 Minuten ein neueres Modell mit einem Drittel mehr Leistung. Masse und Mietpreis konnte ich online nicht abrufen. Einmal ausleihen und vermessen. |
| Kurzes gewinkeltes USB-Kabel auf Micro-USB | ca. CHF 5 | Richtwert |

## Gehäuse
PETG-Filament, M2-Schrauben und Einschmelzgewinde: ca. CHF 10–15 (Richtwert).

## Gesamt
**Ca. CHF 270–310** plus Versand. Die Bestellung verteilt sich auf Digitec (Schweiz), BerryBase (Deutschland) und Waveshare (China), deshalb kommen etwa CHF 20–40 für Versand und allenfalls Einfuhrabgaben dazu. Wechselkurse habe ich grob mit 1 USD ≈ 1 EUR ≈ 1 CHF gerechnet, die Summe ist also eher vorsichtig.

Günstigster Weg, um anzufangen: nur Paket A bestellen (ca. CHF 145). Damit laufen Agent, Sprache, Display und Kamera über WLAN. Das Modem kommt dazu, sobald der Rest funktioniert.
