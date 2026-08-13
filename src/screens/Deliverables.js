/* "Deliverables" — everything assigned to this person, or everything on their
   clients. You can tick work off; deadlines belong to the office, so moving one
   is a request rather than an edit.

   Once something is done there is a place to attach what you produced. That is
   the evidence the office puts in the client's monthly report, so the prompt to
   attach appears the moment the work is ticked. */

import { html, Badge, Button, Card, Checkbox, Chip, Icon, T, FLUSH_CARD } from '../ui.js';
import { deliverableRows } from '../model.js';
import { isDelivered } from '../shared/actions.js';
import { filtering } from '../filters.js';
import { FilterBar } from '../filterbar.js';

const MINE_COLS = '1.9fr 1fr .8fr .9fr 118px';
const ALL_COLS = '1.7fr 1fr .9fr .8fr .9fr 118px';

function Attachments({ files }) {
  if (!files.length) return null;
  return html`
    <div style=${{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
      ${files.map((f, i) => {
        /* Attaching is a submission to the office, not a delivery. Showing both
           the same way told people the client had their file when only the
           office did. */
        const sent = isDelivered(f);
        const state = sent ? 'Sent to the client' : 'With the office — not sent to the client yet';
        return html`
        <span key=${i} title=${state + (f.note ? ' · ' + f.note : '')} style=${{
          display: 'inline-flex', alignItems: 'center', gap: 5,
          font: '500 10px/1.2 var(--font-sans)', padding: '4px 9px 4px 7px',
          borderRadius: 'var(--r-pill)',
          background: sent ? 'var(--success-50)' : 'var(--warning-50)',
          color: sent ? 'var(--success-500)' : 'var(--warning-500)'
        }}>
          <${Icon} name="paperclip" size=${11} />${f.name}${sent ? ' · sent' : ''}
        </span>`;
      })}
    </div>`;
}

export function Deliverables({ state, shared, p, actions, onToggle, onRequestMove, onAttach }) {
  const scope = state.delivScope || 'mine';
  const all = deliverableRows(shared, p, scope);
  const f = filtering(state, actions, 'deliverables', all);
  const rows = f.rows;
  const cols = scope === 'clients' ? ALL_COLS : MINE_COLS;

  const mineCount = deliverableRows(shared, p, 'mine').length;
  const allCount = deliverableRows(shared, p, 'clients').length;

  return html`
    <div style=${{ padding: '16px 0 24px' }}>
      <div style=${{ display: 'flex', gap: 6, padding: '0 24px 12px', flexWrap: 'wrap' }}>
        <${Chip} selected=${scope === 'mine'}
          onClick=${() => actions.setScope('mine')}>Assigned to me ${mineCount}</${Chip}>
        <${Chip} selected=${scope === 'clients'}
          onClick=${() => actions.setScope('clients')}>All clients ${allCount}</${Chip}>
      </div>

      <${FilterBar} ...${f.bar} searchLabel=${f.bar.def.searchLabel} />

      <div style=${{ padding: '0 24px' }}>
      <${Card} ...${FLUSH_CARD}>
        <div class="lp-table-scroll">
          <div>
            <div style=${{ display: 'grid', gridTemplateColumns: cols, ...T.tableHead }}>
              <div>Deliverable</div>
              <div>Client</div>
              ${scope === 'clients' && html`<div>Owner</div>`}
              <div>Deadline</div><div>State</div><div></div>
            </div>

            ${rows.length === 0 && html`
              <div style=${{ ...T.footNote, borderTop: 'none', background: 'transparent' }}>
                Nothing matches those filters.
              </div>`}

            ${rows.map(dl => html`
              <div key=${dl.key} style=${{
                display: 'grid', gridTemplateColumns: cols, padding: '11px 16px',
                borderBottom: '1px dashed var(--grey-300)', alignItems: 'center', gap: 10
              }}>
                <div style=${{ display: 'flex', alignItems: 'flex-start', gap: 10, minWidth: 0 }}>
                  <div style=${{ paddingTop: 1 }}
                    title=${dl.canToggle ? undefined
                      : dl.isMine ? dl.finishedBy + ' marked this done — ask the office to reopen it'
                      : 'This is ' + dl.owner + '’s to tick off'}>
                    <${Checkbox} checked=${dl.done}
                      disabled=${!dl.canToggle}
                      onChange=${() => dl.canToggle && onToggle(dl.key)} size=${18} />
                  </div>
                  <div style=${{ minWidth: 0 }}>
                    <div style=${{ font: '500 12px/1.35 var(--font-brand)', textDecoration: dl.strike, color: dl.textColor }}>
                      ${dl.what}
                    </div>
                    <${Attachments} files=${dl.attachments} />
                  </div>
                </div>

                <div style=${{ font: '400 11px/1.3 var(--font-brand)', color: 'rgba(20,33,58,.6)' }}>${dl.client}</div>

                ${scope === 'clients' && html`
                  <div style=${{
                    font: '400 11px/1.3 var(--font-brand)',
                    color: dl.isMine ? 'var(--blue-600)' : 'rgba(20,33,58,.6)',
                    fontWeight: dl.isMine ? 600 : 400
                  }}>${dl.isMine ? 'You' : dl.owner}</div>`}

                <div>
                  <div style=${{ font: '600 11px/1.3 var(--font-brand)', color: dl.dueColor }}>${dl.due}</div>
                  <div style=${{ font: '400 9.5px/1.3 var(--font-sans)', color: 'rgba(20,33,58,.4)', marginTop: 2 }}>Set by ${dl.setBy}</div>
                </div>

                <div style=${{ justifySelf: 'start' }}><${Badge} tone=${dl.tone}>${dl.state}</${Badge}></div>

                <div style=${{ justifySelf: 'end' }}>
                  ${!dl.isMine
                    ? html`<span style=${{ font: '400 10px/1.3 var(--font-sans)', color: 'rgba(20,33,58,.35)' }}>
                        ${dl.owner}'s
                      </span>`
                    : dl.done
                      ? html`
                        <${Button} variant=${dl.attachments.length ? 'secondary' : 'primary'} size="sm"
                          onClick=${() => onAttach(dl)}>
                          ${dl.attachments.length ? 'Attach more' : 'Attach work'}
                        </${Button}>`
                      : html`
                        <${Button} variant="secondary" size="sm"
                          disabled=${dl.requested}
                          onClick=${() => onRequestMove(dl)}>
                          ${dl.requested ? 'Requested' : 'Ask to move'}
                        </${Button}>`}
                </div>
              </div>`)}
          </div>
        </div>

        <div style=${{ ...T.footNote, borderTop: 'none', padding: '12px 16px' }}>
          ${scope === 'clients'
            ? 'Everything on your clients this month, whoever is carrying it. You can only tick off and attach to your own work.'
            : 'Tick work off, then attach what you produced — that file goes to the office, and it is what they put in the client’s monthly report. It has not gone to the client until they send it. Deadlines are set by Abdul Ahad or Hamza; “Ask to move” sends them a request.'}
        </div>
      </${Card}>

      ${state.requestSent && html`
        <div role="status" style=${{
          marginTop: 12, padding: '11px 14px', borderRadius: 'var(--r-pill)',
          background: 'var(--blue-50)', border: '1px solid rgba(22,104,227,.18)',
          font: '500 11.5px/1.4 var(--font-brand)', color: 'var(--blue-600)'
        }}>${state.requestSent}</div>`}
      </div>
    </div>`;
}
