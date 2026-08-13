/* Office root. Owns every action the office can take; the screens below are
   presentational and read from model.js. */

import { React, html } from '../ui.js';
import { themeTokens, ACCENTS } from './theme.js';
import { useOfficeState } from './store.js';
import {
  allTasks, planFor, monthKey, serviceFor, initialsOf, parsePaste, ZOOM,
  allClients, allLeads, makeId, makeClient, makeProject, makeRetainer, makeLead,
  chosenSlot, reasonOf, everyClient, clientName
} from './model.js';
import { upsellOffer, offerKey, offerCard } from './upsell.js';
import { dueLabel, defaultDue } from '../shared/deadline.js';
import { ROUTER_RULES, TEAM } from './data.js';
import { can, member, deniedNote, matrixValue, screenCapability, canOpenOffice } from './permissions.js';
import { useSharedState } from '../shared/store.js';
import { toggleWork, settleMove, openMoves, trail, noteContact, sendFile,
  releaseFile, notify } from '../shared/actions.js';
import { SEED_WORK, clientIdFor, uidFor } from '../shared/work.js';

/* Ids that belong to the shared work list rather than to the office alone. */
const SHARED_IDS = new Set(SEED_WORK.map(w => w.id));

import { Nav } from './shell/Nav.js';
import { Header, ThemePanel, NotifPanel, FiltersPanel } from './shell/Header.js';
import { Rail } from './shell/Rail.js';
import { NoAccess } from './shell/NoAccess.js';

import { Dashboard } from './screens/Dashboard.js';
import { Clients, ClientDetail } from './screens/Clients.js';
import { Sales } from './screens/Sales.js';
import { Tasks } from './screens/Tasks.js';
import { Capacity, Invoices, Approvals, Retainers } from './screens/Ops.js';
import { Inbox } from './screens/Inbox.js';
import { Project } from './screens/Project.js';
import { Leads, Proposal } from './screens/Leads.js';
import { Intake, Builder, Calendar, Activity, Onboarding } from './screens/Docs.js';
import { Archive } from './screens/Archive.js';
import { Keeping } from './screens/Keeping.js';
import { Processes } from './screens/Processes.js';
import { Reports } from './screens/Reports.js';
import { Settings } from './screens/Settings.js';

import { RecordModal, TaskModal, EntityModal, CallModal, CommandModal,
  CloseModal, UpsellModal } from './modals.js';

