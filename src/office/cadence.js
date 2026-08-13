/* Staying in touch — how long since you last spoke to each client, and who is
   owed a call now.

   The point of this is not scheduling. It is that a client who has not heard a
   human voice in three weeks is a client who is quietly deciding to leave, and
   nobody notices until the cancellation email. Two calls a month, every month,
   is what stops that — one to check in and build the relationship, one to walk
   them through what they got.

   Everything here is derived. There is no separate calendar to keep in sync: a
   booked call, a logged call or any contact from the team resets the clock. */

import { allClients, clientById, allRetainers } from './model.js';

/* Two calls a month is the target: about a fortnight apart. `gap` is when a
   silence stops being normal and starts being a problem — deliberately a little
   under half the month, so it fires while there is still time to fix it. */
export const DEFAULTS = { perMonth: 2, gap: 14, urgent: 21 };

export const settings = (s) => ({ ...DEFAULTS, ...(s.cadence || {}) });

/** The two calls a month, and what each one is for. */
export const SLOTS = [
  {
    key: 'checkin',
    label: 'Check-in',
    purpose: 'Recover a quiet client',
    why: 'No agenda. Ask how they are, what has changed on their side, and what is coming up.',
    blurb: 'builds the relationship'
  },
  {
    key: 'review',
    label: 'Monthly review',
    purpose: 'Monthly review',
    why: 'Walk them through the report: what shipped, what the numbers did, what is next.',
    blurb: 'walks them through the report'
  }
];

export const slotOf = (key) => SLOTS.find(x => x.key === key) || SLOTS[0];

const digits = (text) => parseInt(String(text || '').replace(/[^0-9]/g, ''), 10) || 0;
const plural = (n) => n + (n === 1 ? ' day' : ' days');

/** Calls already recorded against a client, newest intent first. */
function callsFor(s, name) {
  return (s.bookedCalls || []).filter(c => c.client === name);
}

/**
 * Days since anyone last spoke to this client.
 *
 * The seed `contact` field is the baseline. Anything that has happened since —
 * the team logging contact into the shared record, or a call booked or dialled
 * here — resets it, because all three mean a real conversation happened.
 */
export function daysSince(s, client) {
  const shared = (s.shared && s.shared.contact && s.shared.contact[client.id]) || null;
  if (shared) return shared.days || 0;
  /* A call booked for today or dialled now counts; one booked for next Tuesday
     has not happened yet, so it must not reset the clock. */
  const spokeToday = callsFor(s, client.name).some(c => /today|now/i.test(c.slot || ''));
  if (spokeToday) return 0;
  return digits(client.contact);
}

/** Calls on the books for this client that have not happened yet. */
export function plannedFor(s, client) {
  return callsFor(s, client.name).filter(c => !/today|now/i.test(c.slot || ''));
}

/**
 * One client's standing: how long it has been, which of the two calls is owed,
 * and how loudly to say so.
 *
 * `state` is one of 'ok' | 'due' | 'overdue' — deliberately three, not two. A
 * client at 15 days is not an emergency, and colouring them the same red as one
 * at 30 makes the whole list easy to ignore.
 */
export function standing(s, client) {
  const cfg = settings(s);
  const days = daysSince(s, client);
  const planned = plannedFor(s, client);

  /* Which call is owed. A renewal inside the fortnight makes it the review one
     regardless of where the month sits — that is the conversation that decides
     whether they stay. */
  const deal = allRetainers(s).filter(r => r.client === client.name)
    .sort((a, b) => a.daysLeft - b.daysLeft)[0];
  const renewingSoon = !!(deal && deal.daysLeft >= 0 && deal.daysLeft <= cfg.gap);
  const slot = renewingSoon || days >= cfg.urgent ? slotOf('review') : slotOf('checkin');

  let state = 'ok';
  if (days >= cfg.urgent) state = 'overdue';
  else if (days >= cfg.gap) state = 'due';

  /* Something already in the diary answers the question, unless the silence has
     gone past the point where a future date is good enough. */
  if (planned.length && state !== 'overdue') state = 'ok';

  return {
    id: client.id,
    name: client.name,
    owner: client.owner,
    days,
    state,
    slot,
    planned,
    renewingSoon,
    renews: deal ? deal.ends : null,
    note: state === 'overdue'
      ? plural(days) + ' with no contact'
      : state === 'due'
        ? plural(days) + ' — time for a call'
        : planned.length
          ? 'Booked · ' + planned[planned.length - 1].slot
          : days === 0 ? 'Spoke today' : 'Spoke ' + plural(days) + ' ago'
  };
}

/** Every live client, the ones who need a call first. */
export function board(s) {
  const order = { overdue: 0, due: 1, ok: 2 };
  return allClients(s)
    .map(c => standing(s, c))
    .sort((a, b) => (order[a.state] - order[b.state]) || (b.days - a.days));
}

/** Just the ones owed a call. This is what the reminder is. */
export const owed = (s) => board(s).filter(r => r.state !== 'ok');

/**
 * What the cadence actually costs, so the target can be sanity-checked against
 * the size of the book. The worry with "two calls a month each" is that it
 * quietly becomes a full-time job as clients are added; this says so in weeks
 * rather than leaving it to be discovered.
 */
export function workload(s) {
  const cfg = settings(s);
  const clients = allClients(s).length;
  const perMonth = clients * cfg.perMonth;
  const perWeek = perMonth / 4.33;
  return {
    clients,
    perMonth,
    perWeek: Math.round(perWeek * 10) / 10,
    /* Half an hour a call plus the same again in notes and follow-up. */
    hoursPerWeek: Math.round(perWeek * 1 * 10) / 10,
    heavy: perWeek > 10
  };
}

/** The one-line reminder, or null when nobody is owed anything. */
export function reminder(s) {
  const rows = owed(s);
  if (!rows.length) return null;
  const worst = rows[0];
  const rest = rows.length - 1;
  return {
    count: rows.length,
    urgent: rows.filter(r => r.state === 'overdue').length,
    text: worst.name + ' has not heard from you in ' + worst.days + ' days'
      + (rest ? ', and ' + rest + ' other' + (rest === 1 ? '' : 's') + ' are due a call' : '')
      + '.'
  };
}
