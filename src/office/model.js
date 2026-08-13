/* Office derivations — state + seed data turned into the shapes each screen
   renders. No DOM, no side effects. */

import {
  PROJECT_ROWS, CLIENT_ROWS, CLIENT_DETAIL, FALLBACK_DETAIL, CONTACTS,
  PLAN_TEMPLATES, RECURRING_TEMPLATES, TASK_ROWS, RETAINERS, KPI_PERIODS,
  PROCESSES, SCREENS, LEAD_LIST, LEAD_DETAIL, CALL_SLOTS, UPSELL_STAGES
} from './data.js';
import { RED, AMBER, GREEN } from './theme.js';
import { allWork, personByName } from '../shared/work.js';
import { clientsWithHealth } from './metrics.js';
import { member, can } from './permissions.js';
import { isLate } from '../shared/deadline.js';

/* ------------------------------------------------- the live book of business
   Seed data is never mutated. Anything created in the app lives in state and is
   concatenated on read, so every screen sees new records the moment they exist. */

/* Everything that has ever existed, closed or not. Only the archive and the
   uniqueness checks want these — everything else wants the live book below. */
export const everyClient = (s) => CLIENT_ROWS.concat(s.newClients || []);
export const everyProject = (s) => PROJECT_ROWS.concat(s.newProjects || []);
export const everyRetainer = (s) => RETAINERS.concat(s.newRetainers || []);

export const closedClients = (s) => s.closedClients || {};
export const closedProjects = (s) => s.closedProjects || {};

/** A project's stable key. Projects have no id of their own, and the name is
    the one field that is unique per client and service. */
export const projectKey = (p) => (p.client || '?') + '::' + p.name;

export const clientClosed = (s, id) => !!closedClients(s)[id];
export const projectClosed = (s, p) =>
  !!closedProjects(s)[projectKey(p)] || clientClosed(s, p.client);

/* ------------------------------------------------- the live book of business
   Seed data is never mutated. Anything created in the app lives in state and is
   concatenated on read, so every screen sees new records the moment they exist.

   Closed clients and projects are filtered out here, in the accessor, rather
   than at each screen — the same trick `allTasks` uses for archived tasks. It
   is what keeps every count, metric, picker and total honest without thirty
   call sites having to remember. */

export const allClients = (s) => everyClient(s).filter(c => !clientClosed(s, c.id));
export const allProjects = (s) => everyProject(s).filter(p => !projectClosed(s, p));
export const allLeads = (s) => LEAD_LIST.concat(s.newLeads || []);

export function allRetainers(s) {
  const gone = closedClients(s);
  const names = {};
  everyClient(s).forEach(c => { if (gone[c.id]) names[c.name] = true; });
  return everyRetainer(s).filter(r => !names[r.client]);
}

export function leadDetailFor(s, id) {
  if (LEAD_DETAIL[id]) return LEAD_DETAIL[id];
  const made = (s.newLeads || []).find(l => l.id === id);
  if (made) return made.detail;
  return LEAD_DETAIL[allLeads(s)[0] ? allLeads(s)[0].id : 'delta'] || LEAD_DETAIL.delta;
}

/** Contacts come from the seed table, or from what was typed when created. */
export function contactFor(s, name) {
  if (CONTACTS[name]) return CONTACTS[name];
  const made = (s.newClients || []).find(c => c.name === name);
  return made && made.contact ? { who: made.contact, phone: '' } : {};
}

/* ------------------------------------------------------------ tasks
   The board is the shared work list — the same rows the team app shows each
   person — plus anything created here, with local edits laid on top. */

/** Turn a shared work row into the shape the office task table renders. */
function asTask(w) {
  const mine = w.owner === 'Abdul Ahad';
  const person = personByName(w.owner);
  return {
    id: w.id,
    mine,
    owner: mine ? '' : w.owner,
    initials: mine ? '' : (person ? person.initials : '??'),
    color: person ? person.color : 'var(--blue-600)',
    name: w.what,
    who: w.origin,
    project: w.project,
    due: w.due,
    status: w.state || 'Todo',
    tone: w.state === 'Review' ? 'amber' : w.state === 'Waiting on client' ? 'amber' : 'plain'
  };
}

