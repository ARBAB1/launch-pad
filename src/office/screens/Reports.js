/* Reports — did we keep our word, who kept it, and where the time actually went. */

import { html } from '../../ui.js';
import { RED, AMBER, GREEN, scoreColor } from '../theme.js';
import { KPI_PERIODS, TIME_SPLIT, SERVICE_HEALTH } from '../data.js';
import { reportKpi } from '../metrics.js';
import { filtering } from '../filters.js';
import { Pill, Bar, TableHead, Row, CardTitle, FootNote, FilterBar } from '../kit.js';

const PEOPLE_COLS = '1.3fr .6fr .6fr .7fr 1.4fr';

export function Reports({ t, state, set, actions }) {
  const kpi = reportKpi(state);
  const f = filtering(state, actions, 'reports', kpi.people);

  return html`
    <div>
      <div style=${{
        display: 'flex', gap: 6, padding: '12px 20px', background: t.panel,
        borderBottom: '1px solid ' + t.border, flexWrap: 'wrap'
      }}>
        ${Object.keys(KPI_PERIODS).map(p => html`
          <${Pill} key=${p} t=${t} solid=${state.period === p} onClick=${() => set({ period: p })}
            style=${{ padding: '7px 12px' }}>${p}</${Pill}>`)}
      </div>

      <div style=${{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
        background: t.panel, borderBottom: '1px solid ' + t.border
      }}>
        <div style=${{ padding: '14px 20px', borderRight: '1px dashed ' + t.borderDash }}>
          <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n45 }}>Commitments kept</div>
          <div style=${{
            fontFamily: 'var(--font-sans)', fontWeight: 700, fontSize: 24, lineHeight: 1.2,
            marginTop: 6, color: kpi.keptColor
          }}>${kpi.keptPct}</div>
          <div style=${{ font: '400 10.5px/1.3 var(--font-brand)', color: t.n5, marginTop: 3 }}>
            ${kpi.decided
              ? kpi.kept + ' of ' + kpi.decided + ' settled on time · ' + kpi.open + ' still open'
              : 'nothing has come due yet · ' + kpi.open + ' open'}
          </div>
        </div>

        ${[
          { label: 'Late right now', value: kpi.slipped, note: 'open and past the date' },
          { label: 'Assign to deliver', value: kpi.avgTurnaround, note: 'historic average' },
          { label: 'Client reply time', value: kpi.clientWait, note: 'historic average' },
          { label: 'Revenue vs target', value: kpi.revenue, note: 'of ' + kpi.target }
        ].map((c, i) => html`
          <div key=${c.label} style=${{
            padding: '14px 20px', borderRight: i === 3 ? 'none' : '1px dashed ' + t.borderDash
          }}>
            <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n45 }}>${c.label}</div>
            <div style=${{ font: '300 34px/1.05 var(--font-display)', letterSpacing: '-.03em', marginTop: 6 }}>${c.value}</div>
            <div style=${{ font: '400 10.5px/1.3 var(--font-brand)', color: t.n5, marginTop: 3 }}>${c.note}</div>
          </div>`)}
      </div>

      <div style=${{
        padding: '16px 20px 10px', display: 'flex',
        alignItems: 'baseline', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap'
      }}>
        <${CardTitle}>Who kept their word</${CardTitle}>
        <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n4 }}>
          COUNTED FROM THE LIVE BOARD
        </div>
      </div>

      <${FilterBar} t=${t} ...${f.bar} />

      <div class="of-scroll">
        <div style=${{ minWidth: 700 }}>
          <${TableHead} t=${t} cols=${PEOPLE_COLS}
            labels=${['Person', 'Assigned', 'On time', 'Turnaround', 'Reliability']} />
          ${f.rows.length === 0 && html`
            <${FootNote} t=${t}>Nobody matches that filter.</${FootNote}>`}
          ${f.rows.map(p => html`
            <${Row} key=${p.name} t=${t} cols=${PEOPLE_COLS} style=${{ gap: 10 }}>
              <div>
                <div style=${{ font: '600 12.5px/1.25 var(--font-brand)' }}>${p.name}</div>
                <div style=${{ font: '400 10.5px/1.3 var(--font-brand)', color: t.n5, marginTop: 2 }}>${p.role}</div>
              </div>
              <div style=${{ font: '700 13px/1 var(--font-sans)' }}>${p.assigned}</div>
              <div style=${{ font: '700 13px/1 var(--font-sans)' }}>${p.onTime}</div>
              <div style=${{ font: '500 12px/1 var(--font-sans)' }}>${p.turnaround}</div>
              <div style=${{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <${Bar} t=${t} pct=${(p.bar || 0) + '%'} color=${scoreColor(p.bar || 0)} height=${8} style=${{ flex: 1 }} />
                <span style=${{ font: '700 11px/1 var(--font-sans)', whiteSpace: 'nowrap' }}>
                  ${p.bar === null ? '—' : p.bar + '%'}
                </span>
              </div>
            </${Row}>`)}
        </div>
      </div>

      <${FootNote} t=${t} style=${{ padding: '10px 20px 0' }}>
        Commitments, on-time counts and reliability are counted from the live board — tick
        something off in the team app and these move. Turnaround, client reply time and revenue
        are the period's historic figures; the app keeps no timestamps to recompute them from.
      </${FootNote}>

      <div class="of-two-col" style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderTop: '1px solid ' + t.border }}>
        <div style=${{ padding: '16px 20px', borderRight: '1px solid ' + t.border, minWidth: 0 }}>
          <${CardTitle}>Where the time actually goes</${CardTitle}>
          <div style=${{
            marginTop: 12, display: 'grid', gridTemplateColumns: '1fr auto', gap: '0 12px',
            font: '400 11.5px/2 var(--font-brand)', borderTop: '1px solid ' + t.border
          }}>
            ${TIME_SPLIT.flatMap(([k, v], i) => {
              const edge = { borderBottom: i < TIME_SPLIT.length - 1 ? '1px dashed ' + t.borderDash : 'none' };
              return [
                html`<div key=${k + 'k'} style=${edge}>${k}</div>`,
                html`<div key=${k + 'v'} style=${{ ...edge, fontFamily: 'var(--font-sans)', fontWeight: 700, textAlign: 'right' }}>${v}</div>`
              ];
            })}
          </div>
          <div style=${{ font: '400 11.5px/1.55 var(--font-brand)', color: t.n55, marginTop: 12 }}>
            Nearly half of every project is spent waiting — a third of that on you.
            Approvals are the cheapest place to get faster.
          </div>
        </div>

        <div style=${{ padding: '16px 20px', minWidth: 0 }}>
          <${CardTitle}>Service health</${CardTitle}>
          <div style=${{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 11 }}>
            ${SERVICE_HEALTH.map(s => html`
              <div key=${s.label}>
                <div style=${{ display: 'flex', justifyContent: 'space-between', font: '400 11.5px/1 var(--font-brand)', gap: 8 }}>
                  <span>${s.label}</span>
                  <span style=${{ fontFamily: 'var(--font-sans)', fontWeight: 700 }}>${s.pct}% on time</span>
                </div>
                <${Bar} t=${t} pct=${s.pct + '%'}
                  color=${s.pct >= 85 ? GREEN : s.pct >= 70 ? AMBER : RED} style=${{ marginTop: 5 }} />
              </div>`)}
          </div>
          <div style=${{ font: '400 11.5px/1.55 var(--font-brand)', color: t.n55, marginTop: 14 }}>
            Website work is the drag. Design rounds and client sign-off both take longer than the
            process assumes — worth re-timing those steps rather than pushing harder.
          </div>
        </div>
      </div>
    </div>`;
}
