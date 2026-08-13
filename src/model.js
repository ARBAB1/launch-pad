/* Derivations: turn raw state + seed data into the shapes the screens render.
   Nothing here touches the DOM, so it is the layer worth reading to understand
   what the app actually believes. */

import { PEOPLE, ACCOUNTS, FILE_SEED, RECUR_SETS, STEP_SETS } from './data.js';
import { progressFor, monthNumber, stateTone, dueTone, isLate } from './ui.js';
import { workFor, allWork, isDone, personByTeamId, clientIdFor } from './shared/work.js';
import { filesFor, filesForTask, openMoves, isDelivered } from './shared/actions.js';

export const person = (state) => PEOPLE[state.who];
export const account = (state) => ACCOUNTS[state.account];
export const hasRole = (state) => account(state).person !== null;

/** Storage key for one client's file drop, scoped to the person. */
export const fileKey = (p, clientIndex) => p.id + ':' + clientIndex;

/**
 * Every piece of work this person owns, read from the shared record — the same
 * list the office assigns from. Ticking here is what the office sees.
 */
export function deliverablesOf(shared, p) {
  const me = personByTeamId(p.id);
  return me ? workFor(shared, [], {}, me.name) : [];
}

/** Today's list, in the order the office assigned it. */
export function queueRows(shared, p) {
  return deliverablesOf(shared, p)
    .filter(w => w.track === 'today')
    .map(w => {
      const done = isDone(shared, w.id);
      return {
        key: w.id, what: w.what, client: w.client, month: w.month, note: w.note,
        due: w.due, done,
        dueTone: dueTone(w.tone, done),
        strike: done ? 'line-through' : 'none',
        textColor: done ? 'rgba(20,33,58,.45)' : 'var(--ink-900)',
        logTarget: w.what + ' · ' + w.client,
        clientId: w.clientId
      };
    });
}

/** The week board. */
export function weekRows(shared, p) {
  return deliverablesOf(shared, p)
    .filter(w => w.track === 'week')
    .map(w => {
      const done = isDone(shared, w.id);
      return {
        key: w.id, what: w.what, client: w.client, due: w.due, done,
        state: done ? 'Done' : w.state,
        tone: stateTone(w.state, done),
        dueColor: isLate(w.due) ? 'var(--danger-500)' : 'rgba(20,33,58,.6)',
        strike: done ? 'line-through' : 'none',
        textColor: done ? 'rgba(20,33,58,.45)' : 'var(--ink-900)'
      };
    });
}

/** Every deliverable on the clients this person is on, whoever owns it. */
export function clientWorkOf(shared, p) {
  const mine = p.clients.map(c => c.name.toLowerCase());
  return allWork(shared, [], {}).filter(w => mine.indexOf(String(w.client).toLowerCase()) !== -1);
}

/**
 * The deliverables table.
 *
 * `scope` is 'mine' for the work assigned to this person, or 'clients' for
 * everything on their clients — the full month, whoever is carrying it.
 */
export function deliverableRows(shared, p, scope) {
  const requested = {};
  openMoves(shared).forEach(r => { requested[r.taskKey] = true; });

  const me = personByTeamId(p.id);
  const rows = scope === 'clients' ? clientWorkOf(shared, p) : deliverablesOf(shared, p);

  return rows.map((w, i) => {
    const done = isDone(shared, w.id);
    const label = done ? 'Done' : (w.state || 'Assigned');
    const attachments = filesForTask(shared, w.id);
    const mine = !!me && w.owner === me.name;

    /* Un-ticking something the record credits to somebody else needs the right
       to assign work, which nobody in this app has. Owning the row in the work
       list is not the same as owning the completion — the office ticks team rows
       off too — so the box has to follow whoever the record says finished it, or
       it offers a click the server will refuse. */
    const record = shared.assignments[w.id] || {};
    const credited = record.doneBy || '';
    const someoneElseFinished = done && !!me && (record.doneUid
      ? record.doneUid !== me.uid
      : !!credited && credited !== me.name);

    return {
      key: w.id, what: w.what, client: w.client, clientId: w.clientId, due: w.due, done,
      owner: w.owner,
      isMine: mine,
      canToggle: mine && !someoneElseFinished,
      finishedBy: credited,
      setBy: i % 2 === 0 ? 'Hamza' : 'Abdul Ahad',
      state: label,
      tone: done ? 'success'
        : (label === 'Late' || isLate(w.due)) ? 'danger'
        : label === 'Waiting on client' ? 'warning'
        : label === 'In progress' ? 'tint'
        : 'neutral',
      dueColor: isLate(w.due) ? 'var(--danger-500)' : 'rgba(20,33,58,.7)',
      strike: done ? 'line-through' : 'none',
      textColor: done ? 'rgba(20,33,58,.45)' : 'var(--ink-900)',
      requested: !!requested[w.id],
      attachments
    };
  });
}

/** The month a client is in, for filing an attachment against the right one. */
export function clientMonth(p, clientName) {
  const c = p.clients.find(x => x.name === clientName);
  return c ? monthNumber(c.month) : 1;
}

