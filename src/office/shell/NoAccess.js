/* Shown when the acting role has no business being in the office at all.

   A delivery role opening office.html gets pointed at the app that actually
   holds their queue, rather than a CRM with every panel stripped out. The
   "viewing as" row below it is the pre-sign-in device for changing who you are
   — without it, switching to a delivery role would be a one-way door. */

import { html } from '../../ui.js';
import { TEAM, ROLE_OF } from '../data.js';
import { member } from '../permissions.js';

export function NoAccess({ t, state, actAs }) {
  const me = member(state);

  return html`
    <div style=${{
      minHeight: '100vh', background: t.appBg, color: t.ink,
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20
    }}>
      <div style=${{
        width: 'min(520px, 100%)', background: t.panel, border: '1px solid ' + t.border,
        borderRadius: 'var(--r-lg)', padding: 26, textAlign: 'center'
      }}>
        <div style=${{
          background: '#FFFFFF', borderRadius: 'var(--r-pill)', padding: '10px 16px',
          display: 'inline-flex', marginBottom: 18
        }}>
          <img src="assets/logo.png" alt="Launch Pad" style=${{ height: 26, width: 'auto', display: 'block' }} />
        </div>

        <div style=${{ font: '600 16px/1.3 var(--font-brand)', letterSpacing: '-.01em' }}>
          The office is not your workspace
        </div>
        <div style=${{ font: '400 12px/1.65 var(--font-brand)', color: t.n6, marginTop: 8 }}>
          You are signed in as <strong style=${{ color: t.ink }}>${me.name}</strong> ·
          ${' ' + (ROLE_OF[me.role] || me.role)}. This side of Launch Pad holds
          billing, the pipeline and everyone else's work. Your own queue,
          deliverables and deadlines live in the team app.
        </div>

        <a href="team.html" style=${{
          display: 'inline-flex', alignItems: 'center', gap: 7, marginTop: 18,
          padding: '10px 18px', borderRadius: 'var(--r-pill)',
          background: t.gradient, color: t.onSolid, textDecoration: 'none',
          font: '600 12px/1.2 var(--font-brand)'
        }}>Open the team app <span style=${{ fontFamily: 'var(--font-sans)' }}>›</span></a>

        <div style=${{
          marginTop: 24, paddingTop: 18, borderTop: '1px solid ' + t.border
        }}>
          <div style=${{ font: '600 9.5px/1 var(--font-brand)', color: t.n6, letterSpacing: '.06em' }}>
            VIEWING AS
          </div>
          <div style=${{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center', marginTop: 10 }}>
            ${TEAM.map(m => {
              const on = m.name === me.name;
              return html`
                <button key=${m.name} type="button" onClick=${() => actAs(m.name)}
                  aria-pressed=${on}
                  style=${{
                    display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer',
                    padding: '5px 11px 5px 5px', borderRadius: 'var(--r-pill)',
                    border: '1px solid ' + (on ? 'transparent' : t.border),
                    background: on ? m.color : 'transparent',
                    color: on ? '#fff' : t.ink,
                    font: '500 11px/1.2 var(--font-brand)'
                  }}>
                  <span style=${{
                    width: 20, height: 20, borderRadius: '50%', flex: 'none',
                    background: on ? 'rgba(255,255,255,.24)' : m.color, color: '#fff',
                    font: '600 8px/20px var(--font-sans)', textAlign: 'center'
                  }}>${m.initials}</span>
                  ${m.name}
                </button>`;
            })}
          </div>
          <div style=${{ font: '400 10px/1.5 var(--font-brand)', color: t.n6, marginTop: 10 }}>
            Until sign-in is switched on, this row stands in for logging in.
          </div>
        </div>
      </div>
    </div>`;
}