/** Live tasks: shared work plus office additions, minus removals, with edits.
    `s.shared` is the shared record, composed onto office state in App.js. */
export function allTasks(s) {
  const edits = s.taskEdits || {};
  const removed = s.removed || {};
  const base = s.shared ? allWork(s.shared, [], removed).map(asTask) : [];
  return base
    .concat((s.extraTasks || []).filter(t => !removed[t.id]))
    .map(t => ({ ...t, ...(edits[t.id] || {}) }));
}

/** Done lives in the shared record, so a team tick shows here immediately. */
export function isTaskDone(s, t) {
  const a = s.shared && s.shared.assignments[t.id];
  if (a) return !!a.done;
  return !!s.done[t.id] || t.status === 'Done';
}

export function lateTaskCount(s) {
  return allTasks(s).filter(t =>
    !isTaskDone(s, t) && (isLate(t) || t.pri === 'Late')
  ).length;
}

/* ------------------------------------------------- generic record editing */

/** Any table row can be opened in the record editor; edits and removals are
    stored by "section:index" so the seed arrays stay untouched. */
export function recordRow(s, section, index, row) {
  const key = section + ':' + index;
  if (s.recordRemoved[key]) return null;
  return { ...row, ...(s.recordEdits[key] || {}) };
}

export function recordRows(s, section, rows) {
  return rows
    .map((row, i) => {
      const r = recordRow(s, section, i, row);
      return r ? { ...r, __index: i } : null;
    })
    .filter(Boolean);
}

/* ---------------------------------------------------------------- clients */

export const clientById = (s, id) => allClients(s).find(c => c.id === id);
export const clientName = (s, id) => (clientById(s, id) || {}).name || 'Client';

/** Which service template a client's work runs on. */
export function serviceFor(s, clientId) {
  const row = allProjects(s).find(p => p.client === clientId);
  if (row) return row.service;
  const c = clientById(s, clientId);
  const txt = ((c && c.services) || '').toLowerCase();
  if (/seo/.test(txt)) return 'SEO';
  if (/social/.test(txt)) return 'Social';
  if (/ppc/.test(txt)) return 'PPC';
  if (/logo|brand/.test(txt)) return 'Logo';
  if (/web/.test(txt)) return 'Website';
  return 'SEO';
}

/** Which month a client's project is currently in. */
export function startMonth(s, clientId) {
  const p = allProjects(s).find(x => x.client === clientId);
  const m = p && /month\s*(\d)/i.exec(String(p.sub));
  return m ? Number(m[1]) : 1;
}

/** Clients without hand-written history still get a real profile. */
export function deriveDetail(s, id, name) {
  const row = clientById(s, id);
  if (!row) return FALLBACK_DETAIL;
  const contact = contactFor(s, name);
  const deal = allRetainers(s).filter(r => r.client === name).sort((a, b) => a.daysLeft - b.daysLeft)[0];
  const projects = allProjects(s).filter(p => p.client === id);
  const prepaid = deal && /prepaid/.test(deal.term);

  const monthLine = n => {
    const p = projects[0];
    if (!p) return 'Nothing delivered yet.';
    if (n === 1) return 'Month 1 — questionnaire, keyword list, audit and the first backlink batch. ' + (deal ? 'Sold ' + deal.sold + ' on ' + deal.term.toLowerCase() + '.' : '');
    if (n === 2) return 'Month 2 — content and backlinks continue. Current status: ' + p.status + '.';
    return 'Month 3 — report and review call. Owner: ' + p.owner + '.';
  };

  return {
    mrr: row.mrr,
    health: row.health,
    healthColor: row.healthColor,
    contact: row.contact + ' ago',
    renews: deal ? deal.ends.replace(' 2026', '').replace(' 2027', '') : '—',
    upsellTitle: prepaid ? 'Upsell — after this term' : 'Upsell — worth a look',
    upsellBody: deal
      ? (prepaid
        ? name + ' is on ' + deal.term.toLowerCase() + ' worth ' + deal.total + ', ending ' + deal.ends + '. Line the next term up a month before it lapses.'
        : name + ' is on ' + deal.value + ' rolling. Offer six months upfront once the current month lands on time.')
      : 'No contract on file yet. Add the package and term from the client directory.',
    comms: [
      { title: contact.who ? 'Main contact — ' + contact.who : 'No contact on file', when: '', body: contact.phone ? contact.phone + ' · calls dial through OpenPhone and log here.' : 'Add a contact so calls and email thread into this profile.' },
      { title: 'Services availed', when: '', body: (projects.length ? projects.map(p => p.name.split('— ')[1] || p.service).join(', ') : row.services) + ' · managed by ' + row.owner + '.' },
      { title: 'Last contact', when: row.contact.toUpperCase() + ' ago', body: 'Connect Outlook to pull the full email history into this timeline.' }
    ],
    months: { 1: { summary: monthLine(1), files: [] }, 2: { summary: monthLine(2), files: [] }, 3: { summary: monthLine(3), files: [] } }
  };
}

