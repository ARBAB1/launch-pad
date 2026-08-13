/* App state.
   The parts a person actually changes — what they ticked off, what they logged,
   what they sent to the office — survive a reload. Transient UI (open modals,
   half-typed drafts) does not. */

import { React } from './ui.js';

const KEY = 'launchpad.team.v1';

/* Only these keys are written to storage. The work itself lives in the shared
   record; what stays here is this person's own view of it. */
const PERSISTED = ['account', 'who', 'tab', 'filters', 'delivScope'];

export const INITIAL_STATE = {
  /* session */
  account: 0,          // index into ACCOUNTS
  who: 0,              // index into PEOPLE
  tab: 'dash',

  /* Per screen: { groupKey: value, …, q: 'text' }. See filters.js. */
  filters: {},
  /* 'mine' = work assigned to me; 'clients' = everything on my clients. */
  delivScope: 'mine',

  /* transient UI */
  projOpen: null,      // client index of the open project sheet
  logOpen: false,
  logTarget: '',       // what the entry is about, shown under the modal title
  logClient: '',       // which client the entry is filed against
  logDraft: '',
  uploadOpen: false,
  uploadTarget: '',
  uploadClient: '',
  uploadClientIndex: 0,
  uploadTaskKey: null,  // the deliverable this file is evidence for, if any
  uploadTaskName: '',
  uploadKind: 'Backlink sheet',
  uploadNote: '',
  dropped: '',
  requestSent: '',
  roleNotice: ''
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
    console.warn('Could not read saved state, starting fresh.', e);
    return INITIAL_STATE;
  }
}

function save(state) {
  try {
    const slice = {};
    for (const k of PERSISTED) slice[k] = state[k];
    window.localStorage.setItem(KEY, JSON.stringify(slice));
  } catch (e) {
    /* Private browsing, quota, or storage disabled — the app still works. */
    console.warn('Could not save state.', e);
  }
}

export function clearSaved() {
  try { window.localStorage.removeItem(KEY); } catch (e) { /* nothing to do */ }
}

/**
 * Whole-app state with a partial-merge setter, so callers write
 * `set({ tab: 'clients' })` or `set(prev => ({ ... }))` like the design does.
 */
export function useAppState() {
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
