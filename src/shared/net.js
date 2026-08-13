/* One door for every call either app makes to /api.

   Two things have to be true of every request and were true of none of them
   before: it carries the header the server's CSRF check demands, and a 401
   means the same thing wherever it lands. The old store turned any failure —
   including a refusal — into `online = false` and carried on out of
   localStorage, so the person the server had just turned away ended up with a
   private, fully working copy of the CRM. Here a 401 has exactly one meaning
   and exactly one destination: signalSignedOut(), once, for everybody.

   Nothing in here retries, and nothing in here decides what a 403 or a 409
   means. Callers own their own bodies; this owns the envelope. */

/* Which app is asking. The server requires office | team | login on every
   non-GET, and a request without it is a 403. */
const APPS = { 'office.html': 'office', 'team.html': 'team', 'login.html': 'login' };

/* Guessed from the path only so that a module calling api() while it is still
   evaluating cannot send a blank header. requireSession(app) sets it for
   certain before either app makes its first call, and that is the value that
   matters. */
let app = APPS[location.pathname.split('/').pop() || ''] || 'team';

/** Set by requireSession(app); exported so the login page never has to guess. */
export function setApp(name) {
  if (name) app = name;
}

export function appName() {
  return app;
}

/* ------------------------------------------------------------------ errors */

/** Thrown by api() on a 401, so a caller can tell a refusal from a failure. */
export class AuthError extends Error {
  constructor(message = 'signed out') {
    super(message);
    this.name = 'AuthError';
  }
}

/* --------------------------------------------------------------- the call */

/**
 * fetch, with the two headers every endpoint expects and the one status the
 * whole client has to agree about.
 *
 * Returns the Response untouched for everything but a 401 — a 403, 409, 413 or
 * 429 is the caller's business and is far too specific to be handled here.
 */
export async function api(path, init = {}) {
  const res = await fetch(path, {
    credentials: 'same-origin',
    ...init,
    headers: { Accept: 'application/json', 'X-LP-App': app, ...(init.headers || {}) }
  });

  if (res.status === 401) {
    signalSignedOut();
    throw new AuthError('signed out');
  }
  return res;
}

/* ------------------------------------------------------- the sign-out event */

let out = false;
const subs = new Set();

/**
 * Register interest in the end of the session. Returns an unsubscribe.
 *
 * A subscriber that arrives after the event is told at once, on a microtask.
 * The watch loop wires its AbortController from inside an effect, which can
 * land after the 401 that ended the session; an abort that never arrives
 * leaves a 25-second long-poll running against a door that is already shut.
 */
export function onSignedOut(fn) {
  if (out) {
    queueMicrotask(() => run(fn));
    return () => {};
  }
  subs.add(fn);
  return () => subs.delete(fn);
}

/** Idempotent fan-out: a burst of 401s from six in-flight requests fires once. */
export function signalSignedOut() {
  if (out) return;
  out = true;

  /* Copied and cleared before calling, so a handler that unsubscribes — or
     signals again — cannot mutate the set mid-iteration. */
  const fns = [...subs];
  subs.clear();
  fns.forEach(run);
}

/** Terminal, by design: once true it never goes back to false. */
export function isSignedOut() {
  return out;
}

/* A handler that throws must not stop the rest from hearing about it: the poll
   loop's abort and the overlay are usually the two in the same list. */
function run(fn) {
  try {
    fn();
  } catch (e) {
    console.error('A sign-out handler failed:', e);
  }
}