export function detailFor(s) {
  const name = clientName(s, s.client);
  const base = (s.client && CLIENT_DETAIL[s.client]) || deriveDetail(s, s.client, name);

  /* The seed says how long it had been when the data was written. Anything
     recorded since is the truth, and it has to be the same truth Keeping in
     touch reads — a profile saying "9 days" beside a screen saying "today" is
     the sort of disagreement that makes people stop believing either. */
  const live = s.shared && s.shared.contact && s.shared.contact[s.client];
  if (!live) return base;
  return {
    ...base,
    contact: live.days === 0 ? 'Today' : live.days + (live.days === 1 ? ' day ago' : ' days ago')
  };
}

/* ---------------------------------------------------------------- upsells */

/** The upsell board, with anything raised from a completion sitting at the top
    of Identified — which is where a fresh opportunity belongs. */
export function upsellStages(s) {
  const raised = s.newUpsells || [];
  return UPSELL_STAGES.map((stage, i) =>
    i === 0 ? { ...stage, cards: raised.concat(stage.cards) } : stage);
}

/* ---------------------------------------------------------------- archive */

/** Why something was closed. The wording matters — "completed" and "cancelled"
    are the same absence of work but very different facts about the business,
    and the reports read them differently. */
export const CLOSE_REASONS = [
  { key: 'completed', label: 'Work completed', tone: 'green',
    hint: 'Everything bought was delivered. Nothing recurring left to run.' },
  { key: 'cancelled', label: 'Client cancelled', tone: 'red',
    hint: 'They stopped the retainer before it ran its course.' },
  { key: 'lost', label: 'Lost to someone else', tone: 'red',
    hint: 'They went elsewhere, or stopped answering entirely.' },
  { key: 'paused', label: 'Paused', tone: 'amber',
    hint: 'On hold and expected back. Kept out of the live numbers meanwhile.' }
];

export const reasonOf = (key) =>
  CLOSE_REASONS.find(r => r.key === key) || CLOSE_REASONS[0];

/** Every closed client and project as one list the archive can render. */
export function archiveRows(s) {
  const clients = closedClients(s);
  const projects = closedProjects(s);

  /* What they were worth is billing information, so it is only in the line for
     a role allowed to see money. */
  const money = can(s, 'billing');

  const rows = everyClient(s)
    .filter(c => clients[c.id])
    .map(c => ({
      kind: 'client', id: c.id, name: c.name,
      detail: c.services + (money ? ' · ' + c.mrr + '/mo when live' : ''),
      owner: c.owner, ...clients[c.id]
    }));

  everyProject(s).forEach(p => {
    const rec = projects[projectKey(p)];
    /* A project closed only because its client left is shown under the client,
       not twice. */
    if (!rec) return;
    rows.push({
      kind: 'project', id: projectKey(p), name: p.name,
      detail: p.sub, owner: p.owner, ...rec
    });
  });

  return rows.sort((a, b) => (b.at || 0) - (a.at || 0));
}

export const archiveCount = (s) =>
  Object.keys(closedClients(s)).length + Object.keys(closedProjects(s)).length;

