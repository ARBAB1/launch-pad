/* Archive — everything that is no longer live, and why.

   Closed clients and projects are kept rather than deleted. Two reasons: "what
   happened to Copperline" is a question the office asks months later, and a
   client who paused is a client who might come back, so reopening has to put
   them and their work back exactly as they were. */

import { html } from '../../ui.js';
import { RED, AMBER, GREEN } from '../theme.js';
import { archiveRows, CLOSE_REASONS, reasonOf } from '../model.js';
import { Pill, SectionLabel, FootNote, TableHead, Row } from '../kit.js';
import { can } from '../permissions.js';

const COLS = '1.6fr .8fr 1.4fr .8fr .7fr';

const TONE = { green: GREEN, amber: AMBER, red: RED };

const TABS = [{ key: 'all', label: 'Everything' }]
  .concat(CLOSE_REASONS.map(r => ({ key: r.key, label: r.label })));

export function Archive({ t, state, actions }) {
  const rows = archiveRows(state);
  const tab = state.archiveTab || 'all';
  const shown = tab === 'all' ? rows : rows.filter(r => r.reason === tab);

  const countOf = (key) => key === 'all' ? rows.length : rows.filter(r => r.reason === key).length;

  return html`
    <div style=${{ padding: '16px 20px' }}>
      <div style=${{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        ${TABS.map(x => html`
          <${Pill} key=${x.key} t=${t} solid=${tab === x.key}
            onClick=${() => actions.setArchiveTab(x.key)}
            style=${{ font: '500 11px/1.2 var(--font-brand)', padding: '7px 12px' }}>
            ${x.label} ${countOf(x.key) ? '· ' + countOf(x.key) : ''}
          </${Pill}>`)}
      </div>

      ${rows.length === 0
        ? html`
          <div style=${{
            marginTop: 16, padding: '30px 20px', textAlign: 'center',
            border: '1px dashed ' + t.border, borderRadius: 'var(--r-xl)', background: t.panel
          }}>
            <div style=${{ font: '600 13px/1.35 var(--font-brand)' }}>Nothing archived yet</div>
            <div style=${{ font: '400 11.5px/1.6 var(--font-brand)', color: t.n6, marginTop: 6, maxWidth: 460, margin: '6px auto 0' }}>
              When a client leaves or a piece of work is finished for good, close it
              off from their profile or the project table. It lands here with the
              reason, keeps its history, and stops counting towards revenue,
              capacity and health.
            </div>
          </div>`
        : html`
          <div style=${{
            marginTop: 14, border: '1px solid ' + t.border, borderRadius: 'var(--r-xl)',
            background: t.panel, overflow: 'hidden'
          }}>
            <div class="of-scroll">
              <div style=${{ minWidth: 760 }}>
                <${TableHead} t=${t} cols=${COLS}
                  labels=${['Name', 'Closed as', 'Note', 'Closed', '']} />

                ${shown.length === 0
                  ? html`
                    <div style=${{
                      padding: '20px 16px', font: '400 11.5px/1.5 var(--font-brand)', color: t.n5
                    }}>Nothing closed as “${(TABS.find(x => x.key === tab) || {}).label}”.</div>`
                  : shown.map(r => {
                    const reason = reasonOf(r.reason);
                    return html`
                      <${Row} key=${r.kind + ':' + r.id} t=${t} cols=${COLS}>
                        <div>
                          <div style=${{ font: '500 12.5px/1.3 var(--font-brand)' }}>${r.name}</div>
                          <div style=${{ font: '400 10.5px/1.35 var(--font-brand)', color: t.n5, marginTop: 2 }}>
                            ${r.kind === 'client' ? 'Client' : 'Project'} · ${r.detail}
                          </div>
                        </div>

                        <div>
                          <span style=${{
                            display: 'inline-block', padding: '3px 9px', borderRadius: 'var(--r-pill)',
                            font: '600 10px/1.4 var(--font-brand)', whiteSpace: 'nowrap',
                            background: reason.tone === 'green' ? t.tintGreen : reason.tone === 'red' ? t.tintRed : t.tintAmber,
                            color: TONE[reason.tone]
                          }}>${reason.label}</span>
                        </div>

                        <div style=${{ font: '400 11px/1.45 var(--font-brand)', color: r.note ? t.n65 : t.n4 }}>
                          ${r.note || 'No note'}
                        </div>

                        <div style=${{ font: '400 11px/1.4 var(--font-brand)', color: t.n55 }}>
                          ${r.when}<br/>
                          <span style=${{ color: t.n4 }}>by ${r.by}</span>
                        </div>

                        <div style=${{ textAlign: 'right' }}>
                          ${(r.kind === 'project' || can(state, 'billing')) && html`
                            <${Pill} t=${t} onClick=${() => actions.reopen(r.kind, r.id, r.name)}
                              style=${{ font: '500 10.5px/1.2 var(--font-brand)', padding: '6px 11px' }}>
                              Reopen
                            </${Pill}>`}
                        </div>
                      </${Row}>`;
                  })}
              </div>
            </div>
          </div>`}

      <${FootNote} t=${t} style=${{ padding: '12px 0 0' }}>
        Reopening puts a client back in the directory with their projects,
        retainers and history intact, and the team sees their work again. A
        paused client is the usual case for that.
      </${FootNote}>
    </div>`;
}
