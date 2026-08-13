/* The live project workspace: questionnaire gate, goals, the month-one runbook
   as it actually stands, the two delivery tracks, rankings and reporting. */

import { html } from '../../ui.js';
import { RED, AMBER, GREEN } from '../theme.js';
import { LIVE_STAGES, TRACK_WORK, RANK_ROWS } from '../data.js';
import { Pill, TableHead, Row, FootNote, CardTitle, Tick, Field, GhostButton, StatStrip } from '../kit.js';

const TRACK_COLS = '1.6fr .8fr .6fr';
const RANK_COLS = '1.8fr .6fr .6fr .8fr';
const REPORT_COLS = '1.6fr .8fr .9fr .9fr';

export function Project({ t, state, set, go, actions }) {
  const stage = state.stage;

  return html`
    <div>
      <div style=${{
        padding: '12px 20px', background: t.panel, borderBottom: '1px solid ' + t.border,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap'
      }}>
        <button type="button" onClick=${() => go('dashboard')} style=${{
          font: '400 10.5px/1 var(--font-sans)', color: t.n45, cursor: 'pointer',
          background: 'none', border: 'none', padding: 0
        }}>‹ PROJECTS / SEO / HALCYON DENTAL</button>
        <${Pill} t=${t} onClick=${() => go('client', 'halcyon')}>Open client profile</${Pill}>
      </div>

      <div style=${{ padding: '14px 20px', background: t.panel, borderBottom: '1px solid ' + t.border }}>
        <${CardTitle}>Client questionnaire</${CardTitle}>
        ${state.questionnaire
          ? html`
            <div style=${{
              marginTop: 10, padding: '12px 14px', border: '1px solid ' + t.edgeGreen,
              borderRadius: 'var(--r-xl)', background: t.tintGreen, display: 'flex',
              justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap'
            }}>
              <div>
                <div style=${{ font: '600 12px/1.35 var(--font-brand)' }}>Halcyon — SEO questionnaire.pdf</div>
                <div style=${{ font: '400 10.5px/1.4 var(--font-brand)', color: t.n6, marginTop: 3 }}>
                  Detected on upload. Project start recorded and the 24-hour keyword clock opened automatically.
                </div>
              </div>
              <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n45, whiteSpace: 'nowrap' }}>09:12 · 4 AUG</div>
            </div>`
          : html`
            <div role="button" tabindex="0"
              onClick=${actions.attachQuestionnaire}
              onKeyDown=${e => { if (e.key === 'Enter') { e.preventDefault(); actions.attachQuestionnaire(); } }}
              style=${{
                marginTop: 10, border: '1px dashed ' + t.n28, borderRadius: 'var(--r-xl)',
                padding: 22, textAlign: 'center', cursor: 'pointer'
              }}>
              <div style=${{ font: '600 12.5px/1.35 var(--font-brand)' }}>Drop the completed questionnaire here</div>
              <div style=${{ font: '400 11px/1.5 var(--font-brand)', color: t.n55, marginTop: 5 }}>
                Nothing starts until this arrives. The moment it does, the keyword deadline is set
                for 24 hours later and Ahmed is assigned.
              </div>
            </div>`}
      </div>

      <div style=${{
        padding: '14px 20px 10px', display: 'flex',
        alignItems: 'baseline', justifyContent: 'space-between', gap: 12
      }}>
        <${CardTitle}>Goals</${CardTitle}>
        <button type="button" onClick=${() => go('intake')} style=${{
          font: '600 11px/1.25 var(--font-brand)', color: t.n4, cursor: 'pointer',
          background: 'none', border: 'none'
        }}>VIEW INTAKE FORM ›</button>
      </div>

      ${state.goals.map((g, i) => html`
        <div key=${i} style=${{
          display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 20px',
          borderTop: '1px dashed ' + t.borderDash, background: t.panel
        }}>
          <${Tick} t=${t} done=${g.done} size=${17} onClick=${() => actions.toggleGoal(i)} />
          <div style=${{ flex: 1 }}>
            <div style=${{
              font: '500 12.5px/1.35 var(--font-brand)',
              color: g.done ? t.n45 : t.ink, textDecoration: g.done ? 'line-through' : 'none'
            }}>${g.text}</div>
            <div style=${{ font: '400 10.5px/1.35 var(--font-brand)', color: t.n5, marginTop: 3 }}>${g.meta}</div>
          </div>
          <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n45, whiteSpace: 'nowrap', marginTop: 3 }}>${g.progress}</div>
          <${GhostButton} t=${t} onClick=${() => actions.removeGoal(i)} style=${{ marginTop: 1 }}>Remove</${GhostButton}>
        </div>`)}

      <div style=${{
        display: 'flex', gap: 8, padding: '12px 20px',
        borderTop: '1px solid ' + t.border, background: t.panel
      }}>
        <${Field} t=${t} value=${state.goalDraft}
          onChange=${v => set({ goalDraft: v })}
          onKeyDown=${e => { if (e.key === 'Enter') actions.addGoal(); }}
          placeholder="Add a goal and press enter" style=${{ flex: 1 }} />
        <${Pill} t=${t} solid onClick=${actions.addGoal} style=${{ padding: '9px 13px' }}>Add goal</${Pill}>
      </div>

      <${CardTitle} style=${{ padding: '16px 20px 10px', borderTop: '1px solid ' + t.border }}>
        Month one runbook
      </${CardTitle}>

      ${LIVE_STAGES.map((st, i) => {
        const skipped = !!state.projSkipped[st.id];
        const done = i < stage;
        const current = i === stage;
        return html`
          <div key=${st.id} style=${{
            display: 'grid', gridTemplateColumns: 'auto 1fr auto', gap: 14, padding: '13px 20px',
            borderTop: '1px dashed ' + t.borderDash, alignItems: 'flex-start',
            background: current ? t.tint : t.panel, opacity: skipped ? 0.45 : 1
          }}>
            <div style=${{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, paddingTop: 3 }}>
              <div style=${{
                width: 11, height: 11, borderRadius: '50%',
                background: skipped ? t.n25 : done ? GREEN : current ? t.solid : t.n25
              }}></div>
              <div style=${{ font: '500 9px/1 var(--font-sans)', color: t.n35 }}>${i + 1}</div>
            </div>

            <div>
              <div style=${{ font: '600 13px/1.35 var(--font-brand)' }}>${st.name}</div>
              <div style=${{ font: '400 11.5px/1.5 var(--font-brand)', color: t.n6, marginTop: 3, maxWidth: 620 }}>${st.note}</div>
              <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n4, marginTop: 8 }}>
                ${skipped ? 'Skipped for this client' : done ? 'Complete' : st.waiting}
              </div>
            </div>

            <div style=${{ textAlign: 'right' }}>
              <div style=${{
                fontFamily: 'var(--font-sans)', fontWeight: 700, fontSize: 10, whiteSpace: 'nowrap',
                color: current ? AMBER : done ? GREEN : t.n45
              }}>${done ? 'Done' : st.clock}</div>
              ${current && !skipped && html`
                <div style=${{ marginTop: 9 }}>
                  <${Pill} t=${t} solid onClick=${actions.advanceStage}
                    style=${{ font: '500 10.5px/1.2 var(--font-brand)', padding: '6px 10px' }}>${st.action}</${Pill}>
                </div>`}
              <div style=${{ marginTop: 7 }}>
                <${Pill} t=${t} onClick=${() => actions.toggleProjSkip(st.id)}
                  style=${{ font: '500 10px/1.2 var(--font-brand)', padding: '5px 9px' }}>
                  ${skipped ? 'Unskip' : 'Skip'}
                </${Pill}>
              </div>
            </div>
          </div>`;
      })}

      <div class="of-two-col" style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderTop: '1px solid ' + t.border }}>
        ${[['Track A — content', TRACK_WORK.content, true], ['Track B — technical and authority', TRACK_WORK.technical, false]]
          .map(([title, rows, divider]) => html`
            <div key=${title} style=${{ borderRight: divider ? '1px solid ' + t.border : 'none', minWidth: 0 }}>
              <${CardTitle} style=${{ padding: '14px 20px 8px' }}>${title}</${CardTitle}>
              ${rows.map(w => html`
                <div key=${w.name} style=${{
                  display: 'grid', gridTemplateColumns: TRACK_COLS, padding: '10px 20px',
                  borderTop: '1px dashed ' + t.borderDash, alignItems: 'center', gap: 8, background: t.panel
                }}>
                  <div style=${{ font: '500 12px/1.35 var(--font-brand)' }}>${w.name}</div>
                  <div style=${{ font: '400 11px/1.35 var(--font-brand)', color: t.n6 }}>${w.state}</div>
                  <div style=${{ font: '400 10px/1.3 var(--font-sans)', color: t.n45 }}>${w.owner} · ${w.due}</div>
                </div>`)}
            </div>`)}
      </div>

      <div style=${{
        padding: '14px 20px 10px', borderTop: '1px solid ' + t.border,
        display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap'
      }}>
        <${CardTitle}>Rankings — tracking set up 4 Aug</${CardTitle}>
        <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n4 }}>BASELINE ONLY, FIRST MOVEMENT DAY 14</div>
      </div>
      <div class="of-scroll">
        <div style=${{ minWidth: 560 }}>
          <${TableHead} t=${t} cols=${RANK_COLS} labels=${['Keyword', 'At start', 'Now', 'Source']} />
          ${RANK_ROWS.map(r => html`
            <${Row} key=${r.term} t=${t} cols=${RANK_COLS} style=${{ padding: '10px 20px' }}>
              <div style=${{ font: '500 12px/1.3 var(--font-brand)' }}>${r.term}</div>
              <div style=${{ font: '400 12px/1 var(--font-sans)', color: t.n5 }}>${r.start}</div>
              <div style=${{ font: '700 12px/1 var(--font-sans)' }}>${r.now}</div>
              <div style=${{ font: '400 11px/1.3 var(--font-brand)', color: t.n6 }}>${r.src}</div>
            </${Row}>`)}
        </div>
      </div>
      <${FootNote} t=${t} style=${{ padding: '12px 20px', maxWidth: 720 }}>
        Positions come from Semrush where a tracking project exists, and from Search Console
        average position everywhere else. Both land in the monthly report automatically alongside
        sessions, conversions and Google Business activity.
      </${FootNote}>

      <div style=${{
        padding: '16px 20px 10px', borderTop: '1px solid ' + t.border,
        display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap'
      }}>
        <${CardTitle}>Reporting</${CardTitle}>
        <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n4 }}>BASELINES NOW · REPORT DRAFTS DAY 23</div>
      </div>

      <${StatStrip} t=${t} cells=${[
        { label: 'Organic sessions', value: '—', note: 'GA4 · Baseline set 4 aug' },
        { label: 'Impressions', value: '4.6k', note: 'Search console · baseline' },
        { label: 'Calls from search', value: '9', note: 'Google business · baseline' },
        { label: 'Work logged', value: String(state.logEntries.length + 3), note: 'Items this month' }
      ]} />

      <div class="of-scroll">
        <div style=${{ minWidth: 640 }}>
          <${TableHead} t=${t} cols=${REPORT_COLS} labels=${['Report', 'Sent', 'Status', 'Client response']} />

          <${Row} t=${t} cols=${REPORT_COLS}>
            <div>
              <div style=${{ font: '500 12px/1.3 var(--font-brand)' }}>Month 1 report</div>
              <div style=${{ font: '400 10px/1.3 var(--font-sans)', color: t.n42, marginTop: 3 }}>
                AUTO-DRAFTS FROM LOGGED WORK ON DAY 23
              </div>
            </div>
            <div style=${{ font: '400 11.5px/1.3 var(--font-brand)', color: t.n6 }}>Not sent</div>
            <div style=${{
              font: '600 9.5px/1 var(--font-sans)', padding: '4px 7px', borderRadius: 'var(--r-pill)',
              justifySelf: 'start', whiteSpace: 'nowrap', background: t.n08, color: t.n6
            }}>Queued · day 23</div>
            <${Pill} t=${t} onClick=${() => go('builder')}
              style=${{ font: '500 10.5px/1.2 var(--font-brand)', padding: '6px 10px', justifySelf: 'start' }}>
              Preview builder
            </${Pill}>
          </${Row}>

          <${Row} t=${t} cols=${REPORT_COLS}>
            <div>
              <div style=${{ font: '500 12px/1.3 var(--font-brand)' }}>Keyword map</div>
              <div style=${{ font: '400 10px/1.3 var(--font-sans)', color: t.n42, marginTop: 3 }}>148 KEYWORDS · 6 CLUSTERS</div>
            </div>
            <div style=${{ font: '400 11.5px/1.3 var(--font-brand)', color: t.n6 }}>4 Aug</div>
            <div style=${{
              font: '600 9.5px/1 var(--font-sans)', padding: '4px 7px', borderRadius: 'var(--r-pill)',
              justifySelf: 'start', whiteSpace: 'nowrap', background: t.n08, color: t.n6
            }}>Sent</div>
            <div style=${{ font: '500 11px/1.2 var(--font-brand)', color: RED }}>Waiting 2 days</div>
          </${Row}>

          <${Row} t=${t} cols=${REPORT_COLS}>
            <div>
              <div style=${{ font: '500 12px/1.3 var(--font-brand)' }}>Website audit</div>
              <div style=${{ font: '400 10px/1.3 var(--font-sans)', color: t.n42, marginTop: 3 }}>
                Releases 48H after keyword approval
              </div>
            </div>
            <div style=${{ font: '400 11.5px/1.3 var(--font-brand)', color: t.n6 }}>Not started</div>
            <div style=${{
              font: '600 9.5px/1 var(--font-sans)', padding: '4px 7px', borderRadius: 'var(--r-pill)',
              justifySelf: 'start', whiteSpace: 'nowrap', background: t.n08, color: t.n6
            }}>Queued</div>
            <div style=${{ font: '400 11px/1.2 var(--font-brand)', color: t.n45 }}>—</div>
          </${Row}>
        </div>
      </div>

      <${FootNote} t=${t} style=${{ padding: '12px 20px 20px' }}>
        Everything sent to the client from this project is listed here with the date and whether
        they answered. The reply clock on each row is what feeds the client's health and renewal scores.
      </${FootNote}>
    </div>`;
}