/* ------------------------------------------------------------------ calls */

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-08-13" + "14:30" -> "Thu 13 Aug · 14:30", in the same shape as the
    suggested slots so nothing downstream has to know which kind it is. */
export function customSlotText(date, time) {
  if (!date || !time) return '';
  const parts = String(date).split('-').map(Number);
  const d = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
  if (isNaN(d.getTime())) return '';
  return DAY[d.getDay()] + ' ' + d.getDate() + ' ' + MONTH[d.getMonth()] + ' · ' + time;
}

export const isCustomSlot = (s) => s.callSlot === 'custom';

/** The chosen slot, whichever kind it is. Returns null when a custom slot has
    been picked but not filled in yet, which is what disables the book button. */
export function chosenSlot(s) {
  if (isCustomSlot(s)) {
    const when = customSlotText(s.callDate, s.callTime);
    return when ? { when, len: s.callLen || '30 min', note: 'Chosen by you', tag: 'Custom' } : null;
  }
  return CALL_SLOTS[s.callSlot] || CALL_SLOTS[0];
}

/* ------------------------------------------------------------------ plans */

export const monthKey = (clientId, month) => (clientId || 'none') + ':' + month;

/** The month plan: a saved one if edited, otherwise the right template. */
export function planFor(s, clientId, month) {
  const m = month || s.month;
  const key = monthKey(clientId, m);
  if (s.plans[key]) return s.plans[key];
  const svc = serviceFor(s, clientId);
  if (m > 1) return RECURRING_TEMPLATES[svc] || RECURRING_TEMPLATES.SEO;
  return PLAN_TEMPLATES[svc] || PLAN_TEMPLATES.SEO;
}

export function planProgress(steps) {
  if (!steps.length) return 0;
  return Math.round((steps.filter(x => x.done).length / steps.length) * 100);
}

export const isMonthClosed = (s, clientId, month) => !!s.closedMonths[monthKey(clientId, month)];

/* ---------------------------------------------------------------- reports */

export function kpiFor(s) {
  const k = KPI_PERIODS[s.period] || KPI_PERIODS['30 days'];
  const pct = Math.round((k.kept / k.committed) * 100);
  return {
    ...k,
    keptPct: pct + '%',
    keptColor: pct >= 80 ? GREEN : pct >= 65 ? AMBER : RED
  };
}

/* -------------------------------------------------------------- dashboard */

/** Projects still inside their first month, with the gate they are stuck on. */
export function monthOneRows(s) {
  return allProjects(s)
    .filter(p => /month\s*1\b/i.test(String(p.sub)))
    .map(p => {
      const waiting = /waiting/i.test(p.status);
      const pct = typeof p.health === 'number' ? p.health : 40;
      return {
        client: p.client,
        name: p.name,
        step: p.status,
        gate: waiting ? 'Gated' : 'Running',
        gateTone: waiting ? 'amber' : 'green',
        pct: pct + '%',
        barWidth: pct + '%',
        barColor: waiting ? AMBER : GREEN,
        days: p.due
      };
    });
}

export const SALES_BARS = [
  { label: 'Signed this month', value: '$4,200', pct: 21, color: GREEN },
  { label: 'In renewals', value: '$1,050', pct: 6, color: 'var(--blue-500)' },
  { label: 'Upsell pipeline', value: '$4,310', pct: 22, color: AMBER },
  { label: 'Front pipeline', value: '$11,800', pct: 59, color: 'var(--navy-600)' }
];

export const DELIVERY_BARS = [
  { name: 'SEO', done: 46, owed: 12 },
  { name: 'Social', done: 38, owed: 6 },
  { name: 'Website', done: 11, owed: 9 },
  { name: 'Logo', done: 7, owed: 3 },
  { name: 'PPC', done: 9, owed: 4 }
];

export function deliveryBars() {
  return DELIVERY_BARS.map(d => {
    const total = d.done + d.owed;
    const pct = Math.round((d.done / total) * 100);
    return {
      name: d.name,
      count: d.done + ' shipped',
      left: d.owed + ' owed',
      barWidth: pct + '%',
      barColor: pct >= 80 ? GREEN : pct >= 60 ? AMBER : RED
    };
  });
}

