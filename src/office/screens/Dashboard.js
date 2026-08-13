/* Dashboard — the figures, what is urgent, first-month projects, the money,
   and the full project table. */

import { html } from '../../ui.js';
import { RED, AMBER, GREEN, mapColor, toneChip } from '../theme.js';
import {
  monthOneRows, serviceTabs, visibleProjects, SALES_BARS, projectKey
} from '../model.js';
import { dashboardCounts, deliveryByService } from '../metrics.js';
import { filtering } from '../filters.js';
import { Pill, Bar, StatStrip, TableHead, Row, SectionLabel, FootNote, FilterBar } from '../kit.js';
import { can } from '../permissions.js';
import { owed } from '../cadence.js';

const COLS = '1.7fr 1.1fr .6fr .8fr .9fr';

/* The two small controls on the end of a project row. */
const MINI = (t) => ({
  font: '600 10px/1.2 var(--font-brand)', padding: '4px 8px', borderRadius: 'var(--r-pill)',
  border: '1px solid ' + t.border, background: 'transparent', color: t.n5, cursor: 'pointer'
});

function Urgent({ t, state, go, openCall, openClient }) {
  /* Clients who have gone quiet come first and are counted live, because this
     is the alert that is easiest to not notice and most expensive to miss. */
  const quiet = owed(state).slice(0, 2).map(r => ({
    title: r.name + ' — ' + r.days + (r.days === 1 ? ' day' : ' days') + ' with no contact',
    sub: r.state === 'overdue'
      ? 'Well past the fortnight. ' + r.slot.label + ' is what is owed.'
      : 'Due a ' + r.slot.label.toLowerCase() + '. ' + r.note,
    actions: [
      { label: 'Book the call', solid: true, run: () => openCall(r.name, r.slot.purpose) },
      { label: 'Open client', run: () => openClient(r.id) }
    ]
  }));

  const cards = quiet.concat([
    {
      title: 'Kite & Co. — site QA pass',
      sub: 'Taha finished it · waiting on your review, 2 days',
      actions: [{ label: 'See tasks', run: () => go('tasks') }]
    },
    {
      title: 'Meridian — month 3 ends 31 Aug',
      sub: 'Renewal review not scheduled',
      actions: [{ label: 'Open upsell', run: () => go('sales') }]
    }
  ]).slice(0, 4);

  return html`
    <div style=${{ padding: '14px 20px', background: t.tint, borderBottom: '1px solid ' + t.border }}>
      <div style=${{
        display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12
      }}>
        <div style=${{ font: '600 11px/1 var(--font-brand)', color: RED }}>Urgent work and alerts</div>
        ${quiet.length > 0 && html`
          <button type="button" onClick=${() => go('keeping')} style=${{
            font: '500 10.5px/1 var(--font-brand)', color: t.n6, background: 'none',
            border: 'none', padding: 0, cursor: 'pointer'
          }}>Everyone I owe a call ›</button>`}
      </div>
      <div style=${{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: 8, marginTop: 10
      }}>
        ${cards.map(c => html`
          <div key=${c.title} style=${{
            background: t.panel, border: '1px solid ' + t.border, boxShadow: t.shadow,
            borderRadius: 'var(--r-xl)', padding: '10px 11px'
          }}>
            <div style=${{ font: '600 11.5px/1.3 var(--font-brand)' }}>${c.title}</div>
            <div style=${{ font: '400 10.5px/1.35 var(--font-brand)', color: t.n55, marginTop: 3 }}>${c.sub}</div>
            <div style=${{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
              ${c.actions.map(a => html`
                <${Pill} key=${a.label} t=${t} solid=${a.solid} onClick=${a.run}
                  style=${{ font: '500 10px/1.2 var(--font-brand)', padding: '5px 8px' }}>${a.label}</${Pill}>`)}
            </div>
          </div>`)}
      </div>
    </div>`;
}

export function Dashboard({ t, state, set, go, actions, openClient, openCall, openEntityForm, openRecord }) {
  const counts = dashboardCounts(state);
  const monthOne = monthOneRows(state);
  const tabs = serviceTabs(state);

  /* The service rail picks the discipline; the filter bar narrows within it. */
  const f = filtering(state, actions, 'projects', visibleProjects(state));
  const projects = f.rows;

  return html`
    <div>
      <${StatStrip} t=${t} cells=${[
        { label: 'Active projects', value: String(counts.activeProjects) },
        { label: 'Clients at risk', value: String(counts.atRisk), color: counts.atRisk ? RED : undefined },
        { label: 'Late tasks', value: String(counts.late), color: counts.late ? RED : undefined },
        { label: 'Upsell pipeline', value: '$4,310', color: GREEN }
      ]} />

      <${Urgent} t=${t} state=${state} go=${go} openCall=${openCall} openClient=${openClient} />

      <div style=${{
        display: 'flex', alignItems: 'center', gap: 16, padding: '0 20px',
        background: t.panel, borderBottom: '1px solid ' + t.border, flexWrap: 'wrap'
      }}>
        ${tabs.map(label => {
          const active = state.service === label;
          return html`
            <button key=${label} type="button" onClick=${() => set({ service: label })}
              style=${{
                padding: '12px 0', cursor: 'pointer', fontSize: '11.5px',
                fontFamily: 'var(--font-brand)', background: 'none',
                fontWeight: active ? 600 : 400, color: active ? t.ink : t.n55,
                border: 'none', borderBottom: '2px solid ' + (active ? t.solid : 'transparent')
              }}>${label}</button>`;
        })}
        <${Pill} t=${t} solid onClick=${() => openEntityForm('project')}
          style=${{ marginLeft: 'auto', font: '600 11px/1.25 var(--font-brand)', padding: '8px 13px' }}>
          + New project
        </${Pill}>
      </div>

      <div style=${{ padding: '14px 20px', background: t.panel, borderBottom: '1px solid ' + t.border }}>
        <div style=${{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
          <div style=${{ font: '600 12px/1.2 var(--font-brand)' }}>First month — initial phase</div>
          <div style=${{ font: '400 10.5px/1.2 var(--font-brand)', color: t.n45 }}>
            ${monthOne.length} project${monthOne.length === 1 ? '' : 's'} in month one
          </div>
        </div>
        <div style=${{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 8, marginTop: 10
        }}>
          ${monthOne.map(m => {
            const gate = toneChip(t, m.gateTone);
            return html`
              <div key=${m.name} class="of-card" role="button" tabindex="0"
                onClick=${() => openClient(m.client)}
                onKeyDown=${e => { if (e.key === 'Enter') { e.preventDefault(); openClient(m.client); } }}
                style=${{
                  border: '1px solid ' + t.border, borderRadius: 'var(--r-xl)',
                  padding: '11px 12px', background: t.panel, cursor: 'pointer'
                }}>
                <div style=${{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
                  <div style=${{ font: '600 12px/1.3 var(--font-brand)' }}>${m.name}</div>
                  <div style=${{
                    fontFamily: 'var(--font-brand)', fontWeight: 600, fontSize: '9.5px', lineHeight: 1.2,
                    whiteSpace: 'nowrap', padding: '3px 8px', borderRadius: 'var(--r-pill)',
                    background: gate.bg, color: gate.fg
                  }}>${m.gate}</div>
                </div>
                <div style=${{ font: '400 11px/1.4 var(--font-brand)', color: t.n6, marginTop: 4 }}>${m.step}</div>
                <div style=${{ display: 'flex', alignItems: 'center', gap: 9, marginTop: 8 }}>
                  <${Bar} t=${t} pct=${m.barWidth} color=${m.barColor} height=${6} style=${{ flex: 1 }} />
                  <div style=${{ font: '600 10px/1 var(--font-sans)', color: t.n5, whiteSpace: 'nowrap' }}>
                    ${m.pct} · ${m.days}
                  </div>
                </div>
              </div>`;
          })}
        </div>
      </div>

      <div style=${{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        background: t.panel, borderBottom: '1px solid ' + t.border
      }}>
        ${can(state, 'billing') && html`
        <div key="target" style=${{ padding: '14px 18px', borderRight: '1px dashed ' + t.borderDash }}>
          <${SectionLabel} t=${t}>Monthly target</${SectionLabel}>
          <div style=${{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 12 }}>
            <div style=${{
              width: 82, height: 82, borderRadius: '50%', flex: 'none',
              background: 'conic-gradient(' + t.accentFrom + ' 0% 21%, ' + t.n08 + ' 21% 100%)',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <div style=${{
                width: 60, height: 60, borderRadius: '50%', background: t.panel,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                font: '600 15px/1 var(--font-sans)'
              }}>21%</div>
            </div>
            <div>
              <div style=${{ font: '300 30px/1.05 var(--font-display)', letterSpacing: '-.03em' }}>$4,200</div>
              <div style=${{ font: '600 11px/1.3 var(--font-brand)', color: AMBER, marginTop: 4 }}>$15,800 to go</div>
              <div style=${{ font: '400 10.5px/1.4 var(--font-brand)', color: t.n5, marginTop: 4 }}>
                of the $20,000 monthly target
              </div>
            </div>
          </div>
        </div>

        <div key="money" style=${{ padding: '14px 18px', borderRight: '1px dashed ' + t.borderDash }}>
          <${SectionLabel} t=${t}>Where the money sits</${SectionLabel}>
          ${SALES_BARS.map(b => html`
            <div key=${b.label} style=${{ marginTop: 10 }}>
              <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span style=${{ font: '400 11px/1.2 var(--font-brand)', color: t.n65 }}>${b.label}</span>
                <span style=${{ font: '600 11px/1 var(--font-sans)' }}>${b.value}</span>
              </div>
              <${Bar} t=${t} pct=${b.pct + '%'} color=${b.color} style=${{ marginTop: 5 }} />
            </div>`)}
        </div>`}

        <div style=${{ padding: '14px 18px' }}>
          <${SectionLabel} t=${t}>Deliverables shipped vs owed</${SectionLabel}>
          ${deliveryByService(state).map(d => html`
            <div key=${d.name} style=${{ marginTop: 9 }}>
              <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                <span style=${{ font: '400 11px/1.2 var(--font-brand)', color: t.n65 }}>${d.name}</span>
                <span style=${{ font: '600 10.5px/1 var(--font-sans)', whiteSpace: 'nowrap', color: t.n5 }}>
                  ${d.count} · ${d.left}
                </span>
              </div>
              <${Bar} t=${t} pct=${d.barWidth} color=${d.barColor} style=${{ marginTop: 5 }} />
            </div>`)}
          <div style=${{ font: '400 10.5px/1.45 var(--font-brand)', color: t.n45, marginTop: 10 }}>
            Counted from the live board — every tick moves these.
          </div>
        </div>
      </div>

      <${FilterBar} t=${t} ...${f.bar} />

      <div class="of-scroll">
        <div style=${{ minWidth: 720 }}>
          <${TableHead} t=${t} cols=${COLS} labels=${['Project', 'Status', 'Health', 'Deadline', 'Owner']} />
          ${projects.length === 0 && html`
            <${FootNote} t=${t}>No projects match those filters.</${FootNote}>`}
          ${projects.map(p => html`
            <${Row} key=${p.name} t=${t} cols=${COLS} onClick=${() => openClient(p.client)}>
              <div>
                <div style=${{ font: '600 12.5px/1.25 var(--font-brand)' }}>${p.name}</div>
                <div style=${{ font: '400 10.5px/1.3 var(--font-brand)', color: t.n5, marginTop: 2 }}>${p.sub}</div>
              </div>
              <div style=${{ fontSize: 11, fontWeight: 500, color: mapColor(t, p.statusColor) }}>${p.status}</div>
              <div style=${{ font: '700 15px/1 var(--font-sans)', color: mapColor(t, p.healthColor) }}>${p.health}</div>
              <div style=${{ fontSize: 11, fontWeight: 500, color: mapColor(t, p.dueColor) }}>${p.due}</div>
              <div style=${{
                font: '400 11px/1.2 var(--font-brand)', color: t.n6,
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8
              }}>
                ${p.owner}
                <span style=${{ display: 'flex', gap: 4 }}>
                  <button type="button" onClick=${e => { e.stopPropagation(); openRecord('projects', p.__index, p.name, [
                    { key: 'name', label: 'Project', value: p.name },
                    { key: 'status', label: 'Status', value: p.status },
                    { key: 'due', label: 'Deadline', value: p.due },
                    { key: 'owner', label: 'Owner', value: p.owner }
                  ]); }} style=${MINI(t)}>Edit</button>
                  <button type="button" title="Close this project off"
                    onClick=${e => { e.stopPropagation();
                      actions.openCloseForm('project', projectKey(p), p.name, p.client); }}
                    style=${MINI(t)}>Close</button>
                </span>
              </div>
            </${Row}>`)}
        </div>
      </div>
    </div>`;
}
