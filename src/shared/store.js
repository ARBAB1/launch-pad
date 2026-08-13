/* The shared record.
   One store, read and written by both the office and the team app. The office
   assigns work; the team completes it and sends files back; both see the same
   thing.

   Where it lives depends on what is serving the page:

   - With server.py, the record is a file on disk behind /api/state, so every
     browser on the machine sees the same book of business. Changes made
     elsewhere arrive by long-poll, usually within a second.
   - With any other static server there is no API, so it falls back to
     localStorage — same behaviour as before, but only within one browser.

   Either way the rest of the app calls the same hook and cannot tell. */

import { React } from '../ui.js';
import { api, AuthError, onSignedOut } from './net.js';

const KEY = 'launchpad.shared.v1';
const API = '/api/state';

/** Bump when the shape changes incompatibly; older saves are then discarded. */
const VERSION = 1;

export const SHARED_INITIAL = {
  version: VERSION,

  /* Work the office has assigned. The team ticks these off. */
  assignments: {},        // taskId -> { done, doneBy, doneAt }

  /* What a team member says they produced. */
  workLog: [],            // { id, person, what, client, when }

  /* Files on a client's month, per "clientId:month". `source` says which way one
     came — 'team' is work submitted to the office, 'office' is a document the
     office delivered — and `delivered` says whether the client has it. */
  files: {},              // key -> [{ name, meta, kind, sentBy, source, delivered, when }]

  /* Deadline-move requests raised by the team; they land in office approvals. */
  moveRequests: [],       // { id, taskKey, what, client, by, reason, state }

  /* Contact events that reset a client's silence counter. */
  contact: {},            // clientId -> { when, how, by }

  /* The audit trail both sides write to. */
  trail: [],              // { who, initials, color, by, text, when }

  /* Things a named person needs to know now: work assigned to them, an approval
     they were blocked on, an answer to a deadline they asked to move. Kept in
     the shared record rather than pushed, because both apps already long-poll
     it — so a notice reaches the person inside a second without a second
     delivery mechanism to keep working. */
  notices: []             // { id, toUid, to, kind, text, detail, taskKey, when, at, read }
};

/* ------------------------------------------------------------ local fallback */

function readLocal() {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { ...SHARED_INITIAL };
    const saved = JSON.parse(raw);
    if (saved.version !== VERSION) return { ...SHARED_INITIAL };
    return { ...SHARED_INITIAL, ...saved };
  } catch (e) {
    console.warn('Could not read the shared record, starting fresh.', e);
    return { ...SHARED_INITIAL };
  }
}

function writeLocal(state) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Could not save the shared record.', e);
  }
}

export function clearShared() {
  try { window.localStorage.removeItem(KEY); } catch (e) { /* nothing to do */ }
}

/* --------------------------------------------------------------------- API */

async function apiGet() {
  const res = await api(API);
  if (!res.ok) throw new Error('GET ' + res.status);
  return res.json();               // { rev, state }
}

/** Returns the new rev, or the server's version if we were beaten to it. */
async function apiPut(rev, state) {
  const res = await fetch(API, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rev, state })
  });
  if (res.status === 409) return { conflict: true, ...(await res.json()) };
  if (!res.ok) throw new Error('PUT ' + res.status);
  return res.json();               // { rev }
}

/* ------------------------------------------------------------------- hook */