/** Distinct services across the project list, for the dashboard tab rail. */
export function serviceTabs(s) {
  const seen = [];
  allProjects(s).forEach(p => { if (seen.indexOf(p.service) === -1) seen.push(p.service); });
  return ['All'].concat(seen);
}

export function visibleProjects(s) {
  /* Index against the whole list, then narrow. Narrowing first would hand the
     record editor the position within the filtered view, so editing a row on
     any tab but "All" would write to a different project. */
  return recordRows(s, 'projects', allProjects(s))
    .filter(p => s.service === 'All' || p.service === s.service);
}

/** Project names for the task form and the ⌘K palette, newest first so
    something you just created is never pushed off the end of the list. */
export function projectOptions(s) {
  const seen = [];
  const add = (p) => {
    const label = p.name.split(' — ')[0];
    if (seen.indexOf(label) === -1) seen.push(label);
  };
  (s.newProjects || []).slice().reverse().forEach(add);
  PROJECT_ROWS.forEach(add);
  return seen;
}

/* --------------------------------------------------------------- processes */

export function processSteps(s) {
  const list = PROCESSES[s.process] || PROCESSES.SEO;
  return list.map(r => ({ n: r[0], name: r[1], owner: r[2], due: r[3], gate: r[4] }));
}

/* -------------------------------------------------------------- page chrome */

export function pageTitle(s) {
  const meta = SCREENS[s.screen] || ['', ''];
  if (s.screen === 'client') return clientName(s, s.client);
  return meta[0];
}

export function pageSubtitle(s) {
  const meta = SCREENS[s.screen] || ['', ''];
  /* The dashboard line is signed by whoever is actually looking at it. */
  if (s.screen === 'dashboard') return meta[1].replace('Abdul Ahad', member(s).name);
  if (s.screen === 'client') return 'Client profile · everything sent and every reply';
  if (s.screen === 'clients') {
    const rows = clientDirectory(s);
    const total = rows.reduce((n, c) => n + (parseInt(String(c.mrr).replace(/[^0-9]/g, ''), 10) || 0), 0);
    return rows.length + ' clients · $' + total.toLocaleString('en-US') + ' recurring';
  }
  return meta[1];
}

/* ---------------------------------------------------------------- directory */

/** The directory, after record edits/removals and live health. Narrowing is
    the filter bar's job — see filters.js. */
export function clientDirectory(s) {
  return clientsWithHealth(s, recordRows(s, 'clients', allClients(s)));
}

/* ------------------------------------------------------- pasted deliverables */

/** Read free text — pasted from an email or typed — into deliverable rows. */
export function parsePaste(text) {
  const owners = [['hamza', 'Hamza'], ['abdul', 'Abdul Ahad'], ['ahmed', 'Ahmed'], ['taha', 'Taha'],
    ['umaid', 'Umaid'], ['mohib', 'Mohib'], ['social', 'Mohib'], ['content', 'Ahmed'],
    ['seo', 'Ahmed'], ['dev', 'Taha'], ['design', 'Umaid']];

  const lines = String(text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);

  return lines.map(raw => {
    let line = raw.replace(/^[\s\-•*]+/, '').replace(/^\d+[.)]\s+/, '').trim();

    const qtyMatch = line.match(/^(\d+)\s*(x|×)?\s+/);
    const qty = qtyMatch ? qtyMatch[1] : '1';
    if (qtyMatch) line = line.slice(qtyMatch[0].length);

    const dueMatch = line.match(/\b(day\s*\d+|within\s+\d+\s*(?:h|hours|days))\b/i)
      || line.match(/\bby\s+([a-z0-9 ]{3,14})/i);

    const lower = line.toLowerCase();
    let owner = 'Unassigned';
    for (let i = 0; i < owners.length; i++) {
      if (lower.indexOf(owners[i][0]) !== -1) { owner = owners[i][1]; break; }
    }

    let name = line
      .replace(/\bby\s+day\s*\d+/ig, '')
      .replace(/\bday\s*\d+/ig, '')
      .replace(/\bwithin\s+\d+\s*(?:h|hours|days)\b/ig, '')
      .replace(/\b(abdul ahad|abdul|hamza|ahmed|taha|umaid|mohib|content team|seo team|dev team|design team|social team|developer|designer)\b/ig, '')
      .replace(/\s{2,}/g, ' ')
      .replace(/[\s,;·—–-]+$/g, '')
      .replace(/^[\s,;·—–-]+/g, '')
      .trim();
    if (!name) name = raw;

    return {
      name: name.charAt(0).toUpperCase() + name.slice(1),
      qty,
      due: dueMatch ? dueMatch[0].replace(/^by\s+/i, '').trim() : 'Not set',
      owner
    };
  });
}

