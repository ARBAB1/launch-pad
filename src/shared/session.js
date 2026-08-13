/* The boot gate. Both apps await this before a single screen module is
   fetched, and it answers in one of exactly three ways.

     200 JSON      -> fetch the policy too, resolve { session, policy }
     401 JSON      -> go to login.html, and return a promise that never settles
     anything else -> a configuration card, and a promise that never settles

   The third branch is the one that matters. A static host with no /api, a
   Firebase rewrite that never landed, an SPA fallback that answers every
   unknown path with index.html and a 200 — each of those is a page that cannot
   say who you are, and the only safe response is to load nothing. So there is
   no cached hint, no synthesised session and no demo mode: every one of those
   is a way for a missing server to hand somebody the office.

   The promise that never settles is not a trick. Both mains sit on a top-level
   `await`, so not resolving is what keeps the module graph below the await
   unfetched for someone who has no business fetching it. */

import { setApp, appName, signalSignedOut, api } from './net.js';

const SESSION_URL = '/api/auth/session';
const POLICY_URL = '/api/policy';
const LOGOUT_URL = '/api/auth/logout';

/* Shown at exp - 120s, so a two-minute warning is a warning and not a report. */
const ENDING_LEAD_MS = 120 * 1000;

/* setTimeout counts in a signed 32-bit integer; anything longer fires at once. */
const MAX_DELAY = 2147483647;

/**
 * @param {'office'|'team'} app
 * @returns {Promise<{session:object, policy:object}>} — or never.
 */
export async function requireSession(app) {
  setApp(app);

  const s = await ask(SESSION_URL);
  if (s.why) return configError(s.why);
  if (s.status === 401) return toLogin('expired');
  if (s.status !== 200 || !s.body || typeof s.body.uid !== 'string') {
    return configError(explain(SESSION_URL, s));
  }

  /* A session with no policy is a half-loaded office: every capability check
     would read undefined and every matrix cell would render blank. Same three
     outcomes, same reasons. */
  const p = await ask(POLICY_URL);
  if (p.why) return configError(p.why);
  /* Only now can a 401 mean the session went between the two calls. Judged in
     the other order, a proxy answering 401 with its own HTML page would send
     people to a login screen that cannot fix it. */
  if (p.status === 401) return toLogin('expired');
  if (p.status !== 200 || !p.body || !Array.isArray(p.body.roles)) {
    return configError(explain(POLICY_URL, p));
  }

  trackExpiry(s.body);
  return { session: s.body, policy: p.body };
}

/* ------------------------------------------------------------ the request */

/* Not routed through api(): a 401 here is a redirect to the login page, not
   the mid-session sign-out event, and firing that event before anything has
   mounted would only latch the terminal flag for a page that is leaving. The
   headers still match, because the server checks them either way. */

/**
 * One request, judged on three things: it completed, it answered JSON, and the
 * JSON parsed. `why` is set for every answer that fails those, and carries the
 * sentence the configuration card shows.
 */
async function ask(url) {
  let res;
  try {
    res = await fetch(url, {
      credentials: 'same-origin',
      headers: { Accept: 'application/json', 'X-LP-App': appName() }
    });
  } catch (e) {
    return { status: 0, body: null, why: url + ' could not be reached (' + message(e) + ').' };
  }

  /* The whole point of the third branch. A host that serves index.html for an
     unknown path answers 200 with HTML, and a client that shrugs at the
     content type would read that as a session. */
  const type = res.headers.get('Content-Type') || '';
  if (!/\bapplication\/json\b/i.test(type)) {
    return {
      status: res.status, body: null,
      why: url + ' answered ' + res.status + ' with ' + (type || 'no content type') +
           ', not JSON. Something other than the Launch Pad functions is serving /api.'
    };
  }

  try {
    return { status: res.status, body: await res.json(), why: null };
  } catch (e) {
    return { status: res.status, body: null, why: url + ' answered ' + res.status + ' with a body that is not JSON.' };
  }
}

/** The sentence for an answer that was JSON but was not one we can act on. */
function explain(url, r) {
  const code = r.body && r.body.error;
  if (code === 'auth-not-configured') {
    return 'This site has no sign-in configured — AUTH_SECRET or the user list is missing on this host.';
  }
  if (code === 'store-not-configured') {
    return 'This site has no store bound, so there is nothing to sign in to yet.';
  }
  return url + ' answered ' + r.status + (code ? ' (' + code + ')' : '') + ', which is not an answer this page can act on.';
}

/* --------------------------------------------------------------- outcomes */

/** Never resolves: everything below the caller's await must stay unfetched. */
const never = () => new Promise(() => {});

function toLogin(reason) {
  location.replace(loginUrl(reason));
  return never();
}

/** Relative, so an install under a sub-path finds its own login page. */
export function loginUrl(reason) {
  const next = location.pathname + location.search + location.hash;
  return 'login.html?reason=' + encodeURIComponent(reason) + '&next=' + encodeURIComponent(next);
}

/**
 * The configuration card. Built out of DOM rather than React on purpose: the
 * reason it is on screen may well be that nothing else on the page works, and
 * it must not need the design-system bundle to say so.
 */
