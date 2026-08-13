/* Figures worked out from the actual book, not typed in.

   Everything here reads the same shared work list the two apps run on, so a
   task ticked in the team app moves the reliability bar on the reports screen
   and the load bar on team load. Where a figure genuinely has no source in the
   app — revenue, historic turnaround — the seeded number is still used and is
   labelled as such on screen. */

import { KPI_PERIODS, HEALTH_RULES, CAPACITY_ROWS, INVOICE_ROWS } from './data.js';
import { allTasks, isTaskDone, allClients, allProjects, recordRows } from './model.js';
import { ROSTER } from '../shared/work.js';
import { RED, AMBER, GREEN, scoreColor } from './theme.js';
import { isLate } from '../shared/deadline.js';



/* ------------------------------------------------------------ reliability */

/**
 * Per-person counts.
 *
 * Reliability is measured against work that has been *decided* — finished, or
 * open and already past its date. Work that is open and not yet due counts
 * neither for nor against, which is the only way the figure means anything on a
 * board that still has most of the month ahead of it.
 */
export function peopleStats(s) {
  const tasks = allTasks(s);
  return ROSTER.map(person => {
    const mine = tasks.filter(t => (t.mine ? 'Abdul Ahad' : t.owner) === person.name);
    const done = mine.filter(t => isTaskDone(s, t));
    const late = mine.filter(t => !isTaskDone(s, t) && isLate(t));
    const onTime = done.filter(t => !isLate(t));

    const decided = onTime.length + late.length + (done.length - onTime.length);
    const pct = decided ? Math.round((onTime.length / decided) * 100) : null;

    return {
      name: person.name,
      role: person.role,
      assigned: mine.length,
      done: done.length,
      onTime: onTime.length,
      late: late.length,
      open: mine.length - done.length,
      decided,
      pct
    };
  }).filter(p => p.assigned > 0);
}

/**
 * The reports screen. Commitments, slippage and turnaround come from the board;
 * revenue and the historic averages stay seeded, because the app has no source
 * for them — the screen says which is which.
 */
export function reportKpi(s) {
  const seed = KPI_PERIODS[s.period] || KPI_PERIODS['30 days'];
  const people = peopleStats(s);

  const committed = people.reduce((n, p) => n + p.assigned, 0);
  const kept = people.reduce((n, p) => n + p.onTime, 0);
  const slipped = people.reduce((n, p) => n + p.late, 0);
  const decided = people.reduce((n, p) => n + p.decided, 0);
  const open = committed - people.reduce((n, p) => n + p.done, 0);
  const pct = decided ? Math.round((kept / decided) * 100) : null;

  return {
    live: true,
    committed,
    kept,
    slipped,
    decided,
    open,
    keptPct: pct === null ? '—' : pct + '%',
    keptColor: pct === null ? 'inherit' : pct >= 80 ? GREEN : pct >= 65 ? AMBER : RED,
    /* No timestamps are kept, so these two remain the seeded averages. */
    avgTurnaround: seed.avgTurnaround,
    clientWait: seed.clientWait,
    revenue: seed.revenue,
    target: seed.target,
    people: people.map(p => ({
      name: p.name,
      role: p.role,
      assigned: p.assigned,
      onTime: p.onTime,
      turnaround: (seed.people.find(x => x.name === p.name) || {}).turnaround || '—',
      bar: p.pct
    }))
  };
}

/* ---------------------------------------------------------------- capacity */

/** Load per person, from the work actually open against them. */
export function capacity(s) {
  const stats = peopleStats(s);
  const tasks = allTasks(s);

  return CAPACITY_ROWS.map(seed => {
    const p = stats.find(x => x.name === seed.name);
    const open = tasks.filter(t =>
      (t.mine ? 'Abdul Ahad' : t.owner) === seed.name && !isTaskDone(s, t));

    /* A working week is 40 hours; each open job is costed at four, which is the
       agency's own rule of thumb and keeps the number explainable. */
    const hours = open.length * 4;
    const load = Math.round((hours / 40) * 100);

    return {
      name: seed.name,
      role: seed.role,
      initials: seed.initials,
      color: seed.color,
      load,
      hours: hours + 'h of 40h',
      openCount: open.length,
      lateCount: p ? p.late : 0,
      items: open.slice(0, 3).map(t => t.name).join(', ') || 'Nothing open',
      verdict: load > 100 ? 'Over — move one job'
        : load >= 85 ? 'Full'
        : load >= 50 ? 'Room for one more'
        : 'Plenty of room'
    };
  }).sort((a, b) => b.load - a.load);
}

