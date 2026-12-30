#!/usr/bin/env python3
"""
Vulnerable blog server - Security Homework 8, Assignment 1 (XSS).
Lecture deck sec_N4, slides 88-89 and 94.

This is "the first server" from the assignment: a tiny blog that shows a cat
post and lets visitors leave comments. In its default (vulnerable) mode it
renders every comment WITHOUT escaping, so a comment can inject and run
JavaScript in the browser of anyone who later views the page - a classic
*stored* (persistent) XSS (slide 61).

Because the session cookie is a normal (non-HttpOnly) cookie in vulnerable
mode, injected JavaScript can read it via document.cookie and exfiltrate it to
the attacker's "eval" server (eval_server.py).

Per the lecturer's recommendation (slide 94): plain Python, no database -
comments are stored in a JSON file next to this script.

Run:   python3 blog_server.py            # http://localhost:8080  (vulnerable)
       SECURE=1 python3 blog_server.py   # defenses ON (sanitize + CSP + HttpOnly)

The SECURE toggle lets you record "before" and "after" in the same demo.
"""

import html
import json
import os
import re
import secrets
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

HOST = "localhost"
PORT = int(os.environ.get("PORT", "8080"))

# Defenses OFF by default so the attack can be demonstrated. Set SECURE=1 to
# turn on sanitizing + Content-Security-Policy + HttpOnly cookies.
SECURE = os.environ.get("SECURE", "") not in ("", "0", "false", "False")

HERE = os.path.dirname(os.path.abspath(__file__))
COMMENTS_FILE = os.path.join(HERE, "comments.json")
LOCK = threading.Lock()

# Two innocent seed comments, matching the screenshot in the deck (slide 88).
SEED_COMMENTS = ["oh so cute!!", "I love this"]


# --- A cat drawing (inline SVG, so the blog needs no external assets) ---------
CAT_SVG = """<svg xmlns="http://www.w3.org/2000/svg" width="420" height="320" viewBox="0 0 420 320">
  <rect width="420" height="320" fill="#bfe3f2"/>
  <ellipse cx="210" cy="300" rx="150" ry="30" fill="#a7d3e6"/>
  <ellipse cx="210" cy="210" rx="120" ry="95" fill="#f2a64b"/>
  <ellipse cx="210" cy="235" rx="95" ry="70" fill="#fff"/>
  <circle cx="210" cy="150" r="78" fill="#f2a64b"/>
  <polygon points="150,95 135,35 185,80" fill="#f2a64b"/>
  <polygon points="270,95 285,35 235,80" fill="#f2a64b"/>
  <polygon points="152,92 143,55 178,84" fill="#f6c58a"/>
  <polygon points="268,92 277,55 242,84" fill="#f6c58a"/>
  <path d="M150 150 q12 -10 24 0" stroke="#5a3b1a" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M246 150 q12 -10 24 0" stroke="#5a3b1a" stroke-width="4" fill="none" stroke-linecap="round"/>
  <ellipse cx="210" cy="168" rx="8" ry="6" fill="#e78fa0"/>
  <path d="M210 174 q-10 10 -22 3 M210 174 q10 10 22 3" stroke="#5a3b1a" stroke-width="3" fill="none" stroke-linecap="round"/>
  <g stroke="#9a9a9a" stroke-width="1.5">
    <line x1="150" y1="165" x2="95" y2="158"/><line x1="150" y1="172" x2="98" y2="178"/>
    <line x1="270" y1="165" x2="325" y2="158"/><line x1="270" y1="172" x2="322" y2="178"/>
  </g>
  <text x="210" y="300" font-family="Arial" font-size="15" fill="#2b4a57" text-anchor="middle">my cat Whiskers</text>
</svg>"""


def load_comments():
    try:
        with open(COMMENTS_FILE, encoding="utf-8") as f:
            data = json.load(f)
            if isinstance(data, list):
                return data
    except (FileNotFoundError, json.JSONDecodeError):
        pass
    return list(SEED_COMMENTS)


def save_comments(items):
    with open(COMMENTS_FILE, "w", encoding="utf-8") as f:
        json.dump(items, f, ensure_ascii=False, indent=2)


def render_comment(text):
    """The heart of the vulnerability (and its fix).

    VULNERABLE: the raw comment is dropped straight into the HTML, so any tags
    in it become live markup -> stored XSS.

    SECURE: the comment is HTML-escaped, so < > & " turn into entities
    (slides 64-66) and can only ever be shown as inert text.
    """
    if SECURE:
        return html.escape(text)
    return text  # <-- no escaping: this is the bug the assignment demonstrates


