/* Root. Owns every action a team member can take; the screens below it are
   presentational and get their data from model.js. */

import { React, html, Card, PillTabs, StatFigure } from './ui.js';
import { TABS } from './data.js';
import { useAppState } from './store.js';
import { useSharedState } from './shared/store.js';
import { toggleWork, logWork, attachFile, requestMove, trail,
  noticesFor, readNotice, readAllNotices } from './shared/actions.js';
import { personByTeamId, clientIdFor } from './shared/work.js';
import {
  person, account, hasRole, figures, timelineFor, placeholderFileName
} from './model.js';

import { TopBar } from './screens/TopBar.js';
import { NoRole } from './screens/NoRole.js';
import { Dashboard } from './screens/Dashboard.js';
import { Projects } from './screens/Projects.js';
import { Clients } from './screens/Clients.js';
import { Deliverables } from './screens/Deliverables.js';
import { Notices } from './screens/Notices.js';
import { ProjectDetail } from './modals/ProjectDetail.js';
import { UploadFile } from './modals/UploadFile.js';
import { LogWork } from './modals/LogWork.js';

export function App({ session, policy }) {
  const [state, set] = useAppState();
  const [shared, setShared] = useSharedState();
  const p = person(state);
  const signedIn = hasRole(state);
  const { doneToday, tiles } = figures(shared, p);
  const me = personByTeamId(p.id);
  const myName = me ? me.name : '';
  const myUid = me ? me.uid : '';

  /* Read straight off the shared record, so the office assigning something
     reaches this screen on the next poll rather than on the next reload. */
  const myNotices = noticesFor(shared, { uid: myUid, name: myName });

  /* ------------------------------------------------------------- actions
     Every one of these writes to the shared record, so the office sees it. */

  /** Tick a piece of work off, or put it back. */
  const toggle = React.useCallback((key) => {
    toggleWork(setShared, key, myName, myUid);
  }, [setShared, myName, myUid]);

  const openLog = React.useCallback((target, client) => {
    set({ logOpen: true, logTarget: target, logClient: client, logDraft: '', projOpen: null });
  }, [set]);

  const saveLog = React.useCallback(() => {
    const text = (state.logDraft || '').trim();
    if (!text) { set({ logOpen: false }); return; }
    const client = state.logClient || state.logTarget;
    logWork(setShared, { person: myName, what: text, client });
    trail(setShared, myName, 'Logged work — ' + text + ' · ' + client);
    set({ logOpen: false, logDraft: '' });
  }, [state.logDraft, state.logClient, state.logTarget, set, setShared, myName]);

  /* ------------------------------------------------------------ filtering */

  const setFilter = React.useCallback((screen, key, value) => {
    set(prev => ({
      filters: { ...prev.filters, [screen]: { ...(prev.filters[screen] || {}), [key]: value } }
    }));
  }, [set]);

  const clearFilters = React.useCallback((screen) => {
    set(prev => {
      const next = { ...prev.filters };
      delete next[screen];
      return { filters: next };
    });
  }, [set]);

  const setScope = React.useCallback((scope) => set({ delivScope: scope }), [set]);

  const filterActions = React.useMemo(
    () => ({ setFilter, clearFilters, setScope }),
    [setFilter, clearFilters, setScope]
  );

  const openUpload = React.useCallback((clientIndex) => {
    const c = p.clients[clientIndex];
    set({
      uploadOpen: true,
      uploadTarget: c.name + ' — ' + c.month,
      uploadClient: c.name,
      uploadClientIndex: clientIndex,
      uploadTaskKey: null,
      uploadTaskName: '',
      uploadNote: '',
      dropped: '',
      projOpen: null
    });
  }, [p, set]);

  /** Attach the artefact to a finished deliverable, not just to the client. */
  const openAttach = React.useCallback((dl) => {
    const index = p.clients.findIndex(c => c.name === dl.client);
    const c = p.clients[index] || { name: dl.client, month: 'Month 1' };
    set({
      uploadOpen: true,
      uploadTarget: c.name + ' — ' + c.month,
      uploadClient: c.name,
      uploadClientIndex: index === -1 ? 0 : index,
      uploadTaskKey: dl.key,
      uploadTaskName: dl.what,
      uploadNote: '',
      dropped: ''
    });
  }, [p, set]);

  /** Send the file up to the office: it lands on that client's month in the
      shared record, and the send is logged as work so the report picks it up.

      Every upload from this app is an attachment — a submission to the office,
      which decides what reaches the client. Delivering to the client is the
      office's own action and a different capability. */
  const sendUpload = React.useCallback(() => {
    const name = (state.dropped || '').split(' · ')[0] || placeholderFileName(state.uploadKind);
    const c = p.clients[state.uploadClientIndex] || p.clients[0];
    const clientId = clientIdFor(c.name);
    const month = /month\s*(\d+)/i.test(c.month) ? Number(/month\s*(\d+)/i.exec(c.month)[1]) : 1;

    attachFile(setShared, {
      clientId, month, name, kind: state.uploadKind,
      note: state.uploadNote, by: myName,
      taskKey: state.uploadTaskKey, taskName: state.uploadTaskName
    });
    logWork(setShared, {
      person: myName,
      what: (state.uploadTaskName ? state.uploadTaskName + ' — attached ' : 'Sent ') + name +
        (state.uploadNote ? ' — ' + state.uploadNote : ''),
      client: c.name
    });
    /* Deliberately no noteContact here. An attachment goes to the office, not
       to the client, so it is not contact — and treating it as contact resets
       the silence counter, which would make a client nobody has spoken to in six
       weeks look contacted today because someone filed a Figma link. That error
       runs in the direction that hides a client going quiet. */
    trail(setShared, myName, state.uploadTaskName
      ? 'Attached ' + name + ' to “' + state.uploadTaskName + '” for ' + c.name
      : 'Sent ' + name + ' to the office for ' + c.name);

    set({ uploadOpen: false, uploadNote: '', dropped: '', uploadTaskKey: null, uploadTaskName: '' });
  }, [state.dropped, state.uploadKind, state.uploadNote, state.uploadClientIndex,
      state.uploadTaskKey, state.uploadTaskName, p, set, setShared, myName]);

  /** A deadline is the office's to move, so this raises a request that lands in
      the office's approval queue. */
  const askToMove = React.useCallback((dl) => {
    requestMove(setShared, {
      taskKey: dl.key, what: dl.what, client: dl.client, by: myName,
      reason: 'Cannot hit the current date'
    });
    trail(setShared, myName, 'Asked to move a deadline — ' + dl.what + ' · ' + dl.client);
    set({
      requestSent: 'Request sent to the office — ' + dl.what + ' · ' + dl.client +
        '. It is on their approvals list; the deadline does not move until they say so.'
    });
  }, [setShared, set, myName]);

  /* --------------------------------------------------------------- render */

  if (!signedIn) {
    return html`
      <div style=${shell}>
        <${TopBar} state=${state} set=${set} />
        <${NoRole}
          email=${account(state).email}
          notice=${state.roleNotice}
          onRequestRole=${() => set({ roleNotice: 'Request sent to Abdul Ahad and Hamza. You will land on your own queue once a role is set.' })}
          onSignOut=${() => set({ account: 0, who: 0, tab: 'dash', roleNotice: '' })} />
      </div>`;
  }

  const openProject = state.projOpen === null ? null : timelineFor(state, shared, p, state.projOpen);

  return html`
    <div style=${shell}>
      <${TopBar} state=${state} set=${set} />

      <div style=${{
        display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
        gap: 20, padding: '20px 24px 14px', flexWrap: 'wrap'
      }}>
        <div>
          <div style=${{ font: '300 34px/1.05 var(--font-display)', letterSpacing: '-.03em' }}>
            Morning, ${p.name}
          </div>
          <div style=${{ font: '400 12px/1.6 var(--font-brand)', color: 'rgba(20,33,58,.6)', marginTop: 6, maxWidth: 560 }}>
            ${p.dayline}
          </div>
        </div>

        <div class="lp-figures">
          ${tiles.map(fg => html`
            <div key=${fg.label}>
              <${Card}>
                <${StatFigure} value=${fg.value} label=${fg.label} size=${34} />
              </${Card}>
            </div>`)}
        </div>
      </div>

      <${Notices} rows=${myNotices}
        onRead=${id => readNotice(setShared, id)}
        onReadAll=${() => readAllNotices(setShared, { uid: myUid, name: myName })} />

      <div style=${{ padding: '0 24px 4px' }}>
        <${PillTabs} items=${TABS} value=${state.tab} onChange=${v => set({ tab: v, requestSent: '' })} />
      </div>

      ${state.tab === 'dash' && html`
        <${Dashboard} shared=${shared} p=${p} doneToday=${doneToday}
          onToggle=${toggle}
          onLog=${target => openLog(target, target.split(' · ')[1] || target)} />`}

      ${state.tab === 'projects' && html`
        <${Projects} state=${state} shared=${shared} p=${p} actions=${filterActions}
          onOpenProject=${ci => set({ projOpen: ci })}
          onOpenUpload=${openUpload} />`}

      ${state.tab === 'clients' && html`
        <${Clients} state=${state} p=${p} actions=${filterActions} />`}

      ${state.tab === 'deliverables' && html`
        <${Deliverables} state=${state} shared=${shared} p=${p} actions=${filterActions}
          onToggle=${toggle} onRequestMove=${askToMove} onAttach=${openAttach} />`}

      ${openProject && html`
        <${ProjectDetail}
          proj=${openProject}
          onClose=${() => set({ projOpen: null })}
          onOpenUpload=${() => openUpload(state.projOpen)}
          onLogWork=${() => openLog(openProject.month
            ? openProject.client.name + ' — ' + openProject.month
            : openProject.client.name, openProject.client.name)} />`}

      ${state.uploadOpen && html`<${UploadFile} state=${state} set=${set} onSend=${sendUpload} />`}

      ${state.logOpen && html`<${LogWork} state=${state} p=${p} set=${set} onSave=${saveLog} />`}
    </div>`;
}

const shell = {
  minHeight: '100vh',
  background: 'var(--surface-page)',
  color: 'var(--ink-900)',
  fontSize: 13
};
