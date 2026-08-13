/* The writes that both sides make to the shared record.

   Each takes the shared setter, so the office and the team app call exactly the
   same code — a tick means the same thing whichever screen it happened on. */

import { newId, stamp } from './store.js';
import { personByName } from './work.js';

/** Tick a piece of work off, or put it back.
 *
 *  `uid` is what ownership is decided on — two people can carry the same
 *  display name and a user record can carry none, so the name is for showing
 *  and the uid is for comparing (functions/_lib/ops.mjs). It is left off the
 *  entry when the caller has none, which is what a row written before uids
 *  looks like; the server stamps the real one either way. */
export function toggleWork(setShared, id, by, uid) {
  setShared(prev => {
    const now = prev.assignments[id];
    const done = !(now && now.done);
    const ticked = { done: true, doneBy: by, doneAt: stamp() };
    if (uid) ticked.doneUid = uid;
    return {
      assignments: { ...prev.assignments, [id]: done ? ticked : { done: false } }
    };
  });
}

/** Record what someone actually produced. This is what reaches the report. */
export function logWork(setShared, { person, what, client }) {
  setShared(prev => ({
    workLog: [{ id: newId('log'), person, what, client, when: 'Just now' }].concat(prev.workLog)
  }));
}

/* A file arrives on a client's month by one of two routes, and they are not the
   same act — so they are not the same call, and on the server they are not the
   same op or the same capability (functions/_lib/ops.mjs).

   `source` and `delivered` are what tell them apart everywhere downstream.
   Nothing may infer one from a taskKey: a taskKey is a string in a body, and
   anyone who can tick work off can put any string there. */
function putFile(setShared, { clientId, month, name, kind, note, by, taskKey, taskName }, route) {
  const key = (clientId || 'none') + ':' + (month || 1);
  setShared(prev => ({
    files: {
      ...prev.files,
      [key]: [{
        id: newId('file'),
        name,
        kind,
        taskKey: taskKey || null,
        taskName: taskName || '',
        note: note || '',
        meta: kind + ' · ' + route.verb + ' just now' + (note ? ' — ' + note : ''),
        sentBy: by,
        source: route.source,
        delivered: route.delivered,
        when: 'Just now'
      }].concat(prev.files[key] || [])
    }
  }));
}

/**
 * The team app's "here is the work I just finished". It goes up to the office,
 * filed against a client's month, and the client has not seen it: this is the
 * file the office puts in the client's monthly report once they are happy with
 * it. Every delivery role can do this.
 *
 * `taskKey` ties it to the deliverable it is evidence for, so the team can see
 * what they attached to a finished job and the office can see what arrived
 * against it.
 */
export function attachFile(setShared, fields) {
  return putFile(setShared, fields, { source: 'team', delivered: false, verb: 'attached' });
}

/**
 * The office delivering a document to a client. This one has gone out, and it
 * is the office's to send: on the server it needs the `sendFiles` capability.
 */
export function sendFile(setShared, fields) {
  return putFile(setShared, fields, { source: 'office', delivered: true, verb: 'sent' });
}

/** Has this file gone to the client, or is it still with the office? Files
    written before the two routes were told apart are team attachments — that is
    all the old single call ever wrote from the team app. */
export const isDelivered = (file) => !!file && file.delivered === true;

/** Everything attached to one deliverable, newest first. */
export function filesForTask(shared, taskKey) {
  if (!taskKey) return [];
  return Object.keys(shared.files)
    .flatMap(k => shared.files[k])
    .filter(f => f.taskKey === taskKey);
}

export function filesFor(shared, clientId, month) {
  return shared.files[(clientId || 'none') + ':' + (month || 1)] || [];
}

/** Every file on a client, across months — for the client profile.

    Both directions live here: what the team attached for the office, and what
    the office delivered on to the client. Use isDelivered() to tell them
    apart rather than assuming, which the name of this function used to invite. */
export function allFilesFor(shared, clientId) {
  return Object.keys(shared.files)
    .filter(k => k.split(':')[0] === clientId)
    .flatMap(k => shared.files[k].map(f => ({ ...f, month: Number(k.split(':')[1]) })));
}

/**
 * The office sending a team member's attachment on to the client.
 *
 * One row that changes state, not a second row: the file is the same file. It
 * keeps `sentBy` — who made it — and gains `sentOnBy`, who put it in front of
 * the client. Copying it instead would leave the original sitting in the
 * office's queue for ever and put the same document on the client's profile
 * twice, once credited to the wrong person.
 */