/* --------------------------------------------------------------- creating
   The entity form hands over a name, contact, services, package, term and
   manager. These turn that into the records the rest of the app reads. */

/** A url-safe id that will not collide with a seed client. */
export function makeId(name, taken) {
  const base = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'client';
  let id = base;
  let n = 2;
  while (taken.indexOf(id) !== -1) { id = base + '-' + n; n += 1; }
  return id;
}

const monthlyFromPkg = (pkg) => {
  const m = /\$([\d,]+)/.exec(pkg || '');
  return m ? '$' + m[1] : '—';
};

/** The first project a new client gets, one per service they bought. */
export function makeProject(clientId, clientName, service, pkg, owner) {
  return {
    name: clientName + ' — ' + service.toLowerCase(),
    sub: 'Month 1 of 3 · ' + monthlyFromPkg(pkg) + '/mo · new',
    status: 'Waiting on questionnaire',
    statusColor: AMBER,
    health: '—',
    healthColor: 'Faint',
    due: 'Day 3',
    dueColor: AMBER,
    owner,
    service,
    client: clientId
  };
}

export function makeClient(id, form) {
  return {
    id,
    name: form.name.trim(),
    services: form.services.length ? form.services.join(', ') : '—',
    mrr: monthlyFromPkg(form.pkg),
    health: '—',
    healthColor: 'Faint',
    contact: '0d',
    contactColor: 'INK',
    owner: form.owner,
    contactName: (form.contact || '').trim(),
    created: true
  };
}

export function makeRetainer(form) {
  const monthly = monthlyFromPkg(form.pkg);
  const months = /12/.test(form.term) ? 12 : /6/.test(form.term) ? 6 : /3/.test(form.term) ? 3 : 1;
  const per = parseInt(monthly.replace(/[^0-9]/g, ''), 10) || 0;
  return {
    client: form.name.trim(),
    plan: (form.services.join(' + ') || 'Retainer'),
    sold: 'Today',
    term: form.term,
    value: monthly === '—' ? '—' : monthly + '/mo',
    total: '$' + (per * months).toLocaleString('en-US'),
    ends: 'in ' + months + ' month' + (months === 1 ? '' : 's'),
    daysLeft: months * 30,
    state: 'Healthy',
    tone: 'green'
  };
}

export function makeLead(id, form) {
  return {
    id,
    name: form.name.trim(),
    when: 'new',
    blurb: (form.services.join(', ') || 'Not qualified yet') + '. ' + form.pkg + '.',
    src: 'Added by hand · ' + form.owner.toLowerCase(),
    detail: {
      name: form.name.trim(),
      contact: (form.contact || '').trim() || 'No contact on file yet',
      value: monthlyFromPkg(form.pkg),
      fit: '—',
      source: 'Added by hand',
      owner: form.owner,
      quals: [
        ['Budget', form.pkg],
        ['Timeline', form.term],
        ['Decision maker', 'Not established yet'],
        ['Risk', 'Not qualified yet']
      ],
      suggestion: (form.services.join(' + ') || 'Package not chosen') + ' at ' + form.pkg + '.',
      intake: ['Added by hand — no intake form returned yet.']
    }
  };
}

/* ------------------------------------------------------------------- misc */

export const ZOOM = { Compact: 0.92, Comfortable: 1, Roomy: 1.08 };

export function initialsOf(name) {
  return String(name || '').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}
