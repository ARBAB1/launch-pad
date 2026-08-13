/* Keeping in touch — who is owed a call, and how the month is shaping up.

   Sorted worst first on purpose. The list you open every Monday should start
   with the client you are closest to losing, not the one whose name begins
   with A. */

import { html } from '../../ui.js';
import { RED, AMBER, GREEN } from '../theme.js';
import { board, workload, settings, SLOTS, DEFAULTS } from '../cadence.js';
import { Pill, SectionLabel, FootNote, TableHead, Row, StatStrip } from '../kit.js';

const COLS = '1.5fr .6fr 1.6fr 130px';

const TONE = { overdue: RED, due: AMBER, ok: GREEN };
const WORD = { overdue: 'Overdue', due: 'Due', ok: 'Fine' };

export function Keeping({ t, state, actions }) {
  const rows = board(state);
  const cfg = settings(state);
  const load = workload(state);

  const overdue = rows.filter(r => r.state === 'overdue').length;
  const due = rows.filter(r => r.state === 'due').length;

  return html`
    <div style=${{ padding: '16px 20px' }}>
      <${StatStrip} t=${t} cells=${[
        { label: 'Gone quiet', value: String(overdue), color: overdue ? RED : undefined,
          note: 'over ' + cfg.urgent + ' days' },
        { label: 'Due a call', value: String(due), color: due ? AMBER : undefined,
          note: 'over ' + cfg.gap + ' days' },
        { label: 'Calls a month', value: String(load.perMonth),
          note: cfg.perMonth + ' each across ' + load.clients + ' clients' },
        { label: 'Which is a week of', value: String(load.perWeek), note: 'calls' }
      ]} />

      ${load.heavy && html`
        <div style=${{
          marginTop: 12, padding: '11px 14px', borderRadius: 'var(--r-xl)',
          background: t.tintAmber, border: '1px solid ' + t.edgeAmber,
          font: '400 11.5px/1.55 var(--font-brand)', color: t.n7
        }}>
          <strong>${load.perWeek} calls a week</strong> across ${load.clients} clients is a lot
          to hold on your own. Either drop the target to one call a month for the
          steady clients, or put a second name on the calls — the owner column
          below is who would take them.
        </div>`}

      <${SectionLabel} t=${t} style=${{ marginTop: 22 }}>Every client, worst first</${SectionLabel}>

      <div style=${{
        marginTop: 10, border: '1px solid ' + t.border, borderRadius: 'var(--r-xl)',
        background: t.panel, overflow: 'hidden'
      }}>
        <div class="of-scroll">
          <div style=${{ minWidth: 700 }}>
            <${TableHead} t=${t} cols=${COLS} labels=${['Client', 'Last spoke', 'Where it stands', '']} />

            ${rows.length === 0
              ? html`<${FootNote} t=${t}>No live clients yet.</${FootNote}>`
              : rows.map(r => html`
                <${Row} key=${r.id} t=${t} cols=${COLS}
                  bg=${r.state === 'overdue' ? t.tintRed : r.state === 'due' ? t.tintAmber : t.panel}>
                  <div>
                    <button type="button" onClick=${() => actions.openClient(r.id)} style=${{
                      font: '600 12.5px/1.3 var(--font-brand)', background: 'none', border: 'none',
                      padding: 0, cursor: 'pointer', color: 'inherit', textAlign: 'left'
                    }}>${r.name}</button>
                    <div style=${{ font: '400 10.5px/1.35 var(--font-brand)', color: t.n5, marginTop: 2 }}>
                      ${r.owner}${r.renews ? ' · renews ' + r.renews : ''}
                    </div>
                  </div>

                  <div>
                    <div style=${{
                      fontFamily: 'var(--font-sans)', fontWeight: 700, fontSize: 17,
                      color: TONE[r.state]
                    }}>${r.days}d</div>
                    <div style=${{ font: '600 9px/1.3 var(--font-sans)', color: t.n4, marginTop: 2 }}>
                      ${WORD[r.state].toUpperCase()}
                    </div>
                  </div>

                  <div style=${{ font: '400 11.5px/1.45 var(--font-brand)', color: t.n7 }}>
                    ${r.note}
                    ${r.renewingSoon && html`
                      <div style=${{ font: '400 10.5px/1.4 var(--font-brand)', color: t.n5, marginTop: 2 }}>
                        Renewal is close — make this the review call.
                      </div>`}
                  </div>

                  <div style=${{ textAlign: 'right' }}>
                    <${Pill} t=${t} solid=${r.state !== 'ok'}
                      title=${'Book the ' + r.slot.label.toLowerCase() + ' — ' + r.slot.blurb}
                      onClick=${() => actions.openCall(r.name, r.slot.purpose)}
                      style=${{
                        font: '500 10.5px/1.2 var(--font-brand)', padding: '6px 11px',
                        whiteSpace: 'nowrap'
                      }}>
                      Book ${r.slot.key === 'review' ? 'review' : 'check-in'}
                    </${Pill}>
                  </div>
                </${Row}>`)}
          </div>
        </div>
      </div>

      <${SectionLabel} t=${t} style=${{ marginTop: 24 }}>The two calls</${SectionLabel}>
      <div style=${{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: 10, marginTop: 10
      }}>
        ${SLOTS.map(sl => html`
          <div key=${sl.key} style=${{
            border: '1px solid ' + t.border, borderRadius: 'var(--r-xl)',
            background: t.panel, padding: '13px 15px'
          }}>
            <div style=${{ font: '600 12.5px/1.3 var(--font-brand)' }}>${sl.label}</div>
            <div style=${{ font: '400 11.5px/1.55 var(--font-brand)', color: t.n65, marginTop: 5 }}>
              ${sl.why}
            </div>
          </div>`)}
      </div>

      <${FootNote} t=${t} style=${{ padding: '14px 0 0' }}>
        A client counts as spoken to when a call is dialled here, or when anyone
        on the team logs contact against them — the counter does not care who did
        it. A call sitting in the diary counts too, until the silence passes
        ${cfg.urgent} days, at which point a future date stops being good enough.
        Chasing starts at ${cfg.gap} days${cfg.gap === DEFAULTS.gap ? '' : ' (changed from ' + DEFAULTS.gap + ')'};
        an admin can move both on Settings.
      </${FootNote}>
    </div>`;
}