export function OfficeApp({ session, policy }) {
  const [local, set] = useOfficeState();
  const [shared, setShared] = useSharedState();

  /* The shared record rides along on the state object, so every screen and
     derivation can read `state.shared` without it being threaded through by
     hand — and without it ever being written to the office's own storage. */
  /* The session is who you are; `actingAs` is only a preview an admin may turn
     on, and permissions.js narrows against the real role rather than replacing
     it. Both ride on state so no screen has to be threaded a new prop. */
  const state = React.useMemo(
    () => ({ ...local, shared, session, policy }),
    [local, shared, session, policy]
  );

  const t = React.useMemo(
    () => themeTokens(state.mode, ACCENTS[state.accent] || ACCENTS[0]),
    [local.mode, local.accent]
  );

  /* ------------------------------------------------------------ logging */

  /** Everything that changes a record is written to the activity trail, against
      whoever is signed in. */
  const logIt = React.useCallback((text) => {
    const stamp = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    set(prev => {
      const me = member(prev);
      return {
        logEntries: [{ who: me.initials, color: me.color, text, when: stamp }].concat(prev.logEntries)
      };
    });
  }, [set]);

  /* ---------------------------------------------------------- navigation */

  const go = React.useCallback((screen, client) => {
    set({
      screen,
      client: client !== undefined ? client : null,
      cmdOpen: false,
      notifOpen: false,
      filtersOpen: false,
      themeOpen: false
    });
  }, [set]);

  const openClient = React.useCallback((id) => {
    set({ screen: 'client', client: id, month: 3, parsed: null, pasteText: '' });
  }, [set]);

  /** Put an upsell in front of whoever just finished the work. Silent for a
      role that cannot act on it, and silent if this completion was already
      answered — a prompt that returns on every reload is one people learn to
      dismiss without reading. Declared here because two very different
      completions call it. */
  const offerUpsell = React.useCallback((clientId, context) => {
    if (!clientId || !can(state, 'upsell')) return;
    if (state.upsellDismissed[offerKey(clientId, context)]) return;
    const offer = upsellOffer(state, clientId, context);
    if (offer) set({ upsellOffer: offer });
  }, [state, set]);

  /** Tell somebody work has landed on them. Work assigned in silence is work
      that waits until the owner next opens the app, which is the difference
      between a deadline being tight and a deadline being missed. */
  const tellOwner = React.useCallback((owner, what, dueAt, by) => {
    if (!owner) return;
    notify(setShared, {
      toUid: uidFor(owner), to: owner,
      kind: 'assigned',
      text: by + ' has given you “' + what + '”',
      detail: dueAt ? 'Due ' + dueLabel({ dueAt }).toLowerCase() : 'No deadline set'
    });
  }, [setShared]);

  /* ---------------------------------------------------------------- tasks */

  /** Shared work is ticked in the shared record so the owner sees it in their
      own app; office-only additions stay local. */
  const toggleTask = React.useCallback((id) => {
    const isShared = !!(shared.assignments[id]) || SHARED_IDS.has(id);
    if (isShared) {
      const who = member(local).name;
      toggleWork(setShared, id, who, uidFor(who));
      return;
    }
    set(prev => ({ done: { ...prev.done, [id]: !prev.done[id] } }));
  }, [shared, setShared, local, set]);

  const openTaskForm = React.useCallback((id) => {
    if (!id) {
      set(prev => ({
        taskForm: {
          id: null, name: '', owner: 'Ahmed', project: 'Halcyon Dental',
          dueAt: defaultDue(), pri: 'Normal', mine: prev.taskTab === 'mine'
        },
        cmdOpen: false
      }));
      return;
    }
    set(prev => {
      const task = allTasks(prev).find(x => x.id === id);
      if (!task) return { taskForm: null };
      return {
        taskForm: {
          id, name: task.name, owner: task.owner || 'Ahmed', project: task.project,
          dueAt: task.dueAt || '', due: task.due,
          pri: task.pri || 'Normal', mine: !!task.mine
        }
      };
    });
  }, [set]);

  const setTaskField = React.useCallback((k, v) => {
    set(prev => ({ taskForm: { ...prev.taskForm, [k]: v } }));
  }, [set]);

  /* Log lines are built from the current render's state, never from inside a
     state updater — updaters must stay pure and do not run synchronously. */
  const saveTaskForm = React.useCallback(() => {
    const f = state.taskForm;
    if (!f || !f.name.trim()) { set({ taskForm: null }); return; }
    const init = f.mine ? 'AA' : initialsOf(f.owner);
    const who = f.mine ? 'mine' : f.owner;

    if (f.id) {
      set(prev => ({
        taskForm: null,
        taskEdits: {
          ...prev.taskEdits,
          [f.id]: {
            name: f.name, mine: f.mine, owner: f.mine ? '' : f.owner,
            project: f.project, dueAt: f.dueAt, due: dueLabel({ dueAt: f.dueAt }) || f.due,
            pri: f.pri, initials: f.mine ? '' : init
          }
        }
      }));
      logIt('Edited task — ' + f.name + ' · ' + who + ' · due ' + dueLabel({ dueAt: f.dueAt }));
      return;
    }

    set(prev => ({
      taskForm: null,
      taskTab: f.mine ? 'mine' : 'team',
      extraTasks: prev.extraTasks.concat([{
        id: 'x' + prev.extraTasks.length + '-' + prev.extraTasks.reduce((n, x) => n + x.name.length, 0),
        mine: f.mine, owner: f.mine ? '' : f.owner, initials: f.mine ? '' : init,
        color: 'var(--blue-600)', name: f.name, project: f.project,
        dueAt: f.dueAt, due: dueLabel({ dueAt: f.dueAt }), pri: f.pri,
        who: f.mine ? 'Added by me · just now' : 'Assigned by me · just now',
        status: 'Not started', tone: 'plain'
      }])
    }));
    logIt('Added task — ' + f.name + ' · ' + who + ' · due ' + dueLabel({ dueAt: f.dueAt }));

    /* Assigned work is only assigned once the person knows about it. */
    if (!f.mine) tellOwner(f.owner, f.name, f.dueAt, member(state).name);
  }, [state, set, logIt, tellOwner]);

  const deleteTask = React.useCallback(() => {
    const f = state.taskForm;
    if (!f || !f.id) { set({ taskForm: null }); return; }
    const row = allTasks(state).find(x => x.id === f.id) || {};
    const name = row.name || f.name;

    set(prev => ({
      taskForm: null,
      extraTasks: prev.extraTasks.filter(x => x.id !== f.id),
      removed: { ...prev.removed, [f.id]: true },
      archived: [{
        id: f.id, week: 'This week', name,
        owner: row.mine ? 'Me' : (row.owner || 'Me'), project: row.project || f.project,
        closed: 'Today', how: 'Removed'
      }].concat(prev.archived)
    }));
    logIt('Removed task to archive — ' + name);
  }, [state, set, logIt]);

  const archiveDone = React.useCallback(() => {
    const done = allTasks(state).filter(x => state.done[x.id] || x.status === 'Done');
    if (!done.length) return;

    set(prev => {
      const removed = { ...prev.removed };
      done.forEach(x => { removed[x.id] = true; });
      return {
        removed,
        extraTasks: prev.extraTasks.filter(x => !removed[x.id]),
        archived: done.map(x => ({
          id: x.id, week: 'This week', name: x.name,
          owner: x.mine ? 'Me' : (x.owner || 'Me'), project: x.project,
          closed: 'Today', how: 'Completed'
        })).concat(prev.archived)
      };
    });
    logIt('Archived ' + done.length + ' completed task' + (done.length === 1 ? '' : 's'));
  }, [state, set, logIt]);

  const restoreTask = React.useCallback((id) => {
    const row = state.archived.find(a => a.id === id);
    if (!row) return;
    /* A seed task only needs unremoving; anything else has to be rebuilt. */
    const isSeed = allTasks({ ...state, removed: {} }).some(x => x.id === id);

    set(prev => {
      const removed = { ...prev.removed };
      delete removed[id];
      const done = { ...prev.done };
      delete done[id];
      return {
        removed,
        done,
        archived: prev.archived.filter(a => a.id !== id),
        extraTasks: isSeed ? prev.extraTasks : prev.extraTasks.concat([{
          id, mine: row.owner === 'Me', owner: row.owner === 'Me' ? '' : row.owner,
          initials: row.owner === 'Me' ? '' : initialsOf(row.owner),
          color: 'var(--blue-600)', name: row.name, project: row.project, due: 'This week',
          who: 'Restored from archive', status: 'Not started', tone: 'plain'
        }])
      };
    });
    logIt('Restored from archive — ' + row.name);
  }, [state, set, logIt]);

  /* --------------------------------------------------------------- records */

  const openRecord = React.useCallback((section, index, title, fields) => {
    set({ recordForm: { section, index, title, fields, values: fields.map(f => f.value) } });
  }, [set]);

  const setRecordValue = React.useCallback((i, v) => {
    set(prev => {
      const values = prev.recordForm.values.slice();
      values[i] = v;
      return { recordForm: { ...prev.recordForm, values } };
    });
  }, [set]);

  const saveRecord = React.useCallback(() => {
    const f = state.recordForm;
    if (!f) return;
    const patch = {};
    f.fields.forEach((fl, i) => { patch[fl.key] = f.values[i]; });

    set(prev => ({
      recordForm: null,
      recordEdits: { ...prev.recordEdits, [f.section + ':' + f.index]: patch }
    }));
    logIt('Edited ' + f.section + ' — ' + (patch[f.fields[0].key] || f.title));
  }, [state.recordForm, set, logIt]);

  const removeRecord = React.useCallback(() => {
    const f = state.recordForm;
    if (!f) return;
    set(prev => ({
      recordForm: null,
      recordRemoved: { ...prev.recordRemoved, [f.section + ':' + f.index]: true }
    }));
    logIt('Removed from ' + f.section + ' — ' + f.title);
  }, [state.recordForm, set, logIt]);

  /* ----------------------------------------------------------------- plans */

  const setPlan = React.useCallback((clientId, next) => {
    set(prev => {
      const key = monthKey(clientId, prev.month);
      const plans = { ...prev.plans };
      if (next === null) delete plans[key]; else plans[key] = next;
      return { plans };
    });
  }, [set]);

  const togglePlanStep = React.useCallback((clientId, i) => {
    set(prev => {
      const steps = planFor(prev, clientId).map((s, n) => n === i ? { ...s, done: !s.done } : s);
      return { plans: { ...prev.plans, [monthKey(clientId, prev.month)]: steps } };
    });
  }, [set]);

  const removePlanStep = React.useCallback((clientId, i) => {
    set(prev => {
      const steps = planFor(prev, clientId).filter((_, n) => n !== i);
      return { plans: { ...prev.plans, [monthKey(clientId, prev.month)]: steps } };
    });
  }, [set]);

  const addPlanStep = React.useCallback((clientId) => {
    const text = (state.planDraft || '').trim();
    if (!text) return;
    set(prev => {
      const steps = planFor(prev, clientId).concat([{ text, date: prev.planDate || 'No date', done: false }]);
      return { planDraft: '', plans: { ...prev.plans, [monthKey(clientId, prev.month)]: steps } };
    });
    logIt('Added plan step — ' + text);
  }, [state.planDraft, set, logIt]);

  const resetPlan = React.useCallback((clientId) => {
    setPlan(clientId, null);
    logIt('Rebuilt the plan from the ' + serviceFor(state, clientId) + ' template');
  }, [state, setPlan, logIt]);

  const closeMonth = React.useCallback((clientId, month) => {
    const left = planFor(state, clientId, month).filter(x => !x.done).length;
    const note = left
      ? 'Closed with ' + left + ' step' + (left === 1 ? '' : 's') + ' unfinished'
      : 'All steps complete';

    set(prev => ({
      closedMonths: {
        ...prev.closedMonths,
        [monthKey(clientId, month)]: { closedOn: 'Today', note }
      }
    }));
    logIt('Closed month ' + month + ' — ' + note.toLowerCase());

    /* A month that landed clean is the moment the client has proof in front of
       them. A month that did not is the moment to keep quiet, which the offer
       itself works out. */
    offerUpsell(clientId, { kind: 'month', month });
  }, [state, set, logIt, offerUpsell]);

  const reopenMonth = React.useCallback((clientId, month) => {
    set(prev => {
      const next = { ...prev.closedMonths };
      delete next[monthKey(clientId, month)];
      return { closedMonths: next };
    });
    logIt('Reopened month ' + month);
  }, [set, logIt]);

  /* ------------------------------------------------- closing things off */

  /** Open the close dialogue for a client or a single project. */
  const openCloseForm = React.useCallback((kind, id, name, clientId) => {
    set({
      closeForm: {
        kind, id, name, clientId: clientId || (kind === 'client' ? id : null),
        reason: kind === 'project' ? 'completed' : 'cancelled', note: ''
      }
    });
  }, [set]);

  const setCloseField = React.useCallback((k, v) => {
    set(prev => ({ closeForm: { ...prev.closeForm, [k]: v } }));
  }, [set]);

  /** Write the closure. The record is kept, not deleted — the archive is how
      you answer "what happened to them", and reopening has to be possible. */
  const confirmClose = React.useCallback(() => {
    const f = state.closeForm;
    if (!f) return;
    const me = member(state);
    const stamp = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    const rec = { reason: f.reason, note: f.note.trim(), when: stamp, at: Date.now(), by: me.name };
    const label = reasonOf(f.reason).label.toLowerCase();

    if (f.kind === 'client') {
      set(prev => ({
        closeForm: null,
        screen: 'archive',
        client: null,
        closedClients: { ...prev.closedClients, [f.id]: rec }
      }));
      logIt('Closed client — ' + f.name + ' · ' + label + (rec.note ? ' · ' + rec.note : ''));
      return;
    }

    set(prev => ({
      closeForm: null,
      closedProjects: { ...prev.closedProjects, [f.id]: rec }
    }));
    logIt('Closed project — ' + f.name + ' · ' + label + (rec.note ? ' · ' + rec.note : ''));

    /* A finished build is the strongest upsell moment there is. */
    if (f.reason === 'completed') offerUpsell(f.clientId || null, { kind: 'build' });
  }, [state, set, logIt, offerUpsell]);

  const setArchiveTab = React.useCallback((key) => set({ archiveTab: key }), [set]);

  const setCadence = React.useCallback((key, value) => {
    set(prev => ({ cadence: { ...prev.cadence, [key]: value } }));
    logIt('Changed the contact cadence — ' + key + ' is now ' + value);
  }, [set, logIt]);

  const reopen = React.useCallback((kind, id, name) => {
    set(prev => {
      const key = kind === 'client' ? 'closedClients' : 'closedProjects';
      const next = { ...prev[key] };
      delete next[id];
      return { [key]: next };
    });
    logIt('Reopened ' + kind + ' — ' + name);
  }, [set, logIt]);

  /* ------------------------------------------------------- deliverables */

  const parseDeliverables = React.useCallback(() => {
    set(prev => ({ parsed: parsePaste(prev.pasteText) }));
  }, [set]);

  const confirmParsed = React.useCallback(() => {
    const rows = state.parsed;
    if (!rows || !rows.length) { set({ parsed: null }); return; }
    set(prev => ({
      deliverables: prev.deliverables.concat(rows),
      parsed: null,
      pasteText: ''
    }));
    logIt('Added ' + rows.length + ' deliverable' + (rows.length === 1 ? '' : 's') + ' from a paste');
  }, [state.parsed, set, logIt]);

  /* ------------------------------------------------------------- project */

  const advanceStage = React.useCallback(() => {
    set(prev => ({ stage: Math.min(prev.stage + 1, 7) }));
    logIt('Moved the Halcyon runbook on a stage');
  }, [set, logIt]);

  const toggleProjSkip = React.useCallback((id) => {
    set(prev => ({ projSkipped: { ...prev.projSkipped, [id]: !prev.projSkipped[id] } }));
  }, [set]);

  const toggleSkip = React.useCallback((id) => {
    set(prev => ({ skipped: { ...prev.skipped, [id]: !prev.skipped[id] } }));
  }, [set]);

  const attachQuestionnaire = React.useCallback(() => {
    set({ questionnaire: true, stage: Math.max(state.stage, 1) });
    logIt('Attached the Halcyon questionnaire — 24-hour keyword clock opened');
  }, [set, logIt, state.stage]);

  const toggleGoal = React.useCallback((i) => {
    set(prev => ({ goals: prev.goals.map((g, n) => n === i ? { ...g, done: !g.done } : g) }));
  }, [set]);

  const removeGoal = React.useCallback((i) => {
    set(prev => ({ goals: prev.goals.filter((_, n) => n !== i) }));
  }, [set]);

  const addGoal = React.useCallback(() => {
    const text = (state.goalDraft || '').trim();
    if (!text) return;
    set(prev => ({
      goalDraft: '',
      goals: prev.goals.concat([{ text, meta: 'Added today by Abdul Ahad', progress: 'NEW', done: false }])
    }));
    logIt('Added project goal — ' + text);
  }, [state.goalDraft, set, logIt]);

  /* ------------------------------------------------------------ approvals */

  const clearApproval = React.useCallback((i, a) => {
    set(prev => ({ approvalsCleared: { ...(prev.approvalsCleared || {}), [i]: true } }));
    logIt(a.kind + 'd — ' + a.what);
  }, [set, logIt]);

  /** Answer a deadline move the team asked for. The team app sees the outcome.

      The two words are 'approved' and 'declined' because that is what the
      server's move.settle accepts; anything else is a 400 that also throws away
      the trail entry batched with it. */
  const settleMoveRequest = React.useCallback((r, decision) => {
    const yes = decision === 'approved';
    const me = member(local).name;
    settleMove(setShared, r.id, decision);
    trail(setShared, me,
      (yes ? 'Moved the deadline for ' : 'Held the deadline on ') +
      r.what + ' · ' + r.client + ' (asked by ' + r.by + ')');

    /* They asked and then had no way of knowing the answer until they next
       looked at the deliverable. This is the answer arriving. */
    notify(setShared, {
      toUid: r.byUid || uidFor(r.by), to: r.by,
      kind: yes ? 'granted' : 'declined',
      text: yes
        ? 'Your deadline on “' + r.what + '” has been moved'
        : 'The deadline on “' + r.what + '” is staying where it is',
      detail: r.client + ' · answered by ' + me +
        (yes ? '' : '. Talk to them if that is not workable.'),
      taskKey: r.taskKey
    });

    logIt((yes ? 'Approved' : 'Declined') + ' a deadline move — ' + r.what);
  }, [setShared, local, logIt]);

  /** Send a team member's work on to the client. This is the moment their
      attachment becomes a delivery, and the moment they should hear about it —
      people who never learn what happened to their work stop caring what
      happens to it. */
  const releaseToClient = React.useCallback((f) => {
    if (!can(state, 'sendFiles')) return;
    const me = member(local).name;
    releaseFile(setShared, { clientId: f.clientId, month: f.month, id: f.id, by: me });
    noteContact(setShared, { clientId: f.clientId, how: 'Work sent', by: me });
    trail(setShared, me, 'Sent ' + f.name + ' on to ' + clientName(state, f.clientId));

    notify(setShared, {
      toUid: uidFor(f.sentBy), to: f.sentBy,
      kind: 'sent',
      text: 'Your “' + f.name + '” has gone to the client',
      detail: clientName(state, f.clientId) + ' · sent on by ' + me,
      taskKey: f.taskKey
    });

    logIt('Sent ' + f.name + ' to ' + clientName(state, f.clientId) + ' — from ' + f.sentBy);
  }, [state, setShared, local, logIt]);

  /**
   * A client said yes in an email, and you have confirmed that is what they
   * meant. Four things follow, and they used to be four separate jobs somebody
   * had to remember:
   *
   *   the blocked deliverable is released and its owner told,
   *   the next step on that service's template becomes a real task,
   *   whoever owns that step is told it has landed,
   *   and the client's silence counter resets, because a reply is contact.
   */
  const confirmApproval = React.useCallback((m) => {
    if (!can(state, 'approve')) return;
    const me = member(local).name;
    const owner = m.work.owner;

    set(prev => ({ approvalDone: { ...prev.approvalDone, [m.work.id]: true } }));

    /* The person who was blocked hears first — they are the one who has been
       waiting, possibly since yesterday. */
    notify(setShared, {
      toUid: uidFor(owner), to: owner,
      kind: 'approval',
      text: m.threadClient + ' has approved “' + m.work.what + '”',
      detail: 'You are no longer waiting on them. Confirmed by ' + me +
        ' from ' + m.who + '’s reply.',
      taskKey: m.work.id
    });

    if (m.next) {
      const at = defaultDue();
      set(prev => ({
        taskTab: 'team',
        extraTasks: prev.extraTasks.concat([{
          id: 'ap' + prev.extraTasks.length + '-' + m.work.id,
          mine: false, owner: m.next.owner, initials: initialsOf(m.next.owner),
          color: 'var(--blue-600)', name: m.next.label,
          project: m.threadClient, dueAt: at, due: dueLabel({ dueAt: at }),
          pri: 'Normal',
          who: 'Released by the ' + m.service + ' template · ' + m.threadClient + ' approved',
          status: 'Not started', tone: 'plain'
        }])
      }));
      tellOwner(m.next.owner, m.next.label, at, m.threadClient + '’s approval');
    }

    noteContact(setShared, { clientId: m.clientId, how: 'Approved by email', by: me });
    trail(setShared, me, m.threadClient + ' approved ' + m.work.what +
      (m.next ? ' — ' + m.next.label + ' raised for ' + m.next.owner : ''));
    logIt('Approval logged — ' + m.threadClient + ' · ' + m.work.what +
      (m.next ? ' · next: ' + m.next.label + ' (' + m.next.owner + ')' : ''));
  }, [state, local, set, setShared, logIt, tellOwner]);

  /** Not that one. Remembered, so the same reply stops asking. */
  const dismissApproval = React.useCallback((m) => {
    set(prev => ({ approvalDone: { ...prev.approvalDone, [m.work.id]: true } }));
    logIt('Dismissed a suggested approval — ' + m.threadClient + ' · ' + m.work.what);
  }, [set, logIt]);

  const batchApprove = React.useCallback(() => {
    set(prev => {
      const cleared = { ...(prev.approvalsCleared || {}) };
      [0, 1, 2, 3, 4, 5].forEach(i => { cleared[i] = true; });
      return { approvalsCleared: cleared };
    });
    logIt('Batch reviewed everything waiting on me');
  }, [set, logIt]);

  /* ---------------------------------------------------------------- inbox */

  const addTaskFromAsk = React.useCallback((ask) => {
    set(prev => {
      const id = 'ask' + prev.extraTasks.length + '-' + Date.now().toString(36);
      return {
        extraTasks: prev.extraTasks.concat([{
          id, mine: !!ask.mine, owner: ask.mine ? '' : ask.owner,
          initials: ask.mine ? '' : initialsOf(ask.owner), color: 'var(--blue-600)',
          name: ask.task, project: 'From the inbox', due: ask.due, pri: 'Normal',
          who: 'Assistant suggested · accepted by me', status: 'Not started', tone: 'plain'
        }])
      };
    });
  }, [set]);

  /* ------------------------------------------------ direct writes (tools)
     The assistant's confirmed tool calls come through here. They take a whole
     record rather than driving a form, so nothing depends on modal state. */

  const addTaskDirect = React.useCallback((t) => {
    set(prev => ({
      taskTab: t.mine ? 'mine' : 'team',
      extraTasks: prev.extraTasks.concat([{
        id: 'ai' + prev.extraTasks.length + '-' + prev.extraTasks.reduce((n, x) => n + x.name.length, 0),
        mine: !!t.mine, owner: t.mine ? '' : t.owner,
        initials: t.mine ? '' : initialsOf(t.owner), color: 'var(--blue-600)',
        name: t.name, project: t.project, due: t.due, pri: t.pri,
        who: 'Assistant · confirmed by ' + member(prev).name,
        status: 'Not started', tone: 'plain'
      }])
    }));
    logIt('Added task via the assistant — ' + t.name + ' · ' + (t.mine ? 'mine' : t.owner) + ' · due ' + t.due);
    if (!t.mine) tellOwner(t.owner, t.name, t.dueAt, member(state).name);
  }, [state, set, logIt, tellOwner]);

  const bookCallDirect = React.useCallback((c) => {
    set(prev => ({ bookedCalls: prev.bookedCalls.concat([c]) }));
    logIt('Booked a call via the assistant — ' + c.client + ' · ' + c.slot + ' · ' + c.purpose);
  }, [set, logIt]);

  /** Same writes as the entity form, without going through it. */
  const createEntityDirect = React.useCallback((form) => {
    set(prev => {
      const services = form.services.length ? form.services : ['SEO'];
      if (form.kind === 'lead') {
        const id = makeId(form.name, allLeads(prev).map(l => l.id));
        return { screen: 'leads', lead: id, newLeads: prev.newLeads.concat([makeLead(id, { ...form, services })]) };
      }
      const id = makeId(form.name, everyClient(prev).map(c => c.id));
      return {
        screen: 'clients',
        newClients: prev.newClients.concat([makeClient(id, { ...form, services })]),
        newProjects: prev.newProjects.concat(services.map(sv => makeProject(id, form.name, sv, form.pkg, form.owner))),
        newRetainers: form.kind === 'client'
          ? prev.newRetainers.concat([makeRetainer({ ...form, services })])
          : prev.newRetainers
      };
    });
    logIt('Created ' + form.kind + ' via the assistant — ' + form.name);
  }, [set, logIt]);

  const acceptAsk = React.useCallback((i, ask, thread) => {
    set(prev => ({ askAnswered: { ...prev.askAnswered, [i]: 'yes' } }));
    if (ask.kind === 'task') {
      addTaskFromAsk(ask);
      logIt('Assistant task accepted — ' + ask.task);
    } else {
      set(prev => ({
        bookedCalls: prev.bookedCalls.concat([{ client: thread.client, slot: ask.slot, purpose: ask.why }])
      }));
      logIt('Call booked from the inbox — ' + thread.client + ' · ' + ask.slot);
    }
  }, [set, logIt, addTaskFromAsk]);

  const declineAsk = React.useCallback((i) => {
    set(prev => ({ askAnswered: { ...prev.askAnswered, [i]: 'no' } }));
  }, [set]);

  const editAsk = React.useCallback((i, ask, thread) => {
    if (ask.kind === 'task') {
      set({
        taskForm: {
          id: null, name: ask.task, owner: ask.mine ? 'Ahmed' : ask.owner,
          project: thread.client, due: ask.due, pri: 'Normal', mine: !!ask.mine
        }
      });
    } else {
      set({ callOpen: true, callClient: thread.client, callSlot: 0, callPurpose: 'Recover a quiet client' });
    }
  }, [set]);

  const threadToTask = React.useCallback((thread) => {
    set({
      taskForm: {
        id: null, name: 'Follow up — ' + thread.client, owner: 'Ahmed',
        project: thread.client, due: 'Tomorrow', pri: 'Normal', mine: true
      }
    });
  }, [set]);

  const replyThread = React.useCallback((thread) => {
    logIt('Drafted a reply to ' + thread.client + ' — saved, not sent');
  }, [logIt]);

  /** A reply, a call answered, anything that means a human actually spoke to
      them. This is the one control that resets the silence counter, so it has
      to write to the shared record rather than only say it did — Keeping in
      touch reads that record, and a counter the office thinks it reset but did
      not is worse than no counter. */
  const logOutcome = React.useCallback((thread) => {
    const id = clientIdFor(thread.client);
    if (id) noteContact(setShared, { clientId: id, how: 'Replied', by: member(local).name });
    logIt('Logged contact with ' + thread.client + (id ? ' — silence counter reset' : ''));
  }, [setShared, local, logIt]);

  /* ----------------------------------------------------------------- calls */

  const openCall = React.useCallback((clientName, purpose) => {
    set({
      callOpen: true, callClient: clientName || '', callSlot: 1,
      callDate: '', callTime: '', callLen: '30 min',
      callPurpose: purpose || 'Monthly review'
    });
  }, [set]);

  const bookCall = React.useCallback(() => {
    const picked = chosenSlot(state);
    if (!state.callClient || !picked) return;
    const entry = {
      client: state.callClient, slot: picked.when,
      purpose: state.callPurpose, len: picked.len
    };

    set(prev => ({ callOpen: false, bookedCalls: prev.bookedCalls.concat([entry]) }));
    logIt('Booked a call — ' + entry.client + ' · ' + picked.when +
      ' · ' + picked.len + ' · ' + entry.purpose);
  }, [state, set, logIt]);

  /** Dialling now still belongs in the timeline, logged as it happened. */
  const callNow = React.useCallback(() => {
    if (!state.callClient) { set({ callOpen: false }); return; }
    const entry = { client: state.callClient, slot: 'Today · now', purpose: state.callPurpose };
    set(prev => ({ callOpen: false, bookedCalls: prev.bookedCalls.concat([entry]) }));
    logIt('Called ' + entry.client + ' now · ' + entry.purpose);
  }, [state.callClient, state.callPurpose, set, logIt]);

  /* ------------------------------------------------------------- upsells */

  const dismissUpsell = React.useCallback((offer, remember) => {
    set(prev => ({
      upsellOffer: null,
      upsellDismissed: remember
        ? { ...prev.upsellDismissed, [offerKey(offer.clientId, offer.context)]: true }
        : prev.upsellDismissed
    }));
    if (remember) logIt('Passed on the upsell for ' + offer.client + ' — ' + offer.title.toLowerCase());
  }, [set, logIt]);

  /** Take the offer: it becomes a real card on the upsell pipeline. */
  const takeUpsell = React.useCallback((offer) => {
    set(prev => ({
      upsellOffer: null,
      screen: 'sales',
      upsellDismissed: { ...prev.upsellDismissed, [offerKey(offer.clientId, offer.context)]: true },
      newUpsells: prev.newUpsells.concat([offerCard(offer)])
    }));
    logIt('Raised an upsell — ' + offer.client + ' · ' +
      (offer.offer ? offer.offer.name : offer.service) + ' · ' + offer.valueLabel);
  }, [set, logIt]);

  /** Or take it to a call, which is what a held offer actually needs. */
  const callAboutUpsell = React.useCallback((offer) => {
    set(prev => ({
      upsellOffer: null,
      upsellDismissed: { ...prev.upsellDismissed, [offerKey(offer.clientId, offer.context)]: true }
    }));
    openCall(offer.client, offer.purpose);
  }, [set, openCall]);

  /* --------------------------------------------------------------- entity */

  const openEntityForm = React.useCallback((kind) => {
    set({
      cmdOpen: false,
      entityForm: {
        kind, name: '', contact: '', services: [],
        pkg: '$400 / month', term: '3 months upfront', owner: 'Hamza'
      }
    });
  }, [set]);

  const setEntityField = React.useCallback((k, v) => {
    set(prev => ({ entityForm: { ...prev.entityForm, [k]: v } }));
  }, [set]);

  const toggleEntityService = React.useCallback((name) => {
    set(prev => {
      const list = prev.entityForm.services.slice();
      const i = list.indexOf(name);
      if (i >= 0) list.splice(i, 1); else list.push(name);
      return { entityForm: { ...prev.entityForm, services: list } };
    });
  }, [set]);

  /** Actually writes the records. A client gets a directory row, a retainer and
      one month-one project per service bought; a project attaches to a matching
      client or creates one; a lead lands in the lead inbox. */
  const createEntity = React.useCallback(() => {
    const f = state.entityForm;
    if (!f) return;
    const name = (f.name || '').trim();
    if (!name) { set({ entityForm: null }); return; }

    const services = f.services.length ? f.services : ['SEO'];

    if (f.kind === 'lead') {
      const id = makeId(name, allLeads(state).map(l => l.id));
      set(prev => ({
        entityForm: null, screen: 'leads', lead: id,
        newLeads: prev.newLeads.concat([makeLead(id, { ...f, services })])
      }));
      logIt('Created lead — ' + name + ' · ' + services.join(', '));
      return;
    }

    /* Matched against every client, live or closed: a closed client's id is
       still taken, and someone re-adding a client who left means they are back
       — so reopen them rather than making a second record. */
    const existing = everyClient(state).find(c => c.name.toLowerCase() === name.toLowerCase());
    const id = existing ? existing.id : makeId(name, everyClient(state).map(c => c.id));
    const reopened = existing && state.closedClients[id];
    const projects = services.map(sv => makeProject(id, name, sv, f.pkg, f.owner));

    const withoutClosure = (prev) => {
      const next = { ...prev.closedClients };
      delete next[id];
      return next;
    };

    if (f.kind === 'project') {
      set(prev => ({
        entityForm: null, screen: 'dashboard', service: 'All',
        closedClients: withoutClosure(prev),
        newClients: existing ? prev.newClients : prev.newClients.concat([makeClient(id, { ...f, services })]),
        newProjects: prev.newProjects.concat(projects)
      }));
      logIt('Created ' + projects.length + ' project' + (projects.length === 1 ? '' : 's') +
        ' — ' + name + ' · ' + services.join(', ') + ' · ' + f.owner);
      return;
    }

    set(prev => ({
      entityForm: null, screen: 'clients',
      closedClients: withoutClosure(prev),
      newClients: existing ? prev.newClients : prev.newClients.concat([makeClient(id, { ...f, services })]),
      newProjects: prev.newProjects.concat(projects),
      newRetainers: prev.newRetainers.concat([makeRetainer({ ...f, services })])
    }));
    logIt((reopened ? 'Reopened client — ' : 'Created client — ') + name + ' · ' +
      services.join(', ') + ' · ' + f.pkg + ' · ' + f.term + ' · ' +
      projects.length + ' project' + (projects.length === 1 ? '' : 's'));
  }, [state, set, logIt]);

  /* -------------------------------------------------------------- settings */

  const flipToggle = React.useCallback((i) => {
    set(prev => ({ toggles: prev.toggles.map((v, n) => n === i ? !v : v) }));
  }, [set]);

  const flipRouterRule = React.useCallback((i) => {
    set(prev => {
      const current = prev.routerRules || ROUTER_RULES.map(r => r.on);
      return { routerRules: current.map((v, n) => n === i ? !v : v) };
    });
  }, [set]);

  const setApiKey = React.useCallback((id, v) => {
    set(prev => ({ apiKeys: { ...prev.apiKeys, [id]: v } }));
  }, [set]);

  const setApiUrl = React.useCallback((id, v) => {
    set(prev => ({ apiUrls: { ...prev.apiUrls, [id]: v } }));
  }, [set]);

  const setApiBase = React.useCallback((v) => set({ apiBase: v }), [set]);
  const setApiModel = React.useCallback((v) => set({ apiModel: v }), [set]);

  /* ------------------------------------------------- roles and permissions */

  const actAs = React.useCallback((name) => {
    set({ actingAs: name });
    const m = TEAM.find(x => x.name === name);
    logIt('Switched to ' + name + ' · ' + (m ? m.role : ''));
  }, [set, logIt]);

  /** Only an admin may edit the matrix, and admin keeps the locked rows. */
  const togglePermission = React.useCallback((capKey, roleIdx) => {
    if (!can(state, 'settings')) return;
    set(prev => {
      const key = capKey + ':' + roleIdx;
      const current = matrixValue(prev, capKey, roleIdx);
      return { permissions: { ...prev.permissions, [key]: !current } };
    });
  }, [state, set]);

  /* --------------------------------------------------------------- leads */

  const markLeadLost = React.useCallback((id, name) => {
    set(prev => {
      const left = allLeads(prev).filter(l => l.id !== id && !prev.lostLeads[l.id]);
      return {
        lostLeads: { ...prev.lostLeads, [id]: true },
        lead: left.length ? left[0].id : prev.lead
      };
    });
    logIt('Marked lead lost — ' + name);
  }, [set, logIt]);

  const qualifyLead = React.useCallback((name) => {
    set({ screen: 'sales' });
    logIt('Moved lead to qualified — ' + name);
  }, [set, logIt]);

  const customisePackage = React.useCallback((name) => {
    set(prev => ({
      entityForm: {
        kind: 'client', name, contact: '', services: [],
        pkg: '$400 / month', term: '3 months upfront', owner: 'Hamza'
      }
    }));
  }, [set]);

  /* ------------------------------------------------- proposal, intake, report */

  const sendProposal = React.useCallback(() => {
    if (!can(state, 'sendFiles')) return;
    set({ proposalSent: 'Sent to Sam Okafor · valid 14 days' });
    logIt('Sent the Delta Plumbing proposal · $800 first invoice, then $500/mo');
  }, [state, set, logIt]);

  const saveProposalDraft = React.useCallback(() => {
    set({ proposalSent: 'Draft saved · not sent' });
    logIt('Saved the Delta Plumbing proposal as a draft');
  }, [set, logIt]);

  const sendIntake = React.useCallback(() => {
    if (!can(state, 'sendFiles')) return;
    set({ intakeNote: 'Sent — the 24-hour clock opens when it comes back' });
    logIt('Sent the intake questionnaire to a client');
  }, [state, set, logIt]);

  const copyIntakeLink = React.useCallback(() => {
    const link = 'https://skyhighdesigns.com/intake';
    const done = () => {
      set({ intakeNote: 'Link copied — ' + link });
      logIt('Copied the intake form link');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(link).then(done, () => {
        set({ intakeNote: 'Could not copy — the link is ' + link });
      });
    } else {
      done();
    }
  }, [set, logIt]);

  /** Delivering the report is the one thing in this app that actually sends a
      file to a client, so it is the one that writes a delivered row to the
      shared record. Everything the team uploads is an attachment waiting for
      this step; without it the "sent to the client" state would never be
      reachable and the distinction would be decoration. */
  const sendReport = React.useCallback(() => {
    if (!can(state, 'sendFiles')) return;
    const clientId = 'meridian';
    const month = 3;
    sendFile(setShared, {
      clientId, month, name: 'July report.pdf', kind: 'Report',
      note: 'Monthly report', by: member(local).name
    });
    noteContact(setShared, { clientId, how: 'Report sent', by: member(local).name });
    trail(setShared, member(local).name, 'Sent the July report to Meridian Dental');
    set({ reportSent: 'Sent to dr.shah@meridiandental.com · chases at 5 and 10 days' });
    logIt('Sent the Meridian July report');
  }, [state, setShared, local, set, logIt]);

  const saveReportDraft = React.useCallback(() => {
    set({ reportSent: 'Draft saved · not sent' });
    logIt('Saved the Meridian July report as a draft');
  }, [set, logIt]);

  /* -------------------------------------------------- settings side-actions */

  const flipChannel = React.useCallback((account, currentState) => {
    const next = currentState === 'Synced' ? 'Disconnected' : 'Synced';
    set(prev => ({ channelState: { ...prev.channelState, [account]: next } }));
    logIt(next === 'Synced' ? 'Connected ' + account : 'Disconnected ' + account);
  }, [set, logIt]);

  const resolveEmail = React.useCallback((from, action) => {
    set(prev => ({ emailResolved: { ...prev.emailResolved, [from]: action } }));
    logIt(action + ' — ' + from);
  }, [set, logIt]);

  /* ---------------------------------------------------------- filtering */

  const setFilter = React.useCallback((screen, key, value) => {
    set(prev => ({
      filters: {
        ...prev.filters,
        [screen]: { ...(prev.filters[screen] || {}), [key]: value }
      }
    }));
  }, [set]);

  const clearFilters = React.useCallback((screen) => {
    set(prev => {
      const next = { ...prev.filters };
      delete next[screen];
      return { filters: next };
    });
  }, [set]);

  /** Keep the current narrowing so it can be put back in one click. */
  const saveView = React.useCallback(() => {
    const screen = state.screen;
    const sel = state.filters[screen] || {};
    const parts = Object.keys(sel).filter(k => k !== 'q' && sel[k]).map(k => sel[k]);
    if (sel.q) parts.push('“' + sel.q + '”');
    const label = (parts.length ? parts.join(' + ') : 'Everything') + ' · ' + screen;

    set(prev => ({
      filtersOpen: false,
      savedViews: prev.savedViews.filter(v => v.label !== label).concat([{ label, screen, sel }])
    }));
    logIt('Saved a view — ' + label);
  }, [state.screen, state.filters, set, logIt]);

  const applyView = React.useCallback((view) => {
    set(prev => ({
      screen: view.screen,
      filtersOpen: false,
      filters: { ...prev.filters, [view.screen]: view.sel }
    }));
  }, [set]);

  const openOpportunity = React.useCallback((clientNameText) => {
    if (!can(state, 'upsell')) return;
    const row = allClients(state).find(c => c.name === clientNameText);
    if (row) { openClient(row.id); return; }
    set({ screen: 'sales' });
  }, [state, set, openClient]);

  /* ------------------------------------------------------------- shortcuts */

  React.useEffect(() => {
    const onKey = e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        set(prev => ({ cmdOpen: !prev.cmdOpen }));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [set]);

  /* ---------------------------------------------------------------- render */

  const actions = {
    logIt, go, openClient,
    toggleTask, openTaskForm, archiveDone, restoreTask,
    openRecord,
    togglePlanStep, removePlanStep, addPlanStep, resetPlan, closeMonth, reopenMonth,
    parseDeliverables, confirmParsed,
    advanceStage, toggleProjSkip, toggleSkip, attachQuestionnaire,
    toggleGoal, removeGoal, addGoal,
    clearApproval, batchApprove,
    acceptAsk, declineAsk, editAsk, threadToTask, replyThread, logOutcome,
    openCall, openEntityForm,
    flipToggle, flipRouterRule, setApiKey, setApiUrl, setApiBase, setApiModel,
    actAs, togglePermission,
    markLeadLost, qualifyLead, customisePackage,
    sendProposal, saveProposalDraft, sendIntake, copyIntakeLink, sendReport, saveReportDraft,
    flipChannel, resolveEmail, saveView, applyView, openOpportunity,
    setFilter, clearFilters,
    addTaskDirect, bookCallDirect, createEntityDirect, settleMoveRequest,
    openCloseForm, reopen, setArchiveTab, setCadence, releaseToClient,
    confirmApproval, dismissApproval,
    takeUpsell, callAboutUpsell, dismissUpsell
  };

  /* A screen the acting role may not open says so rather than 404-ing. The nav
     hides it too, so this catches deep links and stale saved views. */
  const blockedBy = screenCapability(state.screen);
  const blocked = blockedBy && !can(state, blockedBy);

  const screens = {
    dashboard: () => html`<${Dashboard} t=${t} state=${state} set=${set} go=${go} actions=${actions}
      openClient=${openClient} openCall=${openCall} openEntityForm=${openEntityForm} openRecord=${openRecord} />`,
    clients: () => html`<${Clients} t=${t} state=${state} actions=${actions} openClient=${openClient} openEntityForm=${openEntityForm} />`,
    client: () => html`<${ClientDetail} t=${t} state=${state} set=${set} go=${go} actions=${actions} />`,
    sales: () => html`<${Sales} t=${t} state=${state} openCall=${openCall} actions=${actions} />`,
    tasks: () => html`<${Tasks} t=${t} state=${state} set=${set} actions=${actions} />`,
    capacity: () => html`<${Capacity} t=${t} state=${state} />`,
    invoices: () => html`<${Invoices} t=${t} state=${state} actions=${actions} openRecord=${openRecord} />`,
    approvals: () => html`<${Approvals} t=${t} state=${state} actions=${actions} />`,
    retainers: () => html`<${Retainers} t=${t} state=${state} actions=${actions} openRecord=${openRecord} />`,
    inbox: () => html`<${Inbox} t=${t} state=${state} set=${set} actions=${actions} />`,
    project: () => html`<${Project} t=${t} state=${state} set=${set} go=${go} actions=${actions} />`,
    leads: () => html`<${Leads} t=${t} state=${state} set=${set} go=${go} actions=${actions} />`,
    proposal: () => html`<${Proposal} t=${t} state=${state} go=${go} actions=${actions} />`,
    intake: () => html`<${Intake} t=${t} state=${state} actions=${actions} />`,
    builder: () => html`<${Builder} t=${t} state=${state} actions=${actions} />`,
    calendar: () => html`<${Calendar} t=${t} state=${state} openCallBlank=${() => openCall('')} />`,
    activity: () => html`<${Activity} t=${t} state=${state} />`,
    onboarding: () => html`<${Onboarding} t=${t} go=${go} openEntityForm=${openEntityForm} />`,
    archive: () => html`<${Archive} t=${t} state=${state} actions=${actions} />`,
    keeping: () => html`<${Keeping} t=${t} state=${state} actions=${actions} />`,
    processes: () => html`<${Processes} t=${t} state=${state} set=${set} actions=${actions} />`,
    reports: () => html`<${Reports} t=${t} state=${state} set=${set} actions=${actions} />`,
    settings: () => html`<${Settings} t=${t} state=${state} set=${set} actions=${actions} />`
  };

  const Screen = screens[state.screen] || screens.dashboard;

  /* Roles that deliver work do not get a thinned-out office — they get sent to
     the app that holds their queue. */
  if (!canOpenOffice(state)) {
    return html`<${NoAccess} t=${t} state=${state} actAs=${actAs} />`;
  }

  return html`
    <div class="of-shell" style=${{
      display: 'flex', height: '100vh', overflow: 'hidden',
      background: t.appBg, color: t.ink, fontSize: 13, position: 'relative'
    }}>
      <${Nav} t=${t} state=${state} go=${go} actAs=${actAs} openCmd=${() => set({ cmdOpen: true })} />

      <div class="of-main" style=${{
        flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column',
        overflow: 'auto', zoom: ZOOM[state.density] || 1
      }}>
        <${Header} t=${t} state=${state} set=${set} />
        ${state.themeOpen && html`<${ThemePanel} t=${t} state=${state} set=${set} />`}
        ${state.notifOpen && html`<${NotifPanel} t=${t} set=${set} />`}
        ${state.filtersOpen && html`<${FiltersPanel} t=${t} state=${state} set=${set} actions=${actions} saveView=${saveView} />`}
        ${blocked
          ? html`
            <div style=${{ padding: '28px 20px', maxWidth: 640 }}>
              <div style=${{ font: '600 13px/1.35 var(--font-brand)' }}>Not available to your role</div>
              <div style=${{ font: '400 11.5px/1.6 var(--font-brand)', color: t.n6, marginTop: 6 }}>
                ${deniedNote(state, blockedBy)}
              </div>
            </div>`
          : Screen()}
      </div>

      ${state.aiOpen && can(state, 'assistant') && html`
        <${Rail} t=${t} state=${state} set=${set} go=${go}
          openTaskForm=${openTaskForm} actions=${actions} />`}

      ${state.recordForm && html`
        <${RecordModal} t=${t} form=${state.recordForm} setValue=${setRecordValue}
          onSave=${saveRecord} onRemove=${removeRecord} onClose=${() => set({ recordForm: null })} />`}

      ${state.taskForm && html`
        <${TaskModal} t=${t} state=${state} form=${state.taskForm} setField=${setTaskField}
          onSave=${saveTaskForm} onDelete=${deleteTask} onClose=${() => set({ taskForm: null })} />`}

      ${state.entityForm && html`
        <${EntityModal} t=${t} form=${state.entityForm} setField=${setEntityField}
          toggleService=${toggleEntityService} onCreate=${createEntity}
          onClose=${() => set({ entityForm: null })} />`}

      ${state.callOpen && html`
        <${CallModal} t=${t} state=${state} set=${set} onBook=${bookCall} onCallNow=${callNow}
          onClose=${() => set({ callOpen: false })} />`}

      ${state.closeForm && html`
        <${CloseModal} t=${t} form=${state.closeForm} setField=${setCloseField}
          onConfirm=${confirmClose} onClose=${() => set({ closeForm: null })} />`}

      ${state.upsellOffer && html`
        <${UpsellModal} t=${t} offer=${state.upsellOffer}
          onTake=${takeUpsell} onCall=${callAboutUpsell} onDismiss=${dismissUpsell}
          onClose=${() => set({ upsellOffer: null })} />`}

      ${state.cmdOpen && html`
        <${CommandModal} t=${t} state=${state} onClose=${() => set({ cmdOpen: false })} go=${go}
          openEntityForm=${openEntityForm} openTaskForm=${openTaskForm} />`}
    </div>`;
}
