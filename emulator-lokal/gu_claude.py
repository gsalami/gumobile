#!/usr/bin/env python3
"""Claude Code vom GuMobile aus bedienen.

Claude Code laeuft nicht auf dem Handy, sondern auf einem Computer (hier: demselben Mac
wie der Emulator). Der Agent schickt eine Aufgabe, dieser Baustein startet
`claude -p` im festgelegten Ordner und liefert das Ergebnis zurueck.

Einstellungen in .env (alle freiwillig):
  GU_CLAUDE_DIR=/pfad/zum/ordner   Arbeitsordner. Standard: claude-arbeitsordner neben dieser Datei.
  GU_CLAUDE_MODE=plan              plan = nur lesen und planen (Standard). acceptEdits = darf Dateien im Ordner aendern.
  GU_CLAUDE_BIN=/pfad/zu/claude    falls `claude` nicht gefunden wird.

Andere Berechtigungsstufen werden bewusst nicht angeboten. Im Modus ohne Rueckfragen
lehnt Claude Code alles ab, was eine Freigabe braucht.
Nur Python-Standardbibliothek.
"""
import json, os, shutil, subprocess, threading, time

import gu_mail

HERE = os.path.dirname(os.path.abspath(__file__))
SANDBOX = os.path.join(HERE, "claude-arbeitsordner")
MODES = ("plan", "acceptEdits")
MAX_SECONDS = 900
STYLE = ("Du wirst per Stimme von einem kleinen Handy aus bedient. Antworte auf Deutsch, kurz und nur mit der Information, "
         "als einfaches Markdown fuer ein 320 Pixel breites Display: zuerst das Ergebnis in ein bis zwei Saetzen, dann hoechstens "
         "eine kurze Liste. Keine Tabellen, keine langen Codebloecke, hoechstens 150 Woerter. Stelle keine Rueckfragen, "
         "sondern nenne, was fehlt.")

_lock = threading.Lock()
_job = None          # laufender oder letzter Auftrag
_sessions = {}       # Ordner -> session_id, fuer Folgeauftraege


def conf():
    e = gu_mail.read_env()
    d = os.path.expanduser(e.get("GU_CLAUDE_DIR") or "") or SANDBOX
    mode = e.get("GU_CLAUDE_MODE") or "plan"
    if mode not in MODES:
        mode = "plan"
    binary = e.get("GU_CLAUDE_BIN") or shutil.which("claude") or os.path.expanduser("~/.local/bin/claude")
    return {"dir": d, "mode": mode, "bin": binary if os.path.isfile(binary) else None, "standardordner": d == SANDBOX}


def status():
    c = conf()
    if not c["bin"]:
        return {"status": "nicht verbunden", "einrichten": "Claude Code ist auf diesem Computer nicht installiert oder nicht gefunden (GU_CLAUDE_BIN in .env setzen)."}
    if not c["standardordner"] and not os.path.isdir(c["dir"]):
        return {"status": "fehler", "grund": "Der Ordner GU_CLAUDE_DIR existiert nicht."}
    return {"status": "verbunden", "ordner": c["dir"],
            "hinweis": "nur lesen und planen" if c["mode"] == "plan" else "darf Dateien in diesem Ordner aendern"}


def _run(job, cmd, cwd):
    try:
        p = subprocess.Popen(cmd, cwd=cwd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        job["proc"] = p
        try:
            out, err = p.communicate(timeout=MAX_SECONDS)
        except subprocess.TimeoutExpired:
            p.kill()
            out, err = p.communicate()
            job.update(zustand="fehler", fehler="Nach %d Minuten abgebrochen." % (MAX_SECONDS // 60))
            return
        text = out.decode("utf-8", "replace").strip()
        if job.get("zustand") == "gestoppt":
            return
        try:
            data = json.loads(text)
        except Exception:
            data = None
        if isinstance(data, dict):
            if data.get("session_id"):
                _sessions[cwd] = data["session_id"]
            res = str(data.get("result") or "").strip()
            if data.get("is_error") or p.returncode != 0:
                job.update(zustand="fehler", fehler=(res or err.decode("utf-8", "replace"))[:600] or "Claude Code meldet einen Fehler.")
            else:
                job.update(zustand="fertig", ergebnis=res[:5000] or "(keine Ausgabe)")
        elif p.returncode == 0 and text:
            job.update(zustand="fertig", ergebnis=text[:5000])
        else:
            job.update(zustand="fehler", fehler=(err.decode("utf-8", "replace").strip() or text or "Claude Code hat nichts geliefert.")[:600])
    except Exception as e:
        job.update(zustand="fehler", fehler=str(e)[:300])
    finally:
        job["ende"] = time.time()
        job.pop("proc", None)


def public(job):
    if not job:
        return {"zustand": "leer", "hinweis": "Noch kein Auftrag an Claude Code."}
    out = {k: job[k] for k in ("zustand", "aufgabe", "ordner", "modus", "ergebnis", "fehler") if k in job}
    out["dauer_sekunden"] = int((job.get("ende") or time.time()) - job["start"])
    if job["zustand"] == "laeuft":
        out["hinweis"] = "Claude Code arbeitet noch. Das Geraet meldet sich, wenn es fertig ist."
    return out


def start(task, neu=False, wait=20):
    global _job
    task = str(task or "").strip()
    if not task:
        return {"fehler": "Aufgabe fehlt."}
    st = status()
    if st["status"] != "verbunden":
        return {"fehler": "Claude Code ist nicht verbunden. Es wurde nichts gestartet.", "einrichten": st.get("einrichten") or st.get("grund")}
    c = conf()
    with _lock:
        if _job and _job["zustand"] == "laeuft":
            return dict(public(_job), fehler="Claude Code arbeitet noch am letzten Auftrag. Warte oder stoppe ihn.")
        os.makedirs(c["dir"], exist_ok=True)
        cmd = [c["bin"], "-p", task, "--output-format", "json", "--permission-mode", c["mode"], "--append-system-prompt", STYLE]
        if not neu and _sessions.get(c["dir"]):
            cmd += ["--resume", _sessions[c["dir"]]]
        job = {"zustand": "laeuft", "aufgabe": task, "ordner": c["dir"], "modus": c["mode"], "start": time.time()}
        _job = job
        t = threading.Thread(target=_run, args=(job, cmd, c["dir"]), daemon=True)
        job["thread"] = t
        t.start()
    t.join(wait)
    return public(job)


def last():
    return public(_job)


def stop():
    job = _job
    if not job or job["zustand"] != "laeuft":
        return {"gestoppt": False, "hinweis": "Es laeuft kein Auftrag."}
    job["zustand"] = "gestoppt"
    p = job.get("proc")
    if p:
        try:
            p.terminate()
        except Exception:
            pass
    return {"gestoppt": True}
