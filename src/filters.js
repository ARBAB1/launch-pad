/* What each team screen can be narrowed by.

   The engine is shared with the office (shared/filtering.js); this is only the
   team app's declarations.

   "My day" deliberately has no filters. It is meant to be the short list of
   what to do next — four or five things — and a filter rail on top of that
   would be furniture. Everything longer than a screenful gets one. */

import {
  selection, activeCount, apply as applyDef, countFor as countForDef,
  filtering as filteringDef, isLateDue as isLate, isSoonDue as isSoon
} from './shared/filtering.js';

export { selection, activeCount };

/** Distinct client names in the rows on screen, so the chips match reality. */
const clientsIn = (rows) => {
  const seen = [];
  rows.forEach(r => { if (r.client && seen.indexOf(r.client) === -1) seen.push(r.client); });
  return seen;
};

const monthOf = (label) => {
  const m = /month\s*(\d+)/i.exec(String(label || ''));
  return m ? Number(m[1]) : null;
};

export const FILTERS = {
  deliverables: {
    search: ['what', 'client', 'state'],
    searchLabel: 'Search your work',
    groups: [
      {
        key: 'state', label: 'State',
        options: ['To do', 'Done', 'Late', 'Waiting on client'],
        test: (d, v) => {
          if (v === 'To do') return !d.done;
          if (v === 'Done') return d.done;
          if (v === 'Late') return !d.done && isLate(d.due);
          return /waiting on client/i.test(d.state);
        }
      },
      {
        key: 'due', label: 'Deadline',
        options: ['Overdue', 'Due soon', 'Later'],
        test: (d, v) => {
          if (v === 'Overdue') return isLate(d.due);
          if (v === 'Due soon') return !isLate(d.due) && isSoon(d.due);
          return !isLate(d.due) && !isSoon(d.due);
        }
      },
      { key: 'client', label: 'Client', options: clientsIn, test: (d, v) => d.client === v }
    ]
  },

  projects: {
    search: ['name', 'scope', 'month'],
    searchLabel: 'Search projects',
    groups: [
      {
        key: 'month', label: 'Month',
        options: ['Month one', 'Later months'],
        test: (p, v) => {
          const n = monthOf(p.month);
          return v === 'Month one' ? (n === null || n <= 1) : n > 1;
        }
      },
      {
        key: 'progress', label: 'Progress',
        options: ['Just started', 'Underway', 'Nearly done'],
        test: (p, v) => {
          const pct = p.pct || 0;
          if (v === 'Just started') return pct < 40;
          if (v === 'Underway') return pct >= 40 && pct < 70;
          return pct >= 70;
        }
      }
    ]
  },

  clients: {
    search: ['name', 'next', 'month'],
    searchLabel: 'Search clients',
    groups: [
      {
        key: 'month', label: 'Month',
        options: ['Month one', 'Later months'],
        test: (c, v) => {
          const n = monthOf(c.month);
          return v === 'Month one' ? (n === null || n <= 1) : n > 1;
        }
      },
      {
        key: 'progress', label: 'Progress',
        options: ['Behind', 'Underway', 'Nearly done'],
        test: (c, v) => {
          const pct = c.pct || 0;
          if (v === 'Behind') return pct < 40;
          if (v === 'Underway') return pct >= 40 && pct < 70;
          return pct >= 70;
        }
      }
    ]
  }
};

export const apply = (s, screen, rows) => applyDef(s, screen, FILTERS[screen], rows);

export const countFor = (s, screen, rows, key, value) =>
  countForDef(s, FILTERS[screen], rows, key, value);

export const filtering = (state, actions, screen, rows) =>
  filteringDef(state, actions, screen, FILTERS[screen], rows);