export function releaseFile(setShared, { clientId, month, id, by }) {
  const key = (clientId || 'none') + ':' + (month || 1);
  setShared(prev => ({
    files: {
      ...prev.files,
      [key]: (prev.files[key] || []).map(f => f.id === id
        ? { ...f, delivered: true, sentOnBy: by, sentOnAt: 'Just now',
            meta: f.meta + ' · sent to the client by ' + by }
        : f)
    }
  }));
}

/**
 * Everything the team has sent up that the office has not sent on.
 *
 * This is a queue nobody could see: an attachment landed inside one client's
 * month, so unless you happened to open that client you never learned it was
 * there. It is the office's turn on every one of these.
 */
export function awaitingOffice(shared) {
  return Object.keys(shared.files || {})
    .flatMap(k => (shared.files[k] || []).map(f => ({
      ...f,
      clientId: k.split(':')[0],
      month: Number(k.split(':')[1]) || 1
    })))
    .filter(f => !isDelivered(f))
    .sort((a, b) => (b.at || 0) - (a.at || 0));
}

/** The team asking the office to move a deadline. Lands in approvals. */
export function requestMove(setShared, { taskKey, what, client, by, reason }) {
  setShared(prev => {
    if (prev.moveRequests.some(r => r.taskKey === taskKey && r.state === 'open')) return null;
    return {
      moveRequests: [{
        id: newId('move'), taskKey, what, client, by,
        reason: reason || 'No reason given', state: 'open', when: 'Just now'
      }].concat(prev.moveRequests)
    };
  });
}

export function settleMove(setShared, id, decision) {
  setShared(prev => ({
    moveRequests: prev.moveRequests.map(r => r.id === id ? { ...r, state: decision } : r)
  }));
}

export const openMoves = (shared) => shared.moveRequests.filter(r => r.state === 'open');

/** Any inbound or outbound contact resets a client's silence counter. */
export function noteContact(setShared, { clientId, how, by }) {
  if (!clientId) return;
  setShared(prev => ({
    contact: { ...prev.contact, [clientId]: { when: 'Today', days: 0, how, by } }
  }));
}

/** The audit trail, written by both sides. */
export function trail(setShared, by, text) {
  const who = personByName(by) || { initials: '??', color: 'var(--ink-500)' };
  setShared(prev => ({
    trail: [{ who: who.initials, color: who.color, by, text, when: stamp() }].concat(prev.trail)
  }));
}

/* ------------------------------------------------------------------ notices */

/**
 * Tell one person something has landed for them.
 *
 * The office assigns work, approves what somebody was blocked on, and answers
 * deadline questions — and until now none of that reached the person until they
 * next happened to look. That is how a team member spends a morning waiting on
 * an approval that arrived at nine.
 *
 * `toUid` is who it is for; `to` is their display name, kept for rows written
 * before uids and for showing. `kind` drives the wording and the colour, not the
 * behaviour.
 */
export function notify(setShared, { toUid, to, kind, text, detail, taskKey }) {
  if (!toUid && !to) return;
  setShared(prev => ({
    notices: [{
      id: newId('note'),
      toUid: toUid || '',
      to: to || '',
      kind: kind || 'info',
      text,
      detail: detail || '',
      taskKey: taskKey || null,
      when: 'Just now',
      at: Date.now(),
      read: false
    }].concat(prev.notices || [])
  }));
}

/** Everything unread for one person, newest first. Matches on uid where the
    notice carries one, and falls back to the name so nothing written before
    uids goes missing. */
export function noticesFor(shared, { uid, name }) {
  return (shared.notices || []).filter(n =>
    !n.read && (n.toUid ? n.toUid === uid : n.to === name));
}

/** Mark one read, or all of somebody's at once. */
export function readNotice(setShared, id) {
  setShared(prev => ({
    notices: (prev.notices || []).map(n => n.id === id ? { ...n, read: true } : n)
  }));
}

export function readAllNotices(setShared, { uid, name }) {
  setShared(prev => ({
    notices: (prev.notices || []).map(n =>
      (n.toUid ? n.toUid === uid : n.to === name) ? { ...n, read: true } : n)
  }));
}
