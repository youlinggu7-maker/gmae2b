"""本機測試用的假收件伺服器：模擬 Apps Script doPost 的行為（驗證、去重、寫入），不需要 Google 帳號。

執行：python mock_server.py [port] [資料資料夾]
遊戲網址加上 ?endpoint=http://localhost:8766/exec 就會把紀錄送到這裡；
GET http://localhost:8766/dump 可以看收到的資料。
"""
import json, sys, os, re
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8766
DATA = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), "mock_data")
os.makedirs(DATA, exist_ok=True)
SEEN, STORE = set(), {"events": [], "summary": [], "live": {}, "tests": [], "survey": [], "progress": {}}


def clean(v, n):
    s = "" if v is None else str(v)
    s = re.sub(r"[\x00-\x1f]", " ", s)[:n]
    return "'" + s if re.match(r"^[=+\-@]", s) else s


class H(BaseHTTPRequestHandler):
    def _send(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self._send(204, {})

    def do_GET(self):
        if self.path.startswith("/dump"):
            return self._send(200, {"events": len(STORE["events"]), "summary": STORE["summary"],
                                    "live": list(STORE["live"].values()), "last_events": STORE["events"][-5:],
                                    "tests": STORE["tests"], "survey": STORE["survey"], "progress": STORE["progress"]})
        self._send(404, {"ok": False})

    def do_POST(self):
        n = int(self.headers.get("Content-Length", 0))
        try:
            b = json.loads(self.rfile.read(n).decode("utf-8"))
        except Exception:
            return self._send(200, {"ok": False, "error": "bad payload"})
        if b.get("v") != 1 or not b.get("batch") or not b.get("session"):
            return self._send(200, {"ok": False, "error": "bad payload"})
        if b.get("kind") == "progress_get":
            s = b["session"]
            return self._send(200, {"ok": True, "progress": STORE["progress"].get(f"{clean(s.get('classCode'), 20)}|{clean(s.get('seat'), 12)}", {}).get("data", "")})
        if b["batch"] in SEEN:
            return self._send(200, {"ok": True, "dup": True})
        s, now = b["session"], datetime.now().isoformat(timespec="seconds")
        sid, cls, seat, lv = clean(s.get("sessionId"), 60), clean(s.get("classCode"), 20), clean(s.get("seat"), 12), s.get("level")
        if b.get("kind") == "events":
            evs = b.get("events", [])[:300]
            for e in evs:
                STORE["events"].append([now, sid, cls, seat, lv, e.get("t"), clean(e.get("ts"), 40), clean(e.get("phase"), 30),
                                        clean(e.get("event"), 40), clean(e.get("detail"), 500)])
            if evs:
                STORE["live"][sid] = dict(session_id=sid, **{"class": cls}, seat=seat, level=lv, phase=evs[-1].get("phase"),
                                          last_event=evs[-1].get("event"), last_time=now, M=s.get("M", ""), done="Y" if s.get("done") else "")
        elif b.get("kind") == "summary":
            row = dict(received_at=now, session_id=sid, **{"class": cls}, seat=seat, level=lv, **b.get("summary", {}))
            STORE["summary"].append(row)
            STORE["live"][sid] = dict(session_id=sid, **{"class": cls}, seat=seat, level=lv, phase="finished", last_event="summary",
                                      last_time=now, M=row.get("final_M"), done="Y" if row.get("commission") else "")
        elif b.get("kind") == "progress" and b.get("progress"):
            if not cls or not seat:
                return self._send(200, {"ok": False, "error": "bad payload"})
            STORE["progress"][f"{cls}|{seat}"] = dict(updated_at=now, data=clean(b["progress"].get("data"), 20000))
        elif b.get("kind") in ("test", "survey") and b.get(b["kind"]):
            k = b["kind"]
            STORE["tests" if k == "test" else "survey"].append(dict(received_at=now, session_id=sid, **{"class": cls}, seat=seat, **b[k]))
            STORE["live"][sid] = dict(session_id=sid, **{"class": cls}, seat=seat, level=lv, phase="finished", last_event=k, last_time=now, M="", done="")
        else:
            return self._send(200, {"ok": False, "error": "unknown kind"})
        SEEN.add(b["batch"])
        with open(os.path.join(DATA, "received.jsonl"), "a", encoding="utf-8") as f:
            f.write(json.dumps(b, ensure_ascii=False) + "\n")
        self._send(200, {"ok": True})

    def log_message(self, fmt, *args):
        sys.stderr.write("[mock] " + (fmt % args) + "\n")


if __name__ == "__main__":
    print(f"mock backend on http://localhost:{PORT}/exec  data={DATA}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
