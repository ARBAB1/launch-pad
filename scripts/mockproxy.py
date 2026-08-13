#!/usr/bin/env python3
"""Run the app the way production runs it, on your machine.

    python3 scripts/mockproxy.py 8000

Serves the site plus /api/ai and everything server.py serves — the sign-in, the
shared record, the policy — exactly as the Cloudflare Pages Function and the
Firebase Function do, with the key read from the environment and never from the
page. Use it to check the deployed behaviour before you deploy:

    OPENROUTER_API_KEY=sk-or-v1-… python3 scripts/mockproxy.py

Then blank the key in src/office/ai.local.js and reload: the assistant should
still work, because it is going through the proxy.

The AI routes carry the same three gates the hosts apply, so a local run refuses
what a deployed one refuses: a session, the `assistant` capability, and an
hourly budget per person. The budget lives in a dict here and in the store on
the hosts — it is a spend guardrail, not a boundary, and the forced model is the
real cost ceiling.
"""

import json
import os
import sys
import threading
import time
import urllib.error
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import server  # noqa: E402  the app's own static+state+auth server

UPSTREAM = 'https://openrouter.ai/api/v1'
ALLOWED = ('chat/completions', 'models')
KEY = os.environ.get('OPENROUTER_API_KEY', '')
MODEL = os.environ.get('OPENROUTER_MODEL', 'openrouter/free')

# §4. The only endpoint here that costs money, so it is the only one with a
# budget; /api/ai/models is a list and is gated on the capability alone.
BUDGET_PER_HOUR = 60

# The body caps, which are what stop one signed-in person spending the month's
# allowance in a single request. The model is forced server-side regardless.
MAX_MESSAGES = 40
MAX_CHARS = 60000
MAX_TOKENS = 1500

# rate:<uid>:<YYYYMMDDHH> — the shape the hosts keep in KV and Firestore, with
# an expiry, and in memory here. Under concurrency it will overcount and
# undercount on every host; that is understood and written down (§9.5).
_SPEND = {}
_SPEND_LOCK = threading.Lock()


def _hour_key(uid, now):
    return 'rate:%s:%s' % (uid, time.strftime('%Y%m%d%H', time.gmtime(now)))


def _spend(uid, now):
    """(allowed, retry_after). Counts one completion against this hour."""
    key = _hour_key(uid, now)
    # Seconds to the top of the hour, which is when the count resets.
    retry_after = 3600 - int(now) % 3600
    with _SPEND_LOCK:
        used = _SPEND.get(key, 0)
        if used >= BUDGET_PER_HOUR:
            return False, retry_after
        _SPEND[key] = used + 1
        # Yesterday's keys are nobody's business. The hosts get this from a TTL.
        for stale in [k for k in _SPEND if k.startswith('rate:%s:' % uid) and k != key]:
            del _SPEND[stale]
    return True, retry_after


def _too_big(body):
    """The three body caps, in the order §4 lists them."""
    messages = body.get('messages')
    if isinstance(messages, list):
        if len(messages) > MAX_MESSAGES:
            return True
        chars = 0
        for message in messages:
            content = message.get('content') if isinstance(message, dict) else None
            chars += len(content) if isinstance(content, str) else 0
        if chars > MAX_CHARS:
            return True
    tokens = body.get('max_tokens')
    return isinstance(tokens, (int, float)) and not isinstance(tokens, bool) and tokens > MAX_TOKENS


