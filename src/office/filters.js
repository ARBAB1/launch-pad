/* What each office screen can be narrowed by.

   The engine that turns these into rows, counts and bar props lives in
   shared/filtering.js and is used by the team app too. This file is only the
   office's declarations. */

import { OWNER_OPTIONS } from './data.js';
import { isTaskDone } from './model.js';
import {
  selection, activeCount, apply as applyDef, countFor as countForDef,
  filtering as filteringDef, isLateDue as isLate, isSoonDue as isSoon
} from '../shared/filtering.js';

export { selection, activeCount };

const lower = (v) => String(v == null ? '' : v).toLowerCase();

/* ------------------------------------------------------------ definitions */

export const FILTERS = {
  tasks: {
    search: ['name', 'project', 'owner', 'who'],
    searchLabel: 'Search tasks',
    groups: [
      {
        key: 'owner', label: 'Owner',
        options: ['Me'].concat(OWNER_OPTIONS.filter(o => o !== 'Abdul Ahad')),
        test: (t, v) => (t.mine ? 'Me' : t.owner) === v
      },
      {
        key: 'state', label: 'State',
        options: ['Open', 'Done', 'Late', 'Needs review', 'Waiting on client'],
        test: (t, v, s) => {
          const done = isTaskDone(s, t);
          if (v === 'Open') return !done;
          if (v === 'Done') return done;
          if (v === 'Late') return !done && isLate(t.due);
          if (v === 'Needs review') return !done && /review/i.test(t.status);
          if (v === 'Waiting on client') return /waiting on client/i.test(t.status);
          return true;
        }
      },
      {
        key: 'due', label: 'Deadline',
        options: ['Overdue', 'Due soon', 'Later'],
        test: (t, v) => {
          if (v === 'Overdue') return isLate(t.due);
          if (v === 'Due soon') return !isLate(t.due) && isSoon(t.due);
          return !isLate(t.due) && !isSoon(t.due);
        }
      }
    ]
  },

  projects: {
    search: ['name', 'sub', 'status', 'owner'],
    searchLabel: 'Search projects',
    groups: [
      {
        key: 'health', label: 'Health',
        options: ['At risk', 'Watch', 'Healthy'],
        test: (p, v) => {
          if (typeof p.health !== 'number') return v === 'Watch';
          if (v === 'At risk') return p.health < 50;
          if (v === 'Watch') return p.health >= 50 && p.health < 75;
          return p.health >= 75;
        }
      },
      {
        key: 'status', label: 'Status',
        options: ['Held up', 'Waiting on client', 'In production'],
        test: (p, v) => {
          if (v === 'Held up') return /held up/i.test(p.status);
          if (v === 'Waiting on client') return /waiting/i.test(p.status);
          return !/held up|waiting/i.test(p.status);
        }
      },
      {
        key: 'owner', label: 'Owner',
        options: OWNER_OPTIONS,
        test: (p, v) => p.owner === v
      },
      {
        key: 'due', label: 'Deadline',
        options: ['Overdue', 'Due soon'],
        test: (p, v) => v === 'Overdue' ? isLate(p.due) : isSoon(p.due)
      }
    ]
  },

  clients: {
    search: ['name', 'services', 'owner'],
    searchLabel: 'Search clients',
    groups: [
      {
        key: 'book', label: 'Book',
        options: ['Retainer', 'One-off'],
        test: (c, v) => v === 'Retainer' ? c.mrr !== '—' : c.mrr === '—'
      },
      {
        key: 'health', label: 'Health',
        options: ['At risk', 'Watch', 'Upsell ready'],
        test: (c, v) => {
          if (typeof c.health !== 'number') return false;
          if (v === 'At risk') return c.health < 50;
          if (v === 'Watch') return c.health >= 50 && c.health < 70;
          return c.health >= 70;
        }
      },
      {
        key: 'contact', label: 'Last contact',
        options: ['Gone quiet', 'Recent'],
        test: (c, v) => {
          const days = parseInt(String(c.contact).replace(/[^0-9]/g, ''), 10) || 0;
          return v === 'Gone quiet' ? days > 7 : days <= 7;
        }
      },
      { key: 'owner', label: 'Owner', options: OWNER_OPTIONS, test: (c, v) => c.owner === v }
    ]
  },

  leads: {
    search: ['name', 'blurb', 'src'],
    searchLabel: 'Search leads',
    groups: [
      {
        key: 'stage', label: 'Stage',
        options: ['New', 'Contacted', 'Qualified'],
        test: (l, v) => lower(l.src).indexOf(lower(v)) !== -1
          || (v === 'New' && !/contacted|qualified/i.test(l.src))
      },
      {
        key: 'owner', label: 'Owner',
        options: ['Abdul Ahad', 'Unassigned'],
        test: (l, v) => v === 'Unassigned'
          ? !/abdul/i.test(l.src)
          : lower(l.src).indexOf('abdul') !== -1
      }
    ]
  },

  invoices: {
    search: ['ref', 'client', 'what'],
    searchLabel: 'Search invoices',
    groups: [
      {
        key: 'state', label: 'Status',
        options: ['Paid', 'Scheduled', 'Overdue', 'In query'],
        test: (i, v) => {
          if (v === 'Paid') return i.tone === 'green';
          if (v === 'Overdue') return i.tone === 'red';
          if (v === 'In query') return i.tone === 'amber';
          return i.state === 'Scheduled';
        }
      }
    ]
  },

  retainers: {
    search: ['client', 'plan', 'term'],
    searchLabel: 'Search retainers',
    groups: [
      {
        key: 'state', label: 'Status',
        options: ['Expiring this month', 'Next month', 'Healthy'],
        test: (r, v) => r.state === v
      },
      {
        key: 'term', label: 'Term',
        options: ['Rolling', 'Prepaid', 'Fixed'],
        test: (r, v) => {
          if (v === 'Rolling') return /rolling/i.test(r.term);
          if (v === 'Prepaid') return /prepaid/i.test(r.term);
          return !/rolling|prepaid/i.test(r.term);
        }
      }
    ]
  },

  approvals: {
    search: ['what', 'client', 'from'],
    searchLabel: 'Search approvals',
    groups: [
      { key: 'kind', label: 'Kind', options: ['Approve', 'Review', 'Send'], test: (a, v) => a.kind === v },
      {
        key: 'from', label: 'From',
        options: ['Assistant', 'The team'],
        test: (a, v) => v === 'Assistant' ? a.from === 'Assistant' : a.from !== 'Assistant'
      },
      {
        key: 'wait', label: 'Waiting',
        options: ['Days', 'Hours'],
        test: (a, v) => v === 'Days' ? /day/i.test(a.waited) : !/day/i.test(a.waited)
      }
    ]
  },

  inbox: {
    search: ['client', 'who', 'preview', 'flag'],
    searchLabel: 'Search the inbox',
    groups: [
      {
        key: 'channel', label: 'Channel',
        options: ['Email', 'Calls', 'SMS'],
        test: (th, v) => lower(th.channel).indexOf(lower(v).replace('calls', 'call')) !== -1
      },
      {
        key: 'state', label: 'State',
        options: ['Needs a reply', 'Warm', 'Answered'],
        test: (th, v) => {
          if (v === 'Needs a reply') return th.tone === 'red' || th.tone === 'amber';
          if (v === 'Warm') return th.tone === 'green';
          return th.tone === 'plain';
        }
      }
    ]
  },

  reports: {
    search: [],
    groups: [
      {
        key: 'person', label: 'Person',
        options: OWNER_OPTIONS,
        test: (p, v) => p.name === v
      }
    ]
  }
};

/* --------------------------------------------------------------- applying */

export const apply = (s, screen, rows) => applyDef(s, screen, FILTERS[screen], rows);

export const countFor = (s, screen, rows, key, value) =>
  countForDef(s, FILTERS[screen], rows, key, value);

/**
 * Everything a screen needs to render its filter bar and its narrowed rows.
 *
 *   const f = filtering(state, actions, 'tasks', allRows);
 *   <FilterBar ...${f.bar} />  … then map over f.rows
 */
export const filtering = (state, actions, screen, rows) =>
  filteringDef(state, actions, screen, FILTERS[screen], rows);
