#!/usr/bin/env python3
"""gu-setup: MCP-Server (stdio) zum Einrichten von GuMobile.

Im Emulator verwaltet er das Adressbuch in daten/kontakte.json. Auf dem echten Geraet
kommen spaeter WLAN, SIM-PIN, Modell-Anbieter und E-Mail-Konto dazu.

Einbinden in Claude Desktop (Einstellungen > Entwickler > Konfiguration bearbeiten):
  "mcpServers": { "gumobile": { "command": "python3", "args": ["/PFAD/ZU/emulator-lokal/gu_setup_mcp.py"] } }

Nur Python-Standardbibliothek.
"""
import json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gu_mail

HERE = os.path.dirname(os.path.abspath(__file__))
FILE = os.path.join(HERE, "daten", "kontakte.json")


def load():
    try:
        with open(FILE, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return []


def save(c):
    os.makedirs(os.path.dirname(FILE), exist_ok=True)
    tmp = FILE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(c, f, ensure_ascii=False, indent=2)
    os.replace(tmp, FILE)


def obj(props, required=()):
    return {"type": "object", "properties": props, "required": list(required)}


S = {"type": "string"}
TOOLS = [
    {"name": "contacts_list", "description": "Listet alle Kontakte im Adressbuch von GuMobile, optional gefiltert.",
     "inputSchema": obj({"query": S})},
    {"name": "contacts_add", "description": "Legt einen Kontakt an oder aktualisiert ihn (gleicher Name ersetzt).",
     "inputSchema": obj({"name": S, "telefon": S, "email": S}, ["name"])},
    {"name": "contacts_add_many", "description": "Legt mehrere Kontakte auf einmal an. Jeder Eintrag hat name, telefon, email.",
     "inputSchema": obj({"kontakte": {"type": "array", "items": obj({"name": S, "telefon": S, "email": S}, ["name"])}}, ["kontakte"])},
    {"name": "contacts_remove", "description": "Loescht einen Kontakt anhand des genauen Namens.",
     "inputSchema": obj({"name": S}, ["name"])},
    {"name": "services_status", "description": "Zeigt, welche Dienste auf GuMobile verbunden sind (E-Mail, Signal-Demo). Gibt nie ein Passwort aus.",
     "inputSchema": obj({})},
    {"name": "mail_account_set", "description": "Richtet das E-Mail-Konto von GuMobile ein (IMAP und SMTP) und prueft die Anmeldung. Bei Gmail ist app_password ein App-Passwort von myaccount.google.com/apppasswords, nicht das normale Passwort. Das Passwort wird nur in .env gespeichert und nie zurueckgegeben. Ohne imap_host und smtp_host gilt Gmail.",
     "inputSchema": obj({"email": S, "app_password": S, "name": S, "imap_host": S, "smtp_host": S}, ["email", "app_password"])},
    {"name": "mail_account_status", "description": "Prueft, ob ein E-Mail-Konto eingerichtet ist und die Anmeldung klappt. Liest keine Inhalte, gibt kein Passwort aus.",
     "inputSchema": obj({})},
    {"name": "mail_account_remove", "description": "Entfernt das E-Mail-Konto samt Passwort von GuMobile.",
     "inputSchema": obj({})},
    {"name": "demo_set", "description": "Schaltet Beispieldaten fuer E-Mail und Signal ein oder aus, solange kein echtes Konto verbunden ist.",
     "inputSchema": obj({"on": {"type": "boolean"}}, ["on"])},
]


def upsert(c, e):
    name = str(e.get("name", "")).strip()
    if not name:
        return False
    entry = {"name": name, "telefon": str(e.get("telefon") or "").strip(), "email": str(e.get("email") or "").strip()}
    for i, x in enumerate(c):
        if x.get("name", "").lower() == name.lower():
            c[i] = entry
            return True
    c.append(entry)
    return True


def mail_status():
    c = gu_mail.cfg()
    if not c:
        return {"eingerichtet": False}
    t = gu_mail.test(c)
    return dict(t, eingerichtet=True, imap=c["imap_host"], smtp=c["smtp_host"])


def call(name, a):
    if name == "mail_account_status":
        return mail_status()
    if name == "services_status":
        env = gu_mail.read_env()
        return {"email": mail_status(), "demo": env.get("GU_DEMO") == "1", "signal": "nicht verbunden (im Emulator noch nicht eingebaut)"}
    if name == "mail_account_set":
        user, pw = str(a.get("email") or "").strip(), str(a.get("app_password") or "").strip()
        if "@" not in user or not pw:
            raise ValueError("email und app_password sind noetig")
        if any(ch in user + pw + str(a.get("name") or "") for ch in "\r\n"):
            raise ValueError("Zeilenumbrueche sind nicht erlaubt")
        gu_mail.write_env({"GU_MAIL_USER": user, "GU_MAIL_PASSWORD": pw,
                           "GU_MAIL_NAME": str(a.get("name") or "").strip() or None,
                           "GU_MAIL_IMAP_HOST": str(a.get("imap_host") or "").strip() or None,
                           "GU_MAIL_SMTP_HOST": str(a.get("smtp_host") or "").strip() or None})
        return dict(mail_status(), gespeichert=True)
    if name == "mail_account_remove":
        gu_mail.write_env({k: None for k in gu_mail.KEYS})
        return {"entfernt": True}
    if name == "demo_set":
        gu_mail.write_env({"GU_DEMO": "1" if a.get("on") else None})
        return {"demo": bool(a.get("on"))}
    c = load()
    if name == "contacts_list":
        q = str(a.get("query") or "").lower()
        return [x for x in c if not q or q in json.dumps(x, ensure_ascii=False).lower()]
    if name == "contacts_add":
        if not upsert(c, a):
            raise ValueError("Name fehlt")
        save(c)
        return {"gespeichert": a.get("name"), "anzahl_kontakte": len(c)}
    if name == "contacts_add_many":
        n = sum(1 for e in (a.get("kontakte") or []) if upsert(c, e))
        save(c)
        return {"gespeichert": n, "anzahl_kontakte": len(c)}
    if name == "contacts_remove":
        rest = [x for x in c if x.get("name", "").lower() != str(a.get("name", "")).lower()]
        save(rest)
        return {"geloescht": len(c) - len(rest), "anzahl_kontakte": len(rest)}
    raise ValueError("Unbekanntes Werkzeug: " + name)


def reply(i, result=None, error=None):
    msg = {"jsonrpc": "2.0", "id": i}
    if error:
        msg["error"] = error
    else:
        msg["result"] = result
    sys.stdout.write(json.dumps(msg, ensure_ascii=False) + "\n")
    sys.stdout.flush()


def main():
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            m = json.loads(line)
        except Exception:
            continue
        i, method, p = m.get("id"), m.get("method"), m.get("params") or {}
        if method == "initialize":
            reply(i, {"protocolVersion": p.get("protocolVersion", "2024-11-05"), "capabilities": {"tools": {}},
                      "serverInfo": {"name": "gu-setup", "version": "0.3"}})
        elif method == "tools/list":
            reply(i, {"tools": TOOLS})
        elif method == "tools/call":
            try:
                out = call(p.get("name"), p.get("arguments") or {})
                reply(i, {"content": [{"type": "text", "text": json.dumps(out, ensure_ascii=False)}]})
            except Exception as e:
                reply(i, {"content": [{"type": "text", "text": "Fehler: %s" % e}], "isError": True})
        elif method == "ping":
            reply(i, {})
        elif i is not None:
            reply(i, error={"code": -32601, "message": "Methode nicht gefunden"})


if __name__ == "__main__":
    main()
