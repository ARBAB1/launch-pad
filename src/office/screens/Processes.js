/* Processes — the SOP step tables per service, plus the month-one runbook that
   explains how each stage is triggered by the one before it. */

import { html } from '../../ui.js';
import { GREEN, AMBER, toneChip } from '../theme.js';
import { PROCESS_TABS, RUNBOOK_TAB, RUNBOOK } from '../data.js';
import { processSteps } from '../model.js';
import { Pill, TableHead, Row, FootNote, CardTitle } from '../kit.js';

const STEP_COLS = '.4fr 2.2fr 1fr .8fr .8fr';

const GATE_TONE = { Approval: 'amber', Client: 'red', Evidence: 'plain', Upsell: 'green' };

export function Processes({ t, state, set, actions }) {
  const isRunbook = state.process === RUNBOOK_TAB;

  return html`
    <div>
      <div style=${{
        display: 'flex', gap: 6, padding: '12px 20px', background: t.panel,
        borderBottom: '1px solid ' + t.border, flexWrap: 'wrap'
      }}>
        ${PROCESS_TABS.map(p => html`
          <${Pill} key=${p} t=${t} solid=${state.process === p} onClick=${() => set({ process: p })}
            style=${{ font: '500 11px/1.2 var(--font-brand)', padding: '6px 11px' }}>${p}</${Pill}>`)}
      </div>

      ${isRunbook
        ? html`
          <div>
            <div style=${{ padding: '14px 20px', background: t.panel, borderBottom: '1px solid ' + t.border }}>
              <${CardTitle}>Month one, every new SEO client</${CardTitle}>
              <div style=${{ font: '400 11.5px/1.5 var(--font-brand)', color: t.n6, marginTop: 5, maxWidth: 760 }}>
                Each stage is triggered by the one before it, not by a calendar. Uploading the
                questionnaire starts the clock; every client approval releases the next deadline.
                Skip any stage for a returning client and the chain re-times itself.
              </div>
            </div>

            ${RUNBOOK.map((r, i) => {
              const skipped = !!state.skipped[r.id];
              return html`
                <div key=${r.id} style=${{
                  display: 'grid', gridTemplateColumns: 'auto 1fr auto', gap: 14, padding: '14px 20px',
                  borderBottom: '1px dashed ' + t.borderDash, alignItems: 'flex-start',
                  background: r.state === 'current' && !skipped ? t.tint : t.panel,
                  opacity: skipped ? 0.45 : 1
                }}>
                  <div style=${{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, paddingTop: 3 }}>
                    <div style=${{
                      width: 11, height: 11, borderRadius: '50%',
                      background: skipped ? t.n25 : r.state === 'done' ? GREEN : r.state === 'current' ? t.solid : t.n25
                    }}></div>
                    <div style=${{ font: '500 9px/1 var(--font-sans)', color: t.n35 }}>${i + 1}</div>
                  </div>

                  <div>
                    <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n45 }}>${r.trigger}</div>
                    <div style=${{ font: '600 13px/1.35 var(--font-brand)', marginTop: 5 }}>${r.name}</div>
                    <div style=${{ font: '400 11.5px/1.5 var(--font-brand)', color: t.n6, marginTop: 4, maxWidth: 620 }}>${r.detail}</div>
                    <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n4, marginTop: 8 }}>${r.owner} · ${r.when}</div>
                  </div>

                  <div style=${{ textAlign: 'right' }}>
                    <div style=${{
                      fontFamily: 'var(--font-sans)', fontWeight: 700, fontSize: 10, whiteSpace: 'nowrap',
                      color: r.state === 'current' ? AMBER : r.state === 'done' ? GREEN : t.n45
                    }}>${r.clock}</div>
                    <div style=${{ marginTop: 9 }}>
                      <${Pill} t=${t} onClick=${() => actions.toggleSkip(r.id)}
                        style=${{ font: '500 10px/1.2 var(--font-brand)', padding: '5px 9px' }}>
                        ${skipped ? 'Unskip' : 'Skip'}
                      </${Pill}>
                    </div>
                  </div>
                </div>`;
            })}

            <div style=${{ padding: '14px 20px', background: t.panel }}>
              <${CardTitle}>What the month-one report pulls in</${CardTitle}>
              <div style=${{ font: '400 11.5px/1.6 var(--font-brand)', color: t.n6, marginTop: 6, maxWidth: 760 }}>
                Search Console impressions, clicks and average position · Analytics sessions and
                conversions · Google Business calls, direction requests and post reach · tracked
                keyword positions from Semrush · every backlink, fix, blog post and file logged
                against the project. Drafted seven days before month end so there is time to check it.
              </div>
              <div style=${{ font: '400 11.5px/1.6 var(--font-brand)', color: t.n6, marginTop: 10, maxWidth: 760 }}>
                From month two the runbook drops away and the project runs on deliverables alone,
                with the risk score watching whether the numbers keep improving.
              </div>
            </div>
          </div>`
        : html`
          <div>
            <div class="of-scroll">
              <div style=${{ minWidth: 700 }}>
                <${TableHead} t=${t} cols=${STEP_COLS}
                  labels=${['#', 'Step', 'Default owner', 'Due', 'Gate']} />
                ${processSteps(state).map(st => {
                  const chip = toneChip(t, GATE_TONE[st.gate] || 'plain');
                  return html`
                    <${Row} key=${st.n} t=${t} cols=${STEP_COLS}>
                      <div style=${{ font: '500 11px/1 var(--font-sans)', color: t.n45 }}>${st.n}</div>
                      <div style=${{ font: '500 12px/1.3 var(--font-brand)' }}>${st.name}</div>
                      <div style=${{ font: '400 11px/1.3 var(--font-brand)', color: t.n6 }}>${st.owner}</div>
                      <div style=${{ font: '400 11px/1.3 var(--font-brand)' }}>${st.due}</div>
                      <div style=${{
                        fontFamily: 'var(--font-sans)', fontWeight: 600, fontSize: '9.5px',
                        padding: '4px 6px', borderRadius: 'var(--r-pill)', justifySelf: 'start',
                        whiteSpace: 'nowrap', background: chip.bg, color: chip.fg
                      }}>${st.gate || '—'}</div>
                    </${Row}>`;
                })}
              </div>
            </div>
            <${FootNote} t=${t}>
              Gates hold the next step until they clear. Editing a process changes future months,
              never work already in flight.
            </${FootNote}>
          </div>`}
    </div>`;
}