function configError(detail) {
  const host = document.getElementById('boot') || document.body.appendChild(document.createElement('div'));
  host.removeAttribute('aria-hidden');
  host.textContent = '';
  Object.assign(host.style, {
    position: 'fixed', inset: '0', display: 'grid', placeItems: 'center',
    padding: '24px', background: 'var(--surface-page, #EFF4FA)', zIndex: '300'
  });

  const card = el('div', {
    width: 'min(560px, 100%)', background: 'var(--surface-card, #fff)',
    border: '1px solid var(--border-subtle, #E4EBF5)', borderRadius: 'var(--r-xl, 20px)',
    boxShadow: 'var(--shadow-card, 0 8px 20px rgba(20,46,86,.05))', padding: '26px'
  });

  card.appendChild(text('div', 'Launch Pad', {
    font: '600 11px/1.25 var(--font-brand, sans-serif)', color: 'var(--blue-600, #0F57C4)'
  }));
  card.appendChild(text('h1', 'This page cannot tell who you are', {
    font: '600 18px/1.3 var(--font-brand, sans-serif)', color: 'var(--ink-900, #14213A)',
    letterSpacing: '-.01em', margin: '8px 0 0'
  }));
  card.appendChild(text('p',
    'Sign-in did not answer the way it must, so nothing has been loaded. Launch Pad ' +
    'will not carry on without knowing who is at the keyboard — an app that opened ' +
    'anyway would be opening for anybody.', BODY));
  card.appendChild(text('p',
    'If you deployed this: /api/* has to be served by the Launch Pad functions on ' +
    'this host, not by the static files beside them. DEPLOY.md lists the rewrite ' +
    'each host needs.', BODY));
  card.appendChild(text('p', detail, {
    font: '400 11px/1.6 var(--font-mono, monospace)', color: 'var(--ink-500, #6E7A90)',
    background: 'var(--grey-100, #F2F6FC)', border: '1px solid var(--border-subtle, #E4EBF5)',
    borderRadius: 'var(--r-sm, 8px)', padding: '10px 12px', margin: '14px 0 0',
    wordBreak: 'break-word'
  }));

  /* Width and font are pinned rather than inherited: this card has to look the
     same on a page whose stylesheet is part of the problem. */
  const again = text('button', 'Try again', {
    marginTop: '18px', padding: '10px 18px', border: '0', cursor: 'pointer', width: 'auto',
    borderRadius: 'var(--r-pill, 999px)', background: 'var(--action-primary, #1668E3)',
    color: '#fff', font: '600 12px/1.2 var(--font-brand, sans-serif)'
  });
  again.type = 'button';
  again.addEventListener('click', () => location.reload());
  card.appendChild(again);

  host.appendChild(card);
  console.error('Launch Pad could not start:', detail);
  return never();
}

const BODY = {
  font: '400 12.5px/1.65 var(--font-brand, sans-serif)',
  color: 'var(--ink-600, #55637A)', margin: '10px 0 0'
};

function el(tag, style) {
  const node = document.createElement(tag);
  Object.assign(node.style, style);
  return node;
}

/* textContent, never innerHTML — `detail` quotes a header the server chose. */
function text(tag, content, style) {
  const node = el(tag, style);
  node.textContent = content;
  return node;
}

/* -------------------------------------------------------------- expiry */

/* The token is absolute: twelve hours from issue, with no refresh endpoint. So
   the client counts down too, and stops the app at exp whatever the network
   happens to be saying. A tab left open overnight otherwise looks alive right
   up until the moment somebody tries to save. */

let endingTimer = 0;
let endTimer = 0;
const endingSubs = new Set();

/** Fires once, ENDING_LEAD_MS before exp. Returns an unsubscribe. */
export function onSessionEnding(fn) {
  endingSubs.add(fn);
  return () => endingSubs.delete(fn);
}

/**
 * Start (or restart) the countdown. Call again with the fresh body whenever
 * GET /api/auth/session re-mints past the half-life, or the clock would still
 * be counting to the old exp.
 */
export function trackExpiry(session) {
  clearTimeout(endingTimer);
  clearTimeout(endTimer);
  if (!session || typeof session.exp !== 'number') return;

  const left = session.exp * 1000 - Date.now();

  /* Not armed, rather than fired. A session the server has just handed over
     cannot really be over already, so a figure at or below zero means this
     browser's clock disagrees with the host's — and signing somebody out over
     their own wrong clock is a lockout nobody asked for. Anything beyond what
     setTimeout can hold would fire instantly for the same wrong reason. Either
     way the network stays the authority: a token that is genuinely spent gets
     a 401 on the next request, and that is the path that ends the session. */
  if (left <= 0 || left > MAX_DELAY) {
    console.warn('Session expiry is not a span this clock can count down (' + left + 'ms); leaving it to the server.');
    return;
  }

  if (left > ENDING_LEAD_MS) {
    endingTimer = setTimeout(() => {
      endingSubs.forEach(fn => {
        try { fn(); } catch (e) { console.error('A session-ending handler failed:', e); }
      });
    }, left - ENDING_LEAD_MS);
  }
  endTimer = setTimeout(signalSignedOut, left);
}

/* -------------------------------------------------------------- signing out */

/**
 * Best effort, then leave. If the POST fails the cookie may outlive the click,
 * which is why it is a 12-hour token and not a 12-day one; signing in again
 * replaces it either way. Deliberately unloads the page — unlike a session
 * that ended underneath somebody, this one was asked for.
 */
export async function signOut() {
  try {
    await api(LOGOUT_URL, { method: 'POST' });
  } catch (e) {
    /* Already refused, or the network went. Either way, go to the login page. */
  }
  location.replace('login.html?reason=signedout');
}

function message(e) {
  return (e && e.message) ? e.message : String(e);
}
