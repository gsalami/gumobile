#!/usr/bin/env python3
"""Richtet das E-Mail-Konto fuer den GuMobile-Emulator ein, ohne dass das Passwort
in einem Chat oder auf dem Bildschirm erscheint. Start:  python3 mail_einrichten.py
"""
import getpass, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gu_mail


def main():
    print("GuMobile: E-Mail einrichten")
    print("Bei Gmail brauchst du ein App-Passwort: https://myaccount.google.com/apppasswords")
    print("(Die Bestaetigung in zwei Schritten muss dafuer aktiv sein.)\n")
    alt = gu_mail.cfg()
    if alt:
        print("Bisher eingerichtet: %s" % alt["user"])
    user = input("E-Mail-Adresse: ").strip()
    if "@" not in user:
        print("Abgebrochen: keine gueltige Adresse.")
        return 1
    pw = getpass.getpass("App-Passwort (Eingabe bleibt unsichtbar): ").strip()
    if not pw:
        print("Abgebrochen: kein Passwort.")
        return 1
    name = input("Absendername (freiwillig, Enter = leer): ").strip()
    gmail = user.lower().endswith(("@gmail.com", "@googlemail.com"))
    imap = smtp = ""
    if not gmail:
        print("\nKeine Gmail-Adresse. Enter uebernimmt die Gmail-Server (richtig fuer Google Workspace).")
        imap = input("IMAP-Server [imap.gmail.com]: ").strip()
        smtp = input("SMTP-Server [smtp.gmail.com]: ").strip()
    gu_mail.write_env({"GU_MAIL_USER": user, "GU_MAIL_PASSWORD": pw, "GU_MAIL_NAME": name or None,
                       "GU_MAIL_IMAP_HOST": imap or None, "GU_MAIL_SMTP_HOST": smtp or None})
    print("\nGespeichert in .env. Pruefe die Anmeldung ...")
    t = gu_mail.test()
    if t.get("verbunden"):
        print("Verbunden mit %s, %s Mails im Posteingang." % (t["konto"], t.get("mails_im_posteingang")))
        print("Lade jetzt http://localhost:8765 neu. Ein Neustart des Servers ist nicht noetig.")
        return 0
    print("Anmeldung fehlgeschlagen: %s" % t.get("grund"))
    print("Die Angaben bleiben gespeichert. Starte das Skript einfach nochmals, um sie zu korrigieren.")
    return 1


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (KeyboardInterrupt, EOFError):
        print("\nAbgebrochen.")
        sys.exit(1)