class Handler(BaseHTTPRequestHandler):
    server_version = "VulnBlog/1.0"

    def log_message(self, fmt, *args):
        print("[blog] " + (fmt % args))

    # -- helpers ---------------------------------------------------------------
    def _session_cookie(self):
        """Return the visitor's session id, minting one on first visit.

        In vulnerable mode the cookie is a normal cookie, so document.cookie
        (and therefore injected JS) can read it. In secure mode it is HttpOnly,
        so script cannot read it even if XSS runs (slide 63)."""
        cookie_header = self.headers.get("Cookie", "")
        m = re.search(r"session=([A-Za-z0-9]+)", cookie_header)
        if m:
            return m.group(1), None
        sid = "sess_" + secrets.token_hex(8)
        attrs = "session=%s; Path=/; SameSite=Lax" % sid
        if SECURE:
            attrs += "; HttpOnly"
        return sid, attrs

    def _send_html(self, body, set_cookie=None, status=200):
        data = body.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        if set_cookie:
            self.send_header("Set-Cookie", set_cookie)
        if SECURE:
            # CSP blocks inline event handlers / inline scripts, so even an
            # unescaped onerror= would not fire (slides 63, 69-70).
            self.send_header("Content-Security-Policy",
                             "default-src 'self'; img-src 'self' data:; script-src 'none'")
        self.end_headers()
        self.wfile.write(data)

    # -- routes ----------------------------------------------------------------
    def do_GET(self):
        u = urlparse(self.path)
        if u.path == "/":
            self._page()
        elif u.path == "/comment":  # allow GET too, for the eval server's injection
            q = parse_qs(u.query)
            self._add_comment(q.get("text", [""])[0])
            self._redirect("/")
        else:
            self._send_html("<h1>404</h1>", status=404)

    def do_POST(self):
        length = int(self.headers.get("Content-Length", "0"))
        body = self.rfile.read(length).decode("utf-8", "replace")
        q = parse_qs(body)
        self._add_comment(q.get("text", [""])[0])
        self._redirect("/")

    def _add_comment(self, text):
        text = (text or "").strip()
        if not text:
            return
        with LOCK:
            items = load_comments()
            items.append(text)
            save_comments(items)
        print("[blog] new comment stored: %r" % text[:80])

    def _redirect(self, to):
        self.send_response(303)
        self.send_header("Location", to)
        self.end_headers()

    def _page(self):
        sid, set_cookie = self._session_cookie()
        comments = load_comments()
        rows = "\n".join(
            '<div class="comment">%s</div>' % render_comment(c) for c in comments
        )
        mode = ('<span style="color:#b00">VULNERABLE</span>'
                if not SECURE else '<span style="color:#077">DEFENDED</span>')
        body = """<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>Kitty Blog</title>
<style>
 body{{font-family:system-ui,Arial;max-width:640px;margin:24px auto;padding:0 16px;color:#222}}
 h1{{font-size:22px}}
 .post img,.post svg{{width:100%%;height:auto;border-radius:8px}}
 .comment{{border:1px solid #ccc;border-radius:6px;padding:8px 10px;margin:8px 0;background:#fafafa}}
 form{{margin-top:18px}}
 input[type=text]{{padding:6px;width:260px}}
 .bar{{font-size:12px;color:#666;border-top:1px solid #eee;margin-top:24px;padding-top:8px}}
</style></head><body>
<h1>Kitty Blog &mdash; cutest cat on the internet</h1>
<div class="post">{cat}</div>
<h3>Comments</h3>
{rows}
<form method="POST" action="/comment">
  <label>Your Comment: <input type="text" name="text" autocomplete="off"></label>
  <button type="submit">Submit</button>
</form>
<p class="bar">mode: {mode} &nbsp;|&nbsp; your session cookie: <code>{sid}</code>
 &nbsp;|&nbsp; stored comments: {n}</p>
</body></html>""".format(cat=CAT_SVG, rows=rows, mode=mode, sid=sid,
                          n=len(comments))
        self._send_html(body, set_cookie=set_cookie)


def main():
    # Start from a clean, known set of comments each launch so the demo is
    # repeatable (delete comments.json to reset by hand).
    if not os.path.exists(COMMENTS_FILE):
        save_comments(list(SEED_COMMENTS))
    srv = ThreadingHTTPServer((HOST, PORT), Handler)
    print("[*] Kitty Blog on http://%s:%d   (SECURE=%s)" % (HOST, PORT, SECURE))
    print("    Defenses are %s." % ("ON" if SECURE else "OFF (vulnerable)"))
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\n[blog] bye")


if __name__ == "__main__":
    main()
