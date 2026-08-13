/* One list of work, for both sides.

   Before this, the office had its own task board and the team app had its own
   per-person queue, and they were unrelated fixtures that happened to use the
   same client names. Nothing the office assigned ever reached a team member.

   This merges the two seeds into a single canonical list. The office sees all
   of it; a team member sees the rows they own. Both tick the same row, and the
   tick lives in the shared record, so it means the same thing on both sides. */

import { PEOPLE } from '../data.js';
import { TASK_ROWS, CLIENT_ROWS } from '../office/data.js';

/* Team roster, keyed by the name the office assigns to.

   `uid` is the stable identity — the same one LAUNCHPAD_USERS carries and the
   ops layer decides ownership on. Names are for showing: two people can share
   one, and a user record can have none. */
export const ROSTER = [
  { uid: 'ahad', name: 'Abdul Ahad', initials: 'AA', color: 'var(--blue-600)', role: 'Admin', teamId: null },
  { uid: 'hamza', name: 'Hamza', initials: 'HZ', color: 'var(--success-500)', role: 'Project manager', teamId: null },
  { uid: 'ahmed', name: 'Ahmed', initials: 'AH', color: 'var(--blue-500)', role: 'SEO', teamId: 'seo' },
  { uid: 'taha', name: 'Taha', initials: 'TA', color: 'var(--danger-500)', role: 'Development', teamId: 'dev' },
  { uid: 'umaid', name: 'Umaid', initials: 'UM', color: 'var(--navy-600)', role: 'Design', teamId: 'design' },
  { uid: 'mohib', name: 'Mohib', initials: 'MO', color: 'var(--warning-500)', role: 'Social media', teamId: 'social' }
];

export const personByName = (name) => ROSTER.find(p => p.name === name) || null;
export const personByTeamId = (id) => ROSTER.find(p => p.teamId === id) || null;
export const personByUid = (uid) => ROSTER.find(p => p.uid === uid) || null;

/** The uid behind a display name, for the ownership fields. */
export const uidFor = (name) => (personByName(name) || {}).uid || '';

/** Match a client name the seeds use onto the office's client id. */
const CLIENT_ID = {};
CLIENT_ROWS.forEach(c => { CLIENT_ID[c.name.toLowerCase()] = c.id; });
export const clientIdFor = (name) => CLIENT_ID[String(name || '').toLowerCase()] || null;

/* ------------------------------------------------------------------ the list */

function fromTeamSeed() {
  const rows = [];
  PEOPLE.forEach(person => {
    const owner = personByTeamId(person.id);
    if (!owner) return;

    person.queue.forEach((q, i) => rows.push({
      id: person.id + ':q' + i,
      what: q.what,
      client: q.client,
      clientId: clientIdFor(q.client),
      owner: owner.name,
      project: q.client,
      due: q.due,
      tone: q.tone,
      state: null,               // today's queue has no board state until it moves
      month: q.month,
      note: q.note,
      track: 'today',
      origin: 'Assigned by the office'
    }));

    person.week.forEach((w, i) => rows.push({
      id: person.id + ':w' + i,
      what: w.what,
      client: w.client,
      clientId: clientIdFor(w.client),
      owner: owner.name,
      project: w.client,
      due: w.due,
      tone: /late/i.test(w.due) ? 'late' : 'plain',
      state: w.state,
      month: '',
      note: '',
      track: 'week',
      origin: 'Committed in standup'
    }));
  });
  return rows;
}

/* The office's own board. Ahmed, Taha, Umaid and Mohib already have their work
   in the team seed above, so only the two roles with no team app — Abdul Ahad
   and Hamza — are taken from here. That is what stops the same job appearing
   twice under one owner. */
function fromOfficeSeed() {
  const covered = ['Ahmed', 'Taha', 'Umaid', 'Mohib'];
  return TASK_ROWS
    .filter(t => t.mine || covered.indexOf(t.owner) === -1)
    .map(t => ({
      id: t.id,
      what: t.name,
      client: t.project,
      clientId: clientIdFor(t.project),
      owner: t.mine ? 'Abdul Ahad' : t.owner,
      project: t.project,
      due: t.due,
      tone: /late/i.test(t.due) ? 'late' : 'plain',
      state: t.status,
      month: '',
      note: '',
      track: 'office',
      origin: t.who
    }));
}

/** Every piece of assigned work in the business, seeded. */
export const SEED_WORK = fromTeamSeed().concat(fromOfficeSeed());

/* ------------------------------------------------------------------ queries */

/** Everything, seeds plus anything created, minus anything removed. */
export function allWork(shared, extra, removed) {
  return SEED_WORK
    .concat(extra || [])
    .filter(w => !(removed || {})[w.id]);
}

export function isDone(shared, id) {
  const a = shared.assignments[id];
  return !!(a && a.done);
}

/** What one person owns. */
export function workFor(shared, extra, removed, ownerName) {
  return allWork(shared, extra, removed).filter(w => w.owner === ownerName);
}

export { isLate } from './deadline.js';

/** Open and past its deadline — the number both the nav badge and the reports
    screen read, so they can never disagree. */
export function lateCount(shared, extra, removed, ownerName) {
  return allWork(shared, extra, removed)
    .filter(w => (!ownerName || w.owner === ownerName) && !isDone(shared, w.id) && isLate(w.due))
    .length;
}
