/* Inbox — Outlook mail and OpenPhone calls, matched to clients, each with one
   assistant ask you can accept, edit or decline. */

import { html } from '../../ui.js';
import { RED, AMBER, GREEN } from '../theme.js';
import { INBOX_THREADS, ASK_FOR } from '../data.js';
import { can } from '../permissions.js';
import { filtering } from '../filters.js';
import { Pill, FootNote, FilterBar } from '../kit.js';
import { approvalMatches } from '../approvals.js';

const FLAG_COLOR = { red: RED, amber: AMBER, green: GREEN };

export function Inbox({ t, state, set, actions }) {
  const assistant = can(state, 'assistant');
  /* Which threads read like a client saying yes to something that is actually
     waiting on them. Deterministic, so it works with or without an AI key. */
  const matches = approvalMatches(state, INBOX_THREADS);
  const f = filtering(state, actions, 'inbox', INBOX_THREADS);
  const threads = f.rows;

  return html`
    <div>
      <${FilterBar} t=${t} ...${f.bar} />

      ${threads.length === 0 && html`
        <${FootNote} t=${t}>Nothing matches those filters.</${FootNote}>`}

      ${threads.map((th) => {
        const i = INBOX_THREADS.indexOf(th);
        const ask = ASK_FOR[i];
        const answer = state.askAnswered[i];
        return html`
          <div key=${i} style=${{
            padding: '13px 20px', borderBottom: '1px dashed ' + t.borderDash,
            borderLeft: '2px solid ' + (FLAG_COLOR[th.tone] || 'transparent'), background: t.panel
          }}>
            <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 14, flexWrap: 'wrap' }}>
              <div style=${{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                <div style=${{ font: '400 9.5px/1.4 var(--font-sans)', color: t.n42 }}>${th.channel}</div>
                <div style=${{ font: '600 12.5px/1.3 var(--font-brand)' }}>${th.client}</div>
                <div style=${{ font: '400 11px/1.3 var(--font-brand)', color: t.n5 }}>${th.who}</div>
              </div>
              <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n4, whiteSpace: 'nowrap' }}>${th.when}</div>
            </div>

            <div style=${{ font: '400 11.5px/1.55 var(--font-brand)', color: t.n7, marginTop: 5, maxWidth: 760 }}>
              ${th.preview}
            </div>

            <div style=${{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 9, flexWrap: 'wrap' }}>
              <div style=${{
                fontFamily: 'var(--font-sans)', fontWeight: 600, fontSize: '9.5px',
                color: FLAG_COLOR[th.tone] || t.n5
              }}>${th.flag}</div>
              <${Pill} t=${t} onClick=${() => actions.replyThread(th)}
                style=${{ font: '500 10px/1.2 var(--font-brand)', padding: '5px 9px' }}>Reply</${Pill}>
              <${Pill} t=${t} onClick=${() => actions.logOutcome(th)}
                style=${{ font: '500 10px/1.2 var(--font-brand)', padding: '5px 9px' }}>Log outcome</${Pill}>
              <${Pill} t=${t} onClick=${() => actions.threadToTask(th)}
                style=${{ font: '500 10px/1.2 var(--font-brand)', padding: '5px 9px' }}>Turn into a task</${Pill}>
              <${Pill} t=${t} onClick=${() => actions.openCall(th.client)}
                style=${{ font: '500 10px/1.2 var(--font-brand)', padding: '5px 9px' }}>Book a call</${Pill}>
            </div>

            ${matches[i] && !state.approvalDone[matches[i].work.id] && html`
              <div style=${{
                marginTop: 11, padding: '12px 14px', borderRadius: 'var(--r-xl)',
                border: '1px solid ' + t.edgeGreen, background: t.tintGreen
              }}>
                <div style=${{ font: '600 9.5px/1 var(--font-sans)', color: 'var(--success-500)' }}>
                  READS LIKE A SIGN-OFF
                </div>
                <div style=${{ font: '600 12.5px/1.45 var(--font-brand)', marginTop: 6 }}>
                  Did ${matches[i].who} approve “${matches[i].work.what}”?
                </div>
                <div style=${{ font: '400 11px/1.55 var(--font-brand)', color: t.n65, marginTop: 4 }}>
                  That deliverable is the one waiting on ${th.client}.
                  ${matches[i].next
                    ? ' Saying yes releases it and gives “' + matches[i].next.label + '” to ' +
                      matches[i].next.owner + ', who will be told straight away.'
                    : ' It is the last step on this template, so nothing new is raised.'}
                </div>
                <div style=${{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
                  <${Pill} t=${t} solid onClick=${() => actions.confirmApproval(matches[i])}
                    style=${{ font: '600 10.5px/1.2 var(--font-brand)', padding: '6px 11px' }}>
                    Yes — they approved it
                  </${Pill}>
                  <${Pill} t=${t} onClick=${() => actions.dismissApproval(matches[i])}
                    style=${{ font: '500 10.5px/1.2 var(--font-brand)', padding: '6px 11px' }}>
                    Not this
                  </${Pill}>
                </div>
                <div style=${{ font: '400 10px/1.45 var(--font-brand)', color: t.n5, marginTop: 8 }}>
                  Matched on the wording of the reply and on what is actually waiting —
                  nothing is released until you say so.
                </div>
              </div>`}

            ${ask && !answer && assistant && html`
              <div style=${{
                marginTop: 10, padding: '11px 13px', border: '1px solid ' + t.border,
                borderRadius: 'var(--r-xl)', background: t.tint, maxWidth: 780
              }}>
                <div style=${{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                  <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: 'var(--blue-600)' }}>Assistant</div>
                  <div style=${{ font: '400 10.5px/1.3 var(--font-sans)', color: t.n5 }}>
                    from ${th.channel.split(' · ')[0].toLowerCase()}
                  </div>
                </div>
                <div style=${{ font: '500 12px/1.5 var(--font-brand)', marginTop: 5 }}>${ask.q}</div>
                <div style=${{ font: '400 11px/1.5 var(--font-brand)', color: t.n5, marginTop: 4 }}>${ask.d}</div>
                <div style=${{ display: 'flex', gap: 6, marginTop: 9, flexWrap: 'wrap' }}>
                  <${Pill} t=${t} solid onClick=${() => actions.acceptAsk(i, ask, th)}
                    style=${{ font: '600 10.5px/1.2 var(--font-brand)', padding: '6px 11px' }}>${ask.yes}</${Pill}>
                  <${Pill} t=${t} onClick=${() => actions.editAsk(i, ask, th)}
                    style=${{ font: '500 10.5px/1.2 var(--font-brand)', padding: '6px 11px' }}>Change it first</${Pill}>
                  <${Pill} t=${t} onClick=${() => actions.declineAsk(i)}
                    style=${{ font: '500 10.5px/1.2 var(--font-brand)', padding: '6px 11px' }}>No thanks</${Pill}>
                </div>
              </div>`}

            ${answer && assistant && html`
              <div style=${{
                marginTop: 9, font: '600 11px/1.4 var(--font-brand)',
                color: answer === 'no' ? t.n5 : GREEN
              }}>
                ${answer === 'no' ? 'Dismissed — the assistant will not ask again on this thread.' : ask.done}
              </div>`}
          </div>`;
      })}

      <${FootNote} t=${t}>
        Mail comes from Outlook, calls and texts from OpenPhone. Both are matched to the client,
        so any inbound contact resets that client's silence counter and updates their health.
      </${FootNote}>
    </div>`;
}