/** Client rows — read only; the office owns contacts, pricing and contracts. */
export function clientRows(p) {
  return p.clients.map(c => ({ name: c.name, month: c.month, next: c.next, ...progressFor(c) }));
}

/**
 * The timeline for one client. Month one runs the setup sequence once; every
 * month after that repeats the same recurring set.
 */
export function timelineFor(state, shared, p, clientIndex) {
  const c = p.clients[clientIndex] || p.clients[0];
  const { pct, count, segments } = progressFor(c);
  const firstMonth = monthNumber(c.month) <= 1;
  const stepList = firstMonth
    ? (STEP_SETS[p.id] || STEP_SETS.seo)
    : (RECUR_SETS[p.id] || RECUR_SETS.seo);
  const cut = Math.max(1, Math.round((pct / 100) * stepList.length));
  const accent = p.color;

  return {
    client: c,
    name: c.name + ' — ' + p.role,
    month: c.month,
    scope: c.next,
    phase: firstMonth ? 'Month one setup — runs once' : 'Monthly deliverables — repeats every month',
    pct, count, segments,
    steps: stepList.map((st, i) => ({
      label: st.label,
      when: st.when,
      whenColor: i === cut ? accent : 'rgba(20,33,58,.45)',
      icon: i < cut ? 'check-circle-2' : i === cut ? 'circle-dot' : 'circle',
      iconColor: i < cut ? 'var(--success-500)' : i === cut ? accent : 'rgba(20,33,58,.25)',
      fg: i <= cut ? 'var(--ink-900)' : 'rgba(20,33,58,.45)'
    })),
    files: filesForClient(shared, p, clientIndex)
  };
}

/** Files on this client's month, newest first.

    The bucket holds both directions now: what the team attached for the office,
    and what the office then delivered to the client. `delivered` is carried
    through so the screen can say which is which — before it did not, and an
    office delivery rendered inside a team member's card as something they had
    sent. */
export function filesForClient(shared, p, clientIndex) {
  const client = p.clients[clientIndex];
  const clientId = client ? clientIdFor(client.name) : null;
  const month = client ? monthNumber(client.month) : 1;

  const sent = filesFor(shared, clientId, month).map(f => ({
    name: f.name,
    meta: f.meta,
    delivered: isDelivered(f),
    icon: f.kind === 'Backlink sheet' ? 'table-2' : f.kind === 'Content' ? 'file-text' : 'file-check-2'
  }));

  /* The seed stands in for what was already with the office before today. */
  return sent.concat((FILE_SEED[p.id] || []).map(f => ({
    name: f.name, meta: f.meta, icon: f.icon || 'file-text'
  })));
}

/** Every project the person is on, one card each. */
export function projectCards(state, shared, p) {
  return p.clients.map((_, i) => timelineFor(state, shared, p, i));
}

/** Logged work, newest first. Entries live in the shared record so the office
    report builder reads exactly what the team logged. */
export function logRows(shared, p) {
  const me = personByTeamId(p.id);
  const mine = shared.workLog.filter(l => l.person === (me ? me.name : ''));
  return mine.concat(p.logs);
}

/** The three headline figures beside the greeting. */
export function figures(shared, p) {
  const rows = deliverablesOf(shared, p);
  const doneToday = rows.filter(w => w.track === 'today' && isDone(shared, w.id)).length;
  const late = rows.filter(w => !isDone(shared, w.id) && isLate(w.due)).length;
  return {
    doneToday,
    tiles: [
      { value: String(doneToday), label: 'Done today' },
      { value: p.stats[1].value, label: 'On time' },
      { value: String(late), label: 'Late' }
    ]
  };
}

/** The signed-in account chips in the top bar. */
export function accountChips(state) {
  return ACCOUNTS.map((a, i) => {
    const who = a.person === null
      ? { name: a.name, role: a.role, initials: 'NR', color: 'var(--ink-500)' }
      : PEOPLE[a.person];
    const selected = state.account === i;
    return {
      index: i,
      name: who.name,
      role: who.role,
      detail: selected ? ' · ' + who.role : '',
      selected,
      bg: selected ? 'rgba(255,255,255,.16)' : 'transparent',
      fg: selected ? '#ffffff' : 'rgba(255,255,255,.62)',
      /* Picking a role-less account signs in but lands on the empty state. */
      patch: a.person === null ? { account: i } : { account: i, who: a.person, tab: 'dash', projOpen: null }
    };
  });
}

/** Filename the office will see for a simulated drop of the chosen kind. */
export function placeholderFileName(kind) {
  switch (kind) {
    case 'Backlink sheet': return 'backlinks-aug-2026.xlsx';
    case 'Content': return 'blog-drafts-aug.docx';
    case 'Activity report': return 'activity-sheet-aug.pdf';
    case 'Monthly report': return 'month-report-aug.pdf';
    default: return 'screens-and-proofs.zip';
  }
}

export function iconForKind(kind) {
  if (kind === 'Backlink sheet') return 'table-2';
  if (kind === 'Content') return 'file-text';
  return 'file-check-2';
}
