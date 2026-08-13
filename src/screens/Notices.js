/* What just landed for you.

   The team app polls the shared record, so anything the office does — assigning
   work, approving what you were blocked on, answering a deadline you asked to
   move — is here inside a second without anyone refreshing anything.

   It sits above the day rather than behind a bell, because the whole point is
   that you should not have to go and look. Dismissing is per notice, so reading
   one does not quietly clear the others. */

import { html, Icon } from '../ui.js';

const TONE = {
  approval: { bg: 'var(--success-50, #E4F6EE)', edge: 'var(--success-500)', icon: 'check-circle-2' },
  assigned: { bg: 'var(--blue-50, #EEF4FE)', edge: 'var(--blue-600)', icon: 'clipboard-list' },
  granted: { bg: 'var(--success-50, #E4F6EE)', edge: 'var(--success-500)', icon: 'calendar-check' },
  declined: { bg: '#FDF2E0', edge: 'var(--warning-500)', icon: 'calendar-x' },
  sent: { bg: 'var(--blue-50, #EEF4FE)', edge: 'var(--blue-600)', icon: 'send' },
  info: { bg: 'var(--grey-100, #F2F5F9)', edge: 'var(--ink-500)', icon: 'bell' }
};

export function Notices({ rows, onRead, onReadAll }) {
  if (!rows.length) return null;

  return html`
    <div style=${{ padding: '0 24px 4px' }}>
      <div style=${{
        display: 'flex', alignItems: 'baseline', justifyContent: 'space-between',
        gap: 12, marginBottom: 8
      }}>
        <div style=${{ font: '600 12px/1.2 var(--font-brand)' }}>
          ${rows.length === 1 ? 'One thing landed for you' : rows.length + ' things landed for you'}
        </div>
        ${rows.length > 1 && html`
          <button type="button" onClick=${onReadAll} style=${{
            font: '500 11px/1.2 var(--font-brand)', color: 'rgba(20,33,58,.5)',
            background: 'none', border: 'none', padding: 0, cursor: 'pointer'
          }}>Clear all</button>`}
      </div>

      <div style=${{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        ${rows.map(n => {
          const tone = TONE[n.kind] || TONE.info;
          return html`
            <div key=${n.id} style=${{
              display: 'flex', alignItems: 'flex-start', gap: 10,
              padding: '11px 13px', borderRadius: 'var(--r-xl)',
              background: tone.bg, borderLeft: '3px solid ' + tone.edge
            }}>
              <span style=${{ flex: 'none', color: tone.edge, display: 'flex', paddingTop: 1 }}>
                <${Icon} name=${tone.icon} size=${16} />
              </span>
              <div style=${{ flex: 1, minWidth: 0 }}>
                <div style=${{ font: '500 12.5px/1.4 var(--font-brand)' }}>${n.text}</div>
                ${n.detail && html`
                  <div style=${{ font: '400 11px/1.5 var(--font-brand)', color: 'rgba(20,33,58,.6)', marginTop: 2 }}>
                    ${n.detail}
                  </div>`}
              </div>
              <button type="button" onClick=${() => onRead(n.id)}
                title="Clear this"
                style=${{
                  flex: 'none', font: '600 10px/1.2 var(--font-brand)',
                  color: 'rgba(20,33,58,.45)', background: 'none', border: 'none',
                  padding: '2px 4px', cursor: 'pointer'
                }}>Got it</button>
            </div>`;
        })}
      </div>
    </div>`;
}