export function useSharedState() {
  const [state, setState] = React.useState(readLocal);

  /* null until we know; true once the API answers, false if it is absent. */
  const online = React.useRef(null);
  const rev = React.useRef(0);
  /* The last state we sent, so a conflict can be re-applied on top of theirs. */
  const pending = React.useRef(null);

  /* --------------------------------------------------------- first load */

  React.useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const { rev: r, state: s } = await apiGet();
        if (dead) return;
        online.current = true;
        rev.current = r;
        setState({ ...SHARED_INITIAL, ...s });
      } catch (e) {
        /* A 401 has already fired signalSignedOut through api(); anything else
           here is the API being absent, which is only a supported way to run
           this app when there is no sign-in in front of it either. */
        if (e instanceof AuthError) { online.current = false; return; }
        online.current = false;
      }
    })();
    return () => { dead = true; };
  }, []);

  /* ------------------------------------------------------ watch for others */

  React.useEffect(() => {
    let dead = false;

    async function poll() {
      while (!dead) {
        if (online.current !== true) { await sleep(1500); continue; }
        const started = Date.now();
        try {
          const res = await api(API + '/watch?rev=' + rev.current);
          if (dead) return;
          if (res.status === 200) {
            const { rev: r, state: s } = await res.json();
            rev.current = r;
            setState({ ...SHARED_INITIAL, ...s });
            continue;
          }
          /* 204: nothing changed. server.py held the request open for ~25s and
             we can go straight round again; a Worker answered at once, so wait
             a beat or this becomes a hot loop. */
          if (Date.now() - started < 1000) await sleep(2000);
        } catch (e) {
          if (dead) return;
          await sleep(2000);        // server restarting, most likely
        }
      }
    }
    poll();

    /* Another tab in this browser, when there is no server. */
    const onStorage = (e) => {
      if (e.key === KEY && online.current === false) setState(readLocal());
    };
    window.addEventListener('storage', onStorage);

    return () => { dead = true; window.removeEventListener('storage', onStorage); };
  }, []);

  /* ------------------------------------------------------------- writing */

  const push = React.useCallback(async (next) => {
    if (online.current !== true) { writeLocal(next); return; }

    pending.current = next;
    try {
      const res = await apiPut(rev.current, next);
      if (res.conflict) {
        /* Someone wrote first. Their record is authoritative; lay our change
           back on top of it and try once more. */
        rev.current = res.rev;
        const merged = mergeShared(res.state, pending.current);
        const retry = await apiPut(rev.current, merged);
        rev.current = retry.rev || rev.current;
        setState(merged);
        return;
      }
      rev.current = res.rev;
    } catch (e) {
      /* Once this session has reached the API it never falls back to
         localStorage. That fallback is how a person the server has refused ends
         up with a fully working private copy of the CRM, writing changes
         nobody will ever see — and it looks, from the inside, exactly like the
         app working. A 401 is terminal; anything else is the network, so the
         change stays in memory and the next write retries it. */
      if (e instanceof AuthError) return;
      console.warn('Could not reach the shared record; will retry.', e);
    }
  }, []);

  const set = React.useCallback((patch) => {
    setState(prev => {
      const delta = typeof patch === 'function' ? patch(prev) : patch;
      if (!delta) return prev;
      const next = { ...prev, ...delta };
      push(next);
      return next;
    });
  }, [push]);

  return [state, set];
}

/* ------------------------------------------------------------------ merging */

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const byId = (list) => {
  const seen = new Set();
  return list.filter(x => {
    const k = x && (x.id || JSON.stringify(x));
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

/**
 * Combine our change with whatever arrived first.
 *
 * Maps take the newer value per key, lists are concatenated and de-duplicated
 * by id. Two people ticking different tasks both stick; two people ticking the
 * same task settle on whoever wrote last, which is the honest answer for a
 * boolean.
 */
export function mergeShared(theirs, ours) {
  return {
    ...theirs,
    ...ours,
    assignments: { ...theirs.assignments, ...ours.assignments },
    contact: { ...theirs.contact, ...ours.contact },
    files: mergeFileMap(theirs.files, ours.files),
    workLog: byId(ours.workLog.concat(theirs.workLog)),
    moveRequests: byId(ours.moveRequests.concat(theirs.moveRequests)),
    trail: byId(ours.trail.concat(theirs.trail))
  };
}

function mergeFileMap(theirs, ours) {
  const out = { ...theirs };
  Object.keys(ours).forEach(k => {
    out[k] = byId((ours[k] || []).concat(theirs[k] || []));
  });
  return out;
}

/* ------------------------------------------------------------------ helpers */

let seq = 0;
/** Ids only have to be unique within a browser session. */
export function newId(prefix) {
  seq += 1;
  return prefix + '-' + seq + '-' + (window.performance.now() | 0);
}

export function stamp() {
  return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}