class Handler(server.Handler):
    """server.Handler plus the /api/ai routes the hosts provide."""

    def _ai_error(self, code, payload, extra=None):
        """The AI client reads error.code, not the status line, so these are
        nested where the rest of the API is flat."""
        body = {'code': payload}
        body.update(extra or {})
        self._json(code, {'error': body})

    def _proxy_banner(self):
        """Deliberately public. src/office/ai.js caches `no proxy here` for the
        whole session on any non-200, and the office then starts asking each
        person to paste their own OpenRouter key into a deployed page — so a 401
        on this banner would turn an auth rollout into a key-leak rollout. It
        carries no data; the completion endpoint is what gets the cookie."""
        session, _refusal = self._resolve_session()
        self._json(200, {
            'launchpadProxy': True,
            'configured': bool(KEY),
            'model': MODEL,
            'authRequired': True,
            'authenticated': session is not None,
            'allowed': session is not None and session['caps'].get('assistant') is True,
        })

    def do_GET(self):
        if self._route() == '/api/ai':
            self._proxy_banner()
            return
        super().do_GET()

    def do_POST(self):
        """Only /api/ai/* is ours. Everything else belongs to server.Handler —
        answering 404 here would make the production-shaped local mode the one
        place where signing in does not work."""
        if not self.path.startswith('/api/ai/'):
            super().do_POST()
            return

        path = self.path[len('/api/ai/'):].split('?')[0]
        if path not in ALLOWED:
            self._json(404, {'error': {'message': 'Not proxied: ' + path}})
            return

        # The cross-site checks first, as in functions/api/ai/[[path]].js: they
        # are a precondition on the request rather than something the session
        # decides, and the two hosts have to refuse in the same order.
        if not self._same_site():
            self._ai_error(403, 'bad-origin')
            return

        session, refusal = self._resolve_session()
        if refusal:
            # The same refusals as everywhere else, in the shape the assistant
            # client reads: it looks at error.code, not at the status line.
            self._ai_error(401 if refusal == 'no-session' else 503, refusal)
            return
        if session['caps'].get('assistant') is not True:
            # Named, because the office renders this sentence as it stands.
            self._ai_error(403, 'capability', {'message': 'Your role (%s) cannot use the AI '
                                                          'assistant.' % (session['role'] or 'none')})
            return

        body, trouble = self._read_body()
        if trouble == 'too-large':
            self._ai_error(413, 'too-large')
            return
        body = body if isinstance(body, dict) else {}

        # The size caps are about the request and are answered before the key,
        # so a keyless local run refuses everything a keyed deployment refuses.
        if path == 'chat/completions' and _too_big(body):
            self._ai_error(413, 'too-large')
            return

        if not KEY:
            self._json(503, {'error': {'message':
                'No OPENROUTER_API_KEY in the environment. Start with: '
                'OPENROUTER_API_KEY=sk-or-v1-… python3 scripts/mockproxy.py'}})
            return

        # The budget comes after the key, so a misconfigured server never spends
        # somebody's hour on requests it was never going to serve.
        if path == 'chat/completions':
            allowed, retry_after = _spend(session['uid'], time.time())
            if not allowed:
                self._ai_error(429, 'rate', {'retryAfter': retry_after})
                return

        # The model is the server's choice, not the caller's, so a stolen page
        # cannot bill you for an expensive one.
        body['model'] = MODEL or body.get('model') or 'openrouter/free'

        req = urllib.request.Request(
            UPSTREAM + '/' + path,
            data=json.dumps(body).encode('utf-8'),
            headers={
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + KEY,
                'HTTP-Referer': 'http://localhost',
                'X-Title': 'Launch Pad CRM',
            },
            method='POST',
        )
        try:
            with urllib.request.urlopen(req, timeout=120) as up:
                payload = up.read()
                code = up.status
        except urllib.error.HTTPError as e:
            payload = e.read()
            code = e.code
        except Exception as e:  # network, DNS, timeout
            self._json(502, {'error': {'message': str(e)}})
            return

        # Passed through unchanged — including the upstream's errors, which the
        # client already renders usefully — but under this API's own headers.
        self.api_response = True
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    import functools
    import socketserver
    socketserver.TCPServer.allow_reuse_address = True
    server._ensure_auth_file()
    handler = functools.partial(Handler, directory=server.ROOT)
    with server.Server(('127.0.0.1', port), handler) as httpd:
        server.banner(port, 'Launch Pad — production-shaped (proxy + shared record)')
        print('  /api/ai key: %s' % ('set' if KEY else 'MISSING — assistant will 503'))
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print('\nStopped.')


if __name__ == '__main__':
    main()
