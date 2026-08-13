/* Office state.
   Anything the office actually changes — tasks, plans, closed months, edits,
   goals, keys, theme — survives a reload. Open modals and drafts do not. */

import { React } from '../ui.js';
import { SEED_ARCHIVE, SEED_GOALS, SEED_DELIVERABLES } from './data.js';
import { OPENROUTER_KEY, OPENROUTER_BASE_URL, OPENROUTER_MODEL } from './ai.local.js';

const KEY = 'launchpad.office.v1';

const PERSISTED = [
  'screen', 'client', 'month', 'service', 'mode', 'accent', 'aiOpen', 'density',
  'taskTab', 'done', 'extraTasks', 'taskEdits', 'removed', 'archived',
  'plans', 'closedMonths', 'goals', 'deliverables',
  'recordEdits', 'recordRemoved', 'skipped', 'projSkipped', 'stage',
  'apiKeys', 'apiUrls', 'apiBase', 'apiModel',
  'toggles', 'routerRules', 'askAnswered', 'bookedCalls', 'logEntries',
  'approvalsCleared', 'filters', 'savedViews',
  'process', 'settingsTab', 'period', 'lead', 'questionnaire',
  /* created records, and the ones that have been closed off */
  'newClients', 'newProjects', 'newRetainers', 'newLeads', 'lostLeads',
  'closedClients', 'closedProjects', 'archiveTab', 'upsellDismissed', 'newUpsells',
  'approvalDone',
  'cadence',
  /* who is signed in, and what each role may do */
  'actingAs', 'permissions',
  /* resolved one-off states */
  'channelState', 'emailResolved', 'proposalSent', 'intakeNote', 'reportSent'
];

export const INITIAL_STATE = {
  /* where you are */
  screen: 'dashboard',
  client: null,
  month: 3,
  service: 'All',
  lead: 'delta',
  process: 'SEO',
  settingsTab: 'Team and permissions',
  period: '30 days',
  taskTab: 'mine',

  /* appearance */
  mode: 'light',
  accent: 0,
  density: 'Comfortable',
  aiOpen: true,
  themeOpen: false,
  notifOpen: false,
  filtersOpen: false,

  /* the book of work */
  done: {},
  extraTasks: [],
  taskEdits: {},
  removed: {},
  archived: SEED_ARCHIVE,
  plans: {},
  closedMonths: {
    'meridian:1': { closedOn: '31 May', note: 'Report sent, review call done' },
    'meridian:2': { closedOn: '30 Jun', note: 'Report sent' }
  },
  recordEdits: {},
  recordRemoved: {},
  skipped: {},
  projSkipped: {},
  stage: 2,
  goals: SEED_GOALS,
  deliverables: SEED_DELIVERABLES,
  questionnaire: false,
  logEntries: [],
  askAnswered: {},
  bookedCalls: [],
  apiKeys: { or1: OPENROUTER_KEY, or2: '', or3: '', own: '' },
  apiUrls: {},                // per-slot override of the base URL
  apiBase: OPENROUTER_BASE_URL,
  apiModel: OPENROUTER_MODEL,
  toggles: [true, true, true, false],
  routerRules: null,          // null = the defaults in data.js
  approvalsCleared: {},
  /* Per screen: { groupKey: value, …, q: 'text' }. See filters.js. */
  filters: {},
  savedViews: [],

  /* records created in the app; seed data is never mutated */
  newClients: [],
  newProjects: [],
  newRetainers: [],
  newLeads: [],
  lostLeads: {},

  /* how often clients should hear from you; empty means the defaults */
  cadence: {},

  /* email-matched approvals already answered, so the same reply stops asking */
  approvalDone: {},

  /* the archive: id -> {reason, note, when, at, by} */
  closedClients: {},
  closedProjects: {},
  closeForm: null,
  archiveTab: 'all',

  /* upsells raised from a completion, and the prompts already answered */
  newUpsells: [],
  upsellDismissed: {},
  upsellOffer: null,

  /* who is signed in, and the live permission matrix (empty = the seeded one) */
  actingAs: 'Abdul Ahad',
  permissions: {},

  /* one-off things that resolve */
  channelState: {},
  emailResolved: {},
  proposalSent: '',
  intakeNote: '',
  reportSent: '',

  /* transient */
  planDraft: '',
  planDate: '11 Aug',
  goalDraft: '',
  pasteText: '',
  parsed: null,
  recordForm: null,
  taskForm: null,
  entityForm: null,
  cmdOpen: false,
  callOpen: false,
  callClient: '',
  callSlot: 1,          /* an index into CALL_SLOTS, or 'custom' */
  callDate: '',
  callTime: '',
  callLen: '30 min',
  callPurpose: 'Monthly review'
};

function load() {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return INITIAL_STATE;
    const saved = JSON.parse(raw);
    const next = { ...INITIAL_STATE };
    for (const k of PERSISTED) {
      if (Object.prototype.hasOwnProperty.call(saved, k)) next[k] = saved[k];
    }
    return next;
  } catch (e) {
    console.warn('Could not read saved office state, starting fresh.', e);
    return INITIAL_STATE;
  }
}

function save(state) {
  try {
    const slice = {};
    for (const k of PERSISTED) slice[k] = state[k];
    window.localStorage.setItem(KEY, JSON.stringify(slice));
  } catch (e) {
    console.warn('Could not save office state.', e);
  }
}

export function useOfficeState() {
  const [state, setState] = React.useState(load);

  const set = React.useCallback((patch) => {
    setState(prev => {
      const delta = typeof patch === 'function' ? patch(prev) : patch;
      return delta ? { ...prev, ...delta } : prev;
    });
  }, []);

  React.useEffect(() => { save(state); }, [state]);

  return [state, set];
}
