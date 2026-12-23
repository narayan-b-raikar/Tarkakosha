"""Run Tarkakosha on your own computer with direct saving.

    python tools/serve.py            # opens http://127.0.0.1:8000/
    python tools/serve.py --port 8080 --no-browser

The site is the same one GitHub Pages shows, but the editor saves straight
into the files in content/.  Publish your work afterwards with git
(commit and push), and GitHub Pages updates itself.

The server listens only on 127.0.0.1, so nobody else on the network can
reach it.  It needs no password because it only runs on your computer.
"""
import argparse
import json
import time
import mimetypes
import sys
import threading
import webbrowser
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build as B  # noqa: E402
import content as C  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
LOCK = threading.Lock()
MAX_BODY = 5 * 1024 * 1024

mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("application/json", ".json")


def make_handler(content_dir, site_dir, port):
    content_dir = Path(content_dir).resolve()
    site_dir = Path(site_dir).resolve()
    allowed_hosts = {f"127.0.0.1:{port}", f"localhost:{port}"}

    class Handler(BaseHTTPRequestHandler):
        server_version = "Tarkakosha"

        def log_message(self, fmt, *args):  # quieter console
            sys.stderr.write("  " + (fmt % args) + "\n")

        def _send(self, status, body, ctype):
            self.send_response(status)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            self.wfile.write(body)

        def _json(self, status, obj):
            body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
            self._send(status, body, "application/json; charset=utf-8")

        def _host_ok(self):
            # Blocks DNS-rebinding pages from talking to this server.
            return self.headers.get("Host", "") in allowed_hosts

        def do_GET(self):
            if not self._host_ok():
                return self._json(HTTPStatus.FORBIDDEN, {"ok": False, "message": "Forbidden host"})
            path = unquote(urlsplit(self.path).path)
            if path.startswith("/data/"):
                with LOCK:
                    data = C.load(content_dir)
                    problems = C.validate(data)
                if problems:
                    return self._json(HTTPStatus.INTERNAL_SERVER_ERROR,
                                      {"ok": False, "message": "; ".join(problems)})
                files = {**B.data_files(data, mode="local"), **B.history_files(content_dir, data)}
                rel = path.lstrip("/")
                if rel in files:
                    return self._json(HTTPStatus.OK, files[rel])
                return self._json(HTTPStatus.NOT_FOUND, {"ok": False, "message": "Not found"})

            if path.endswith("/"):
                path += "index.html"
            target = (site_dir / path.lstrip("/")).resolve()
            if site_dir not in target.parents or not target.is_file():
                return self._send(HTTPStatus.NOT_FOUND, b"Not found", "text/plain; charset=utf-8")
            ctype = mimetypes.guess_type(target.name)[0] or "application/octet-stream"
            if ctype.startswith("text/") or ctype.endswith("json"):
                ctype += "; charset=utf-8"
            self._send(HTTPStatus.OK, target.read_bytes(), ctype)

        def do_POST(self):
            # A custom header plus a JSON body forces browsers to ask first,
            # so other web pages cannot post to this server behind your back.
            if (not self._host_ok() or self.headers.get("X-Tarkakosha") != "1"
                    or not self.headers.get("Content-Type", "").startswith("application/json")):
                return self._json(HTTPStatus.FORBIDDEN, {"ok": False, "message": "Forbidden"})
            if urlsplit(self.path).path != "/api/change":
                return self._json(HTTPStatus.NOT_FOUND, {"ok": False, "message": "Not found"})
            length = int(self.headers.get("Content-Length") or 0)
            if length <= 0 or length > MAX_BODY:
                return self._json(HTTPStatus.BAD_REQUEST, {"ok": False, "message": "Bad request size"})
            try:
                change = json.loads(self.rfile.read(length).decode("utf-8"))
                if not isinstance(change, dict):
                    raise C.ContentError("change must be a JSON object")
                with LOCK:
                    if change.get("action") == "fix":
                        summary, _ = C.apply_fix(content_dir, change.get("fix") or {},
                                                 date=time.strftime("%Y-%m-%d"))
                    elif change.get("action") == "correct":
                        summary = C.apply_correction(content_dir, {**(change.get("correction") or {}),
                                                                   "date": time.strftime("%Y-%m-%d")})
                    else:
                        summary = C.apply_change(content_dir, change)
            except (C.ContentError, json.JSONDecodeError, UnicodeDecodeError) as exc:
                return self._json(HTTPStatus.BAD_REQUEST, {"ok": False, "message": str(exc)})
            print("  saved: " + summary)
            self._json(HTTPStatus.OK, {"ok": True, "message": summary})

    return Handler


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--port", type=int, default=8000)
    ap.add_argument("--content", default=str(ROOT / "content"))
    ap.add_argument("--site", default=str(ROOT / "site"))
    ap.add_argument("--no-browser", action="store_true")
    args = ap.parse_args(argv)

    handler = make_handler(args.content, args.site, args.port)
    httpd = ThreadingHTTPServer(("127.0.0.1", args.port), handler)
    url = f"http://127.0.0.1:{args.port}/"
    print(f"Tarkakosha is running at {url}")
    print("Edits are saved into the content folder. Press Ctrl+C to stop.")
    if not args.no_browser:
        threading.Timer(0.8, lambda: webbrowser.open(url)).start()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
    finally:
        httpd.server_close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
