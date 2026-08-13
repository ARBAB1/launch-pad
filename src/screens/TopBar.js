/* The signed-in bar. Switching account switches whose queue you are looking at;
   one of the accounts deliberately has no role, to exercise the empty state. */

import { html, Avatar } from '../ui.js';
import { accountChips } from '../model.js';
import { isOwner } from '../shared/whoami.js';

export function TopBar({ state, set }) {
  const chips = accountChips(state);
  /* Only the owner moves between the two apps; everyone else has one door. */
  const canSwitch = isOwner();

  return html`
    <div style=${{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14,
      padding: '12px 20px', background: 'var(--navy-800)', color: '#fff', flexWrap: 'wrap'
    }}>
      <div style=${{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style=${{ background: '#fff', borderRadius: 'var(--r-pill)', padding: '8px 13px', display: 'flex', alignItems: 'center' }}>
          <img src="assets/logo.png" alt="Launch Pad" style=${{ height: 22, width: 'auto', display: 'block' }} />
        </div>
        <div style=${{ font: '600 12px/1.2 var(--font-brand)', color: 'rgba(255,255,255,.6)', whiteSpace: 'nowrap' }}>Team</div>
      </div>

      <div style=${{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
        ${canSwitch && html`
          <a href="office.html" title="Open the office — the agency's own system"
            style=${{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '6px 12px', borderRadius: 'var(--r-pill)',
              background: 'rgba(255,255,255,.12)', color: 'rgba(255,255,255,.8)',
              font: '500 11px/1.2 var(--font-brand)', textDecoration: 'none',
              whiteSpace: 'nowrap', transition: 'var(--transition-control)'
            }}>Office <span style=${{ fontFamily: 'var(--font-sans)' }}>›</span></a>`}

        <div style=${{ font: '400 11px/1.2 var(--font-brand)', color: 'rgba(255,255,255,.55)', whiteSpace: 'nowrap' }}>Signed in</div>
        <div style=${{ display: 'flex', gap: 5, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          ${chips.map(r => html`
            <button key=${r.index}
              onClick=${() => set(r.patch)}
              aria-pressed=${r.selected}
              style=${{
                display: 'flex', alignItems: 'center', gap: 7,
                font: '500 11px/1.2 var(--font-brand)', whiteSpace: 'nowrap',
                padding: '6px 11px 6px 7px', borderRadius: 'var(--r-pill)', cursor: 'pointer',
                border: 'none', background: r.bg, color: r.fg,
                transition: 'var(--transition-control)'
              }}>
              <${Avatar} name=${r.name} size=${22} ring=${false} />${r.name}${r.detail}
            </button>`)}
        </div>
      </div>
    </div>`;
}
