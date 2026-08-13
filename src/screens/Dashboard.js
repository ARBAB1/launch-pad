/* "My day" — today's queue, the week board, what you logged, and the read-only
   client strip down the right. */

import { html, Badge, Button, Card, Checkbox, SegmentedProgress, T, FLUSH_CARD } from '../ui.js';
import { queueRows, weekRows, clientRows, logRows } from '../model.js';

function Progress({ segments, count }) {
  return html`
    <div style=${{ display: 'flex', alignItems: 'center', gap: 9, marginTop: 8 }}>
      <div style=${{ flex: 1 }}>
        <${SegmentedProgress} segments=${segments} height=${10} gap=${4} />
      </div>
      <div style=${T.num}>${count}</div>
    </div>`;
}

function TodayCard({ rows, doneToday, onToggle, onLog }) {
  return html`
    <${Card} ...${FLUSH_CARD}>
      <div style=${{ padding: '13px 16px', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
        <div style=${T.cardTitle}>Assigned to you today</div>
        <div style=${{ font: '400 10.5px/1.2 var(--font-brand)', color: 'rgba(20,33,58,.45)' }}>
          ${doneToday} of ${rows.length} ticked off
        </div>
      </div>

      ${rows.map(q => html`
        <div key=${q.key} class="lp-queue-row" style=${{
          display: 'grid', gridTemplateColumns: '22px 1fr auto', gap: 11,
          padding: '11px 16px', alignItems: 'center', ...T.dashedRow
        }}>
          <${Checkbox} checked=${q.done} onChange=${() => onToggle(q.key)} size=${18} />
          <div style=${{ minWidth: 0 }}>
            <div style=${{ ...T.rowTitle, textDecoration: q.strike, color: q.textColor }}>${q.what}</div>
            <div style=${{ ...T.rowMeta, marginTop: 3 }}>${q.client} · ${q.month} · ${q.note}</div>
          </div>
          <div class="lp-queue-actions" style=${{ display: 'flex', alignItems: 'center', gap: 11 }}>
            <${Badge} tone=${q.dueTone}>${q.due}</${Badge}>
            <${Button} variant="secondary" size="sm" onClick=${() => onLog(q.logTarget)}>Log work</${Button}>
          </div>
        </div>`)}

      <div style=${T.footNote}>
        Ticking an item tells the office it is done. Logging work records what you actually
        produced — that is what goes into the client report.
      </div>
    </${Card}>`;
}

function WeekCard({ rows, onToggle }) {
  const cols = '1.9fr 1fr .8fr .8fr';
  return html`
    <${Card} ...${FLUSH_CARD}>
      <div style=${{ padding: '13px 16px', ...T.cardTitle }}>This week</div>
      <div class="lp-table-scroll">
        <div>
          <div style=${{
            display: 'grid', gridTemplateColumns: cols, padding: '8px 16px',
            background: 'var(--grey-100)', borderTop: '1px solid var(--grey-300)',
            borderBottom: '1px solid var(--grey-300)',
            font: '600 11px/1.25 var(--font-brand)', color: 'rgba(20,33,58,.45)'
          }}>
            <div>Deliverable</div><div>Client</div><div>Due</div><div>State</div>
          </div>

          ${rows.map(w => html`
            <div key=${w.key} class="lp-row-click" role="button" tabindex="0"
              title=${w.done ? 'Mark as not done' : 'Mark as done'}
              onClick=${() => onToggle(w.key)}
              onKeyDown=${e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onToggle(w.key); } }}
              style=${{
                display: 'grid', gridTemplateColumns: cols, padding: '11px 16px',
                borderBottom: '1px dashed var(--grey-300)', alignItems: 'center', gap: 8, cursor: 'pointer'
              }}>
              <div style=${{ font: '500 12px/1.35 var(--font-brand)', textDecoration: w.strike, color: w.textColor }}>${w.what}</div>
              <div style=${{ font: '400 11px/1.3 var(--font-brand)', color: 'rgba(20,33,58,.6)' }}>${w.client}</div>
              <div style=${{ font: '600 11px/1.3 var(--font-brand)', color: w.dueColor }}>${w.due}</div>
              <div style=${{ justifySelf: 'start' }}><${Badge} tone=${w.tone}>${w.state}</${Badge}></div>
            </div>`)}
        </div>
      </div>
    </${Card}>`;
}