/* ------------------------------------------------------------------ health */

/** The scoring rules on the settings screen, applied. */
export const RULES = {
  late: -15,
  silent: -20,
  noCall: -10,
  reportApproved: 10,
  monthOnTime: 15
};

/**
 * A client's health, worked out rather than typed. Starts from the seeded
 * baseline — which stands for everything that happened before today — and then
 * applies the rules to what the app can actually see.
 */
export function health(s, client) {
  const base = typeof client.health === 'number' ? client.health : 70;
  const tasks = allTasks(s);
  const contact = (s.shared && s.shared.contact[client.id]) || null;

  const lateHere = tasks.filter(t =>
    !isTaskDone(s, t) && isLate(t) &&
    String(t.project || '').toLowerCase().indexOf(client.name.toLowerCase().split(' ')[0]) !== -1
  ).length;

  const silentDays = contact ? 0 : parseInt(String(client.contact).replace(/[^0-9]/g, ''), 10) || 0;

  const overdueInvoice = recordRows(s, 'invoices', INVOICE_ROWS)
    .some(i => i.client === client.name && i.tone === 'red');

  let score = base;
  const why = [];

  if (lateHere) { score += RULES.late * lateHere; why.push(lateHere + ' late deliverable' + (lateHere === 1 ? '' : 's')); }
  if (silentDays > 7) { score += RULES.silent; why.push('silent ' + silentDays + ' days'); }
  if (overdueInvoice) { score += RULES.late; why.push('an overdue invoice'); }
  if (contact) { score += 5; why.push('contact today'); }

  score = Math.max(0, Math.min(100, score));
  return { score, why, color: scoreColor(score), atRisk: score < 50 };
}

/** The client directory with health applied. */
export function clientsWithHealth(s, rows) {
  return rows.map(c => {
    if (typeof c.health !== 'number') return { ...c, healthLive: null };
    const h = health(s, c);
    return { ...c, health: h.score, healthColor: h.color, healthWhy: h.why, risk: h.atRisk, healthLive: h };
  });
}

/* -------------------------------------------------------------- dashboard */

/** Deliverables shipped against what is still owed, per service. */
export function deliveryByService(s) {
  const tasks = allTasks(s);
  const projects = allProjects(s);
  const serviceOf = (projectName) => {
    const p = projects.find(x => String(projectName || '').toLowerCase().indexOf(x.name.split(' — ')[0].toLowerCase()) !== -1);
    return p ? p.service : 'Other';
  };

  const byService = {};
  tasks.forEach(t => {
    const svc = serviceOf(t.project);
    const row = byService[svc] || (byService[svc] = { name: svc, done: 0, owed: 0 });
    if (isTaskDone(s, t)) row.done += 1; else row.owed += 1;
  });

  return Object.values(byService)
    .filter(r => r.done + r.owed > 0)
    .sort((a, b) => (b.done + b.owed) - (a.done + a.owed))
    .map(r => {
      const pct = Math.round((r.done / (r.done + r.owed)) * 100);
      return {
        name: r.name,
        count: r.done + ' shipped',
        left: r.owed + ' owed',
        barWidth: pct + '%',
        barColor: pct >= 80 ? GREEN : pct >= 60 ? AMBER : RED
      };
    });
}

/** Headline counts for the dashboard strip. */
export function dashboardCounts(s) {
  const tasks = allTasks(s);
  const clients = allClients(s);
  return {
    activeProjects: allProjects(s).length,
    waitingOnClient: tasks.filter(t => !isTaskDone(s, t) && /waiting on client/i.test(String(t.status))).length,
    late: tasks.filter(t => !isTaskDone(s, t) && isLate(t)).length,
    atRisk: clients.filter(c => typeof c.health === 'number' && health(s, c).atRisk).length
  };
}
