/* Capacity, Invoices, Approvals and Retainers — the four operational tables. */

import { html } from '../../ui.js';
import { RED, AMBER, GREEN, loadColor, toneChip } from '../theme.js';
import { INVOICE_ROWS, APPROVAL_QUEUE } from '../data.js';
import { recordRows, allRetainers, clientName } from '../model.js';
import { capacity } from '../metrics.js';
import { filtering } from '../filters.js';
import { awaitingOffice } from '../../shared/actions.js';
import { can } from '../permissions.js';
import { Pill, Bar, StatStrip, TableHead, Row, FootNote, Dot, GhostButton, FilterBar } from '../kit.js';

/* --------------------------------------------------------------- capacity */

export function Capacity({ t, state }) {
  const rows = capacity(state);
  return html`
    <div>
      <div style=${{
        padding: '14px 20px', background: t.panel, borderBottom: '1px solid ' + t.border,
        font: '400 11.5px/1.5 var(--font-brand)', color: t.n6, maxWidth: 720
      }}>
        Load is counted from the work actually open against each person, at four hours a job
        against a forty-hour week. Anything over 100% will slip unless something moves.
      </div>

      ${rows.map(c => {
        const color = loadColor(c.load);
        return html`
          <div key=${c.name} class="of-cap-row" style=${{
            display: 'grid', gridTemplateColumns: '1.1fr 1.4fr 1.5fr', padding: '14px 20px',
            background: t.panel, borderBottom: '1px dashed ' + t.borderDash,
            alignItems: 'center', gap: 16
          }}>
            <div style=${{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <${Dot} color=${c.color} initials=${c.initials} />
              <div>
                <div style=${{ font: '600 12.5px/1.25 var(--font-brand)' }}>${c.name}</div>
                <div style=${{ font: '400 10.5px/1.3 var(--font-brand)', color: t.n5, marginTop: 2 }}>${c.role}</div>
              </div>
            </div>
            <div>
              <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span style=${{ font: '400 11px/1.2 var(--font-brand)', color: t.n6 }}>${c.hours}</span>
                <span style=${{ font: '700 12px/1 var(--font-sans)' }}>${c.load}%</span>
              </div>
              <${Bar} t=${t} pct=${Math.min(c.load, 100) + '%'} color=${color} height=${9} style=${{ marginTop: 7 }} />
            </div>
            <div>
              <div style=${{ font: '400 11.5px/1.45 var(--font-brand)', color: t.n65 }}>${c.items}</div>
              <div style=${{ font: '600 11px/1.4 var(--font-brand)', marginTop: 5, color }}>
                ${c.verdict}${c.lateCount ? ' · ' + c.lateCount + ' late' : ''}
              </div>
            </div>
          </div>`;
      })}

      <${FootNote} t=${t}>
        Before you take on new work, this is the screen to check. It is also what the assistant
        reads when it suggests moving a job from one person to another.
      </${FootNote}>
    </div>`;
}

/* --------------------------------------------------------------- invoices */

const INV_COLS = '.8fr 1.2fr 1.4fr .7fr .7fr .9fr 52px';

export function Invoices({ t, state, actions, openRecord }) {
  const all = recordRows(state, 'invoices', INVOICE_ROWS);
  const f = filtering(state, actions, 'invoices', all);
  const rows = f.rows;
  const sum = pred => all.filter(pred)
    .reduce((n, r) => n + (parseInt(r.amount.replace(/[^0-9]/g, ''), 10) || 0), 0);
  const money = n => '$' + n.toLocaleString('en-US');

  return html`
    <div>
      <${StatStrip} t=${t} cells=${[
        { label: 'Paid this month', value: money(sum(r => r.tone === 'green')) },
        { label: 'Scheduled', value: money(sum(r => r.state === 'Scheduled')) },
        { label: 'Overdue', value: money(sum(r => r.tone === 'red')), color: RED },
        { label: 'In query', value: money(sum(r => r.tone === 'amber')), color: AMBER }
      ]} />

      <${FilterBar} t=${t} ...${f.bar} />

      <div class="of-scroll">
        <div style=${{ minWidth: 820 }}>
          <${TableHead} t=${t} cols=${INV_COLS}
            labels=${['Ref', 'Client', 'For', 'Amount', 'Due', 'Status', '']} />
          ${rows.length === 0 && html`
            <${FootNote} t=${t}>No invoices match those filters.</${FootNote}>`}
          ${rows.map(i => {
            const chip = toneChip(t, i.tone);
            return html`
              <${Row} key=${i.ref} t=${t} cols=${INV_COLS}>
                <div style=${{ font: '500 11px/1 var(--font-sans)', color: t.n5 }}>${i.ref}</div>
                <div style=${{ font: '600 12.5px/1.25 var(--font-brand)' }}>${i.client}</div>
                <div style=${{ font: '400 11.5px/1.35 var(--font-brand)', color: t.n65 }}>${i.what}</div>
                <div style=${{ font: '700 12px/1 var(--font-sans)' }}>${i.amount}</div>
                <div style=${{ font: '400 11px/1.3 var(--font-brand)', color: t.n6 }}>${i.due}</div>
                <div style=${{
                  fontFamily: 'var(--font-sans)', fontWeight: 600, fontSize: '9.5px',
                  padding: '4px 7px', borderRadius: 'var(--r-pill)', justifySelf: 'start',
                  whiteSpace: 'nowrap', background: chip.bg, color: chip.fg
                }}>${i.state}</div>
                <div style=${{ justifySelf: 'end' }}>
                  <${GhostButton} t=${t} onClick=${() => openRecord('invoices', i.__index, i.ref, [
                    { key: 'client', label: 'Client', value: i.client },
                    { key: 'what', label: 'For', value: i.what },
                    { key: 'amount', label: 'Amount', value: i.amount },
                    { key: 'due', label: 'Due', value: i.due },
                    { key: 'state', label: 'Status', value: i.state }
                  ])}>Edit</${GhostButton}>
                </div>
              </${Row}>`;
          })}
        </div>
      </div>

      <${FootNote} t=${t}>
        An overdue invoice pulls the client's health score down the same way silence does —
        money and mood usually move together.
      </${FootNote}>
    </div>`;
}

/* -------------------------------------------------------------- approvals */

const APP_COLS = '1.9fr 1fr 1.3fr .7fr .8fr';

export function Approvals({ t, state, actions }) {
  const cleared = state.approvalsCleared || {};
  /* Keep the seed index on the row so clearing still targets the right one. */
  const open = APPROVAL_QUEUE.map((a, i) => ({ ...a, __i: i })).filter(a => !cleared[a.__i]);
  const f = filtering(state, actions, 'approvals', open);
  const shown = f.rows;
  const blocking = open.filter(a => a.tone === 'red').length;

  /* Deadline moves raised from the team app land here as real approvals. */
  const moves = state.shared ? state.shared.moveRequests.filter(r => r.state === 'open') : [];

  /* And work the team has sent up that has not gone on to the client. It used
     to sit inside one client's month, so it was only ever found by opening that
     client — which meant a mockup finished on Friday could wait until someone
     wandered past it. */
  const waiting = state.shared ? awaitingOffice(state.shared) : [];

  return html`
    <div>
      <div style=${{
        padding: '14px 20px', background: t.panel, borderBottom: '1px solid ' + t.border,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap'
      }}>
        <div style=${{ font: '400 11.5px/1.5 var(--font-brand)', color: t.n6, maxWidth: 620 }}>
          ${(open.length + moves.length + waiting.length) + ' thing' +
            (open.length + moves.length + waiting.length === 1 ? ' is' : 's are') +
            ' sitting with you. ' + blocking + ' of them ' + (blocking === 1 ? 'is' : 'are') +
            ' stopping someone else from working, which is where 17% of all project time goes.'}
        </div>
        <${Pill} t=${t} solid onClick=${actions.batchApprove}>Batch review</${Pill}>
      </div>

      ${waiting.length > 0 && html`
        <div>
          <div style=${{
            padding: '10px 20px', background: t.tableHead, borderBottom: '1px solid ' + t.border,
            font: '600 11px/1.25 var(--font-brand)', color: t.n45
          }}>Work the team has sent up — not yet with the client</div>

          ${waiting.map(f => html`
            <div key=${f.id} style=${{
              display: 'grid', gridTemplateColumns: '1.9fr 1fr 1.3fr .7fr .8fr', padding: '13px 20px',
              borderBottom: '1px dashed ' + t.borderDash, alignItems: 'center', gap: 12,
              borderLeft: '2px solid ' + t.solid, background: t.tint
            }}>
              <div>
                <div style=${{ font: '600 12.5px/1.35 var(--font-brand)' }}>${f.name}</div>
                <div style=${{ font: '400 10.5px/1.3 var(--font-brand)', color: t.n5, marginTop: 3 }}>
                  from ${f.sentBy}${f.taskName ? ' · for “' + f.taskName + '”' : ''}
                </div>
              </div>
              <div style=${{ font: '400 11.5px/1.35 var(--font-brand)', color: t.n65 }}>
                ${clientName(state, f.clientId)}
              </div>
              <div style=${{ font: '400 11px/1.4 var(--font-brand)', color: t.n6 }}>
                ${f.note || f.kind} · month ${f.month}
              </div>
              <div style=${{ fontFamily: 'var(--font-sans)', fontWeight: 700, fontSize: 11, color: t.n5 }}>${f.when}</div>
              <div style=${{ display: 'flex', gap: 6, justifySelf: 'start', flexWrap: 'wrap' }}>
                <${Pill} t=${t} onClick=${() => actions.openClient(f.clientId)}
                  style=${{ font: '500 10.5px/1.2 var(--font-brand)', padding: '6px 10px' }}>Look at it</${Pill}>
                ${can(state, 'sendFiles') && html`
                  <${Pill} t=${t} solid onClick=${() => actions.releaseToClient(f)}
                    style=${{ font: '500 10.5px/1.2 var(--font-brand)', padding: '6px 10px' }}>Send on</${Pill}>`}
              </div>
            </div>`)}
        </div>`}

      ${moves.length > 0 && html`
        <div>
          <div style=${{
            padding: '10px 20px', background: t.tableHead, borderBottom: '1px solid ' + t.border,
            font: '600 11px/1.25 var(--font-brand)', color: t.n45
          }}>Deadline moves asked for by the team</div>

          ${moves.map(r => html`
            <div key=${r.id} style=${{
              display: 'grid', gridTemplateColumns: '1.9fr 1fr 1.3fr .7fr .8fr', padding: '13px 20px',
              borderBottom: '1px dashed ' + t.borderDash, alignItems: 'center', gap: 12,
              borderLeft: '2px solid ' + AMBER, background: t.tintAmber
            }}>
              <div>
                <div style=${{ font: '600 12.5px/1.35 var(--font-brand)' }}>${r.what}</div>
                <div style=${{ font: '400 10.5px/1.3 var(--font-brand)', color: t.n5, marginTop: 3 }}>from ${r.by}</div>
              </div>
              <div style=${{ font: '400 11.5px/1.35 var(--font-brand)', color: t.n65 }}>${r.client}</div>
              <div style=${{ font: '400 11px/1.4 var(--font-brand)', color: t.n6 }}>${r.reason}</div>
              <div style=${{ fontFamily: 'var(--font-sans)', fontWeight: 700, fontSize: 11, color: AMBER }}>${r.when}</div>
              <div style=${{ display: 'flex', gap: 6, justifySelf: 'start', flexWrap: 'wrap' }}>
                <${Pill} t=${t} solid onClick=${() => actions.settleMoveRequest(r, 'approved')}
                  style=${{ font: '500 10.5px/1.2 var(--font-brand)', padding: '6px 10px' }}>Move it</${Pill}>
                <${Pill} t=${t} onClick=${() => actions.settleMoveRequest(r, 'declined')}
                  style=${{ font: '500 10.5px/1.2 var(--font-brand)', padding: '6px 10px' }}>Hold</${Pill}>
              </div>
            </div>`)}
        </div>`}

      ${open.length > 0 && html`<${FilterBar} t=${t} ...${f.bar} />`}

      <div class="of-scroll">
        <div style=${{ minWidth: 800 }}>
          ${open.length === 0
            ? (moves.length + waiting.length === 0
                ? html`<${FootNote} t=${t}>Nothing is waiting on you. Good week to ask for an upsell.</${FootNote}>`
                : null)
            : shown.length === 0
            ? html`<${FootNote} t=${t}>Nothing matches those filters.</${FootNote}>`
            : shown.map((a) => html`
              <div key=${a.__i} style=${{
                display: 'grid', gridTemplateColumns: APP_COLS, padding: '13px 20px',
                borderBottom: '1px dashed ' + t.borderDash, alignItems: 'center', gap: 12,
                borderLeft: '2px solid ' + (a.tone === 'red' ? RED : a.tone === 'amber' ? AMBER : 'transparent'),
                background: a.tone === 'red' ? t.tintRed : t.panel
              }}>
                <div>
                  <div style=${{ font: '600 12.5px/1.35 var(--font-brand)' }}>${a.what}</div>
                  <div style=${{ font: '400 10.5px/1.3 var(--font-brand)', color: t.n5, marginTop: 3 }}>from ${a.from}</div>
                </div>
                <div style=${{ font: '400 11.5px/1.35 var(--font-brand)', color: t.n65 }}>${a.client}</div>
                <div style=${{ font: '400 11px/1.4 var(--font-brand)', color: t.n6 }}>${a.holdsUp}</div>
                <div style=${{
                  fontFamily: 'var(--font-sans)', fontWeight: 700, fontSize: 11, whiteSpace: 'nowrap',
                  color: a.tone === 'red' ? RED : a.tone === 'amber' ? AMBER : t.n6
                }}>${a.waited}</div>
                <${Pill} t=${t} solid onClick=${() => actions.clearApproval(a.__i, a)}
                  style=${{ font: '500 10.5px/1.2 var(--font-brand)', padding: '6px 10px', justifySelf: 'start' }}>
                  ${a.kind}
                </${Pill}>
              </div>`)}
        </div>
      </div>

      <${FootNote} t=${t}>
        Anything that needs your word before it can move ends up here — team work, AI drafts,
        and client sends. The wait column is what feeds your own reliability score on the reports page.
      </${FootNote}>
    </div>`;
}

/* -------------------------------------------------------------- retainers */

const RET_COLS = '1.2fr 1.2fr .9fr .8fr .8fr .8fr .9fr 52px';

export function Retainers({ t, state, actions, openRecord }) {
  const all = recordRows(state, 'retainers', allRetainers(state));
  const f = filtering(state, actions, 'retainers', all);
  const rows = f.rows;
  const locked = all.reduce((n, r) => n + (parseInt(r.value.replace(/[^0-9]/g, ''), 10) || 0), 0);

  return html`
    <div>
      <${StatStrip} t=${t} cells=${[
        { label: 'Long-term contracts', value: String(all.length) },
        { label: 'Locked in monthly', value: '$' + locked.toLocaleString('en-US') },
        { label: 'Expiring this month', value: String(all.filter(r => r.state === 'Expiring this month').length), color: RED },
        { label: 'Expiring next month', value: String(all.filter(r => r.state === 'Next month').length), color: AMBER }
      ]} />

      <${FilterBar} t=${t} ...${f.bar} />

      <div class="of-scroll">
        <div style=${{ minWidth: 940 }}>
          <${TableHead} t=${t} cols=${RET_COLS}
            labels=${['Client', 'Plan', 'Sold', 'Term', 'Value', 'Ends', 'Status', '']} />
          ${rows.length === 0 && html`
            <${FootNote} t=${t}>No retainers match those filters.</${FootNote}>`}
          ${rows.map(r => {
            const chip = toneChip(t, r.tone);
            return html`
              <${Row} key=${r.client + r.plan} t=${t} cols=${RET_COLS}>
                <div style=${{ font: '600 12.5px/1.25 var(--font-brand)' }}>${r.client}</div>
                <div style=${{ font: '400 11.5px/1.35 var(--font-brand)', color: t.n65 }}>${r.plan}</div>
                <div style=${{ font: '400 11px/1.3 var(--font-brand)', color: t.n6 }}>${r.sold}</div>
                <div style=${{ font: '400 11px/1.3 var(--font-brand)', color: t.n6 }}>${r.term}</div>
                <div>
                  <div style=${{ font: '700 12px/1 var(--font-sans)' }}>${r.value}</div>
                  <div style=${{ font: '400 10px/1.3 var(--font-sans)', color: t.n42, marginTop: 3 }}>${r.total} SOLD</div>
                </div>
                <div>
                  <div style=${{ font: '500 11.5px/1.2 var(--font-brand)' }}>${r.ends}</div>
                  <div style=${{ font: '400 10px/1.3 var(--font-sans)', color: t.n42, marginTop: 3 }}>${r.daysLeft} days left</div>
                </div>
                <div style=${{
                  fontFamily: 'var(--font-sans)', fontWeight: 600, fontSize: '9.5px',
                  padding: '4px 7px', borderRadius: 'var(--r-pill)', justifySelf: 'start',
                  whiteSpace: 'nowrap', background: chip.bg, color: chip.fg
                }}>${r.state}</div>
                <div style=${{ justifySelf: 'end' }}>
                  <${GhostButton} t=${t} onClick=${() => openRecord('retainers', r.__index, r.client, [
                    { key: 'plan', label: 'Plan', value: r.plan },
                    { key: 'term', label: 'Term', value: r.term },
                    { key: 'value', label: 'Value', value: r.value },
                    { key: 'ends', label: 'Ends', value: r.ends },
                    { key: 'state', label: 'Status', value: r.state }
                  ])}>Edit</${GhostButton}>
                </div>
              </${Row}>`;
          })}
        </div>
      </div>

      <${FootNote} t=${t}>
        Every long-term sale lives here: what it was, when you sold it, what it was worth and
        when it runs out. Anything ending inside sixty days automatically appears in the
        renewals board on the sales screen.
      </${FootNote}>
    </div>`;
}