function LoggedCard({ rows }) {
  return html`
    <${Card} ...${FLUSH_CARD}>
      <div style=${{ padding: '13px 16px', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <div style=${T.cardTitle}>Work you logged</div>
        <div style=${{ font: '400 10.5px/1.2 var(--font-brand)', color: 'rgba(20,33,58,.45)' }}>
          ${rows.length} entries feed the client reports
        </div>
      </div>
      ${rows.length === 0
        ? html`<div style=${T.footNote}>Nothing logged yet. Use “Log work” on any item above.</div>`
        : rows.map((l, i) => html`
          <div key=${i} style=${{
            display: 'grid', gridTemplateColumns: '1.6fr 1fr .7fr', padding: '10px 16px',
            alignItems: 'center', gap: 8, ...T.dashedRow
          }}>
            <div style=${{ font: '500 12px/1.35 var(--font-brand)' }}>${l.what}</div>
            <div style=${{ font: '400 11px/1.3 var(--font-brand)', color: 'rgba(20,33,58,.6)' }}>${l.client}</div>
            <div style=${{ font: '400 10.5px/1.3 var(--font-sans)', color: 'rgba(20,33,58,.45)' }}>${l.when}</div>
          </div>`)}
    </${Card}>`;
}

function ClientsCard({ rows }) {
  return html`
    <${Card} ...${FLUSH_CARD}>
      <div style=${{ padding: '13px 16px', ...T.cardTitle }}>Your clients</div>
      ${rows.map(c => html`
        <div key=${c.name} style=${{ padding: '12px 16px', ...T.dashedRow }}>
          <div style=${{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
            <div style=${{ font: '600 12.5px/1.3 var(--font-brand)' }}>${c.name}</div>
            <${Badge} tone="tint">${c.month}</${Badge}>
          </div>
          <div style=${{ font: '400 11px/1.4 var(--font-brand)', color: 'rgba(20,33,58,.55)', marginTop: 4 }}>${c.next}</div>
          <${Progress} segments=${c.segments} count=${c.count} />
        </div>`)}
      <div style=${T.footNote}>
        You only see the clients you are on, and only the work assigned to you. Pricing,
        contracts and sales stay with the office.
      </div>
    </${Card}>`;
}

function BlockedPanel({ waiting }) {
  return html`
    <${Card} tone="panel">
      <div style=${{ font: '600 12px/1.2 var(--font-brand)' }}>What is blocking you</div>
      ${waiting.map((w, i) => html`
        <div key=${i} style=${{ marginTop: 10, padding: '10px 11px', borderRadius: 'var(--r-xl)', background: 'rgba(255,255,255,.09)' }}>
          <div style=${{ font: '600 11.5px/1.35 var(--font-brand)' }}>${w.title}</div>
          <div style=${{ font: '400 10.5px/1.45 var(--font-brand)', color: 'rgba(255,255,255,.66)', marginTop: 3 }}>${w.body}</div>
        </div>`)}
      <div style=${{ font: '400 10.5px/1.5 var(--font-brand)', color: 'rgba(255,255,255,.5)', marginTop: 11 }}>
        Raise anything here and it lands on Hamza's queue, not in a chat thread.
      </div>
    </${Card}>`;
}

function MonthCard({ stats }) {
  return html`
    <${Card}>
      <div style=${T.cardTitle}>Your month</div>
      ${stats.map(st => html`
        <div key=${st.label} style=${{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, marginTop: 9 }}>
          <div style=${{ font: '400 11.5px/1.4 var(--font-brand)', color: 'rgba(20,33,58,.6)' }}>${st.label}</div>
          <div style=${{ font: '600 12px/1 var(--font-sans)' }}>${st.value}</div>
        </div>`)}
      <div style=${{ font: '400 10.5px/1.5 var(--font-brand)', color: 'rgba(20,33,58,.45)', marginTop: 11 }}>
        The office sees the same figures. Nothing here is editable after it is logged.
      </div>
    </${Card}>`;
}

export function Dashboard({ shared, p, doneToday, onToggle, onLog }) {
  return html`
    <div class="lp-dash-grid" style=${{
      display: 'grid', gridTemplateColumns: '1.55fr 1fr', gap: 14,
      padding: '16px 24px 24px', alignItems: 'start'
    }}>
      <div style=${{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
        <${TodayCard} rows=${queueRows(shared, p)} doneToday=${doneToday} onToggle=${onToggle} onLog=${onLog} />
        <${WeekCard} rows=${weekRows(shared, p)} onToggle=${onToggle} />
        <${LoggedCard} rows=${logRows(shared, p)} />
      </div>

      <div style=${{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
        <${ClientsCard} rows=${clientRows(p)} />
        <${BlockedPanel} waiting=${p.waiting} />
        <${MonthCard} stats=${p.stats} />
      </div>
    </div>`;
}
