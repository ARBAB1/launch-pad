/* The sign-in page's only script.

   It imports nothing, on purpose. Someone who is not allowed in should not
   have to download the office — thirty-odd modules, vendored React and the
   design-system bundle — to be told so, and this page has to keep working on
   the day App.js does not. Everything it needs is a form, one POST and a
   guarded redirect. */

const REASONS = {
  expired: 'Your session ended — sign in again.',
  denied: 'You are signed in, but this app is not yours.',
  signedout: 'You are signed out.'
};

/* A sign-in, then straight back here, means the cookie did not survive the
   round trip; blaming it on expiry would send whoever deployed this hunting a
   password problem that does not exist. */
const BOUNCE_KEY = 'launchpad.auth.signedInAt';
const BOUNCE_MS = 15000;

const form = document.getElementById('form');
const userEl = document.getElementById('user');
const passEl = document.getElementById('password');
const submitEl = document.getElementById('submit');
const errorEl = document.getElementById('error');
const reasonEl = document.getElementById('reason');

const params = new URLSearchParams(location.search);
let busy = false;

showReason(params.get('reason'));
userEl.focus();

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (busy) return;
  setBusy(true);
  clear();

  let res;
  try {
    res = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-LP-App': 'login'
      },
      body: JSON.stringify({ user: userEl.value.trim(), password: passEl.value })
    });
  } catch (err) {
    return fail('Could not reach the server. Check your connection and try again.');
  }

  if (res.status === 401) return fail('That user and password do not match.');
  if (res.status === 503) return fail('This site has no sign-in configured. Tell whoever deployed it.');
  if (res.status === 403) return fail('The server refused this page as the sender. Open Launch Pad from its own address, not through another site.');
  if (!res.ok) return fail('Could not sign in — the server said ' + res.status + '.');

  /* A 200 is not enough. A static host answering every unknown path with
     index.html answers this one too, and a page that took that for a sign-in
     would send people into an office that has no idea who they are. */
  const body = await json(res);
  if (!body || typeof body.uid !== 'string') {
    return fail('This site has no sign-in configured — /api/auth/login is not the Launch Pad server.');
  }

  remember();
  location.replace(safeNext(params.get('next')) || landing(body));
});

/* -------------------------------------------------------- where next goes */

/**
 * Open-redirect guard. Anything that is not a path on this very origin is
 * thrown away rather than repaired, because every repair is a guess:
 *
 *   //evil.com      protocol-relative, a different host entirely
 *   /\evil.com      the URL parser reads a backslash as a slash
 *   https://evil.com not a path at all
 *   /\t/evil.com    tabs and newlines are stripped before parsing, so a
 *                   control character can smuggle in the second slash
 *
 * The string checks catch the first three; the parse catches anything that
 * only becomes a different origin once the browser has had its way with it.
 */
function safeNext(raw) {
  if (!raw || raw[0] !== '/') return null;
  if (raw[1] === '/' || raw[1] === '\\') return null;
  if (/[\u0000-\u0020\u007f]/.test(raw)) return null;

  let url;
  try {
    url = new URL(raw, location.origin);
  } catch (err) {
    return null;
  }
  if (url.origin !== location.origin) return null;
  return url.pathname + url.search + url.hash;
}

/* No usable next means somebody opened the login page directly, so send them
   to the side of Launch Pad they can actually use — the server has just said
   which that is, which beats guessing. */
function landing(body) {
  return (body.caps && body.caps.officeAccess) ? '/office.html' : '/team.html';
}

/* ------------------------------------------------------------- the notices */

function showReason(reason) {
  let note = REASONS[reason];
  if (reason === 'expired' && bounced()) {
    note = 'You signed in a moment ago, but the session did not come back with you. ' +
           'Whoever deployed this needs to check that the __session cookie survives — ' +
           'no other cookie name reaches the functions.';
  }
  if (!note) return;
  reasonEl.textContent = note;
  reasonEl.hidden = false;
}

function fail(note) {
  errorEl.textContent = note;
  errorEl.hidden = false;
  setBusy(false);
  passEl.value = '';
  passEl.focus();
}

function clear() {
  errorEl.hidden = true;
  errorEl.textContent = '';
}

/* Every attempt costs the server a PBKDF2 and a 250 ms floor; a double-click
   should not buy two of them. */
function setBusy(on) {
  busy = on;
  submitEl.disabled = on;
  submitEl.textContent = on ? 'Signing in…' : 'Sign in';
}

/* ------------------------------------------------------------------ helpers */

async function json(res) {
  if (!/\bapplication\/json\b/i.test(res.headers.get('Content-Type') || '')) return null;
  try {
    return await res.json();
  } catch (err) {
    return null;
  }
}

function remember() {
  try { sessionStorage.setItem(BOUNCE_KEY, String(Date.now())); } catch (err) { /* private mode */ }
}

function bounced() {
  try {
    const at = Number(sessionStorage.getItem(BOUNCE_KEY));
    return !!at && Date.now() - at < BOUNCE_MS;
  } catch (err) {
    return false;
  }
}
