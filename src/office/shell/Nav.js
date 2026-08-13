/* The fixed left rail: wordmark, search, quick add, grouped navigation. */

import { React, html } from '../../ui.js';
import { NAV_GROUPS, ROLE_OF, TEAM } from '../data.js';
import { lateTaskCount } from '../model.js';
import { can, member, canSeeScreen } from '../permissions.js';
import { owed } from '../cadence.js';

const BADGE = {
  red: { bg: 'var(--danger-500)', fg: '#fff' },
  amber: { bg: 'var(--warning-500)', fg: '#fff' },
  neutral: { bg: 'rgba(255,255,255,.16)', fg: 'rgba(255,255,255,.8)' }
};

/* Which screens a role may open lives in SCREEN_ACCESS; the nav hides the rest
   rather than showing doors that lead to a refusal. */

/* Changing who you are. It floats over the whole app rather than hanging off
   the nav, because the nav scrolls its own overflow and would clip it — and
   because at narrow widths the nav is a strip with nowhere to hang from. */
function WhoSheet({ t, me, onPick, onClose }) {
  return html`
    <div onClick=${onClose} style=${{
      position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(10,27,52,.4)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20
    }}>
      <div onClick=${e => e.stopPropagation()} role="dialog" aria-label="Viewing as" style=${{
        width: 'min(320px, 100%)', background: t.panel, color: t.ink,
        border: '1px solid ' + t.border, borderRadius: 'var(--r-lg)',
        boxShadow: t.shadow, padding: 8, maxHeight: '80vh', overflow: 'auto'
      }}>
        <div style=${{
          font: '600 9.5px/1 var(--font-brand)', color: t.n6,
          letterSpacing: '.06em', padding: '8px 10px 6px'
        }}>VIEWING AS</div>

        ${TEAM.map(m => html`
          <button key=${m.name} type="button" onClick=${() => onPick(m.name)}
            style=${{
              display: 'flex', alignItems: 'center', gap: 9, width: '100%',
              padding: '8px 10px', borderRadius: 'var(--r-md)', border: 'none', cursor: 'pointer',
              background: m.name === me.name ? t.tint : 'transparent',
              color: 'inherit', textAlign: 'left'
            }}>
            <span style=${{
              width: 24, height: 24, borderRadius: '50%', flex: 'none', background: m.color,
              color: '#fff', font: '600 9px/24px var(--font-sans)', textAlign: 'center'
            }}>${m.initials}</span>
            <span style=${{ minWidth: 0 }}>
              <span style=${{
                display: 'block',
                font: (m.name === me.name ? '600' : '500') + ' 12px/1.3 var(--font-brand)'
              }}>${m.name}</span>
              <span style=${{ display: 'block', font: '400 10px/1.35 var(--font-brand)', color: t.n6 }}>
                ${ROLE_OF[m.role] || m.role}
              </span>
            </span>
          </button>`)}

        <div style=${{
          font: '400 10px/1.45 var(--font-brand)', color: t.n6,
          padding: '8px 10px 4px', borderTop: '1px solid ' + t.border, marginTop: 6
        }}>Stands in for signing in, until sign-in is switched on. What each role
          can reach is set on Settings → Team and permissions.</div>
      </div>
    </div>`;
}

export function Nav({ t, state, go, openCmd, actAs }) {
  /* These two badges track real state; the rest are seeded counts. */
  const live = {
    tasks: String(lateTaskCount(state) || ''),
    keeping: String(owed(state).length || '')
  };
  const me = member(state);
  const [whoOpen, setWhoOpen] = React.useState(false);

  return html`
    <nav class="of-nav" aria-label="Office navigation" style=${{
      width: 200, flex: 'none', background: t.navBg, color: t.navInk,
      display: 'flex', flexDirection: 'column', overflow: 'auto'
    }}>
      <div class="of-nav-brand" style=${{ padding: '14px 10px 12px' }}>
        <div style=${{
          background: '#FFFFFF', borderRadius: 'var(--r-pill)', padding: '10px 14px',
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <img src="assets/logo.png" alt="Launch Pad" style=${{ height: 30, width: 'auto', display: 'block' }} />
        </div>
      </div>

      <button type="button" class="of-nav-search" onClick=${openCmd} style=${{
        margin: '0 10px 10px', padding: '7px 10px', borderRadius: 'var(--r-pill)', border: 'none',
        background: 'rgba(255,255,255,.09)', font: '400 11.5px/1.2 var(--font-brand)',
        color: 'rgba(255,255,255,.5)', display: 'flex', justifyContent: 'space-between',
        width: 'calc(100% - 20px)', cursor: 'pointer'
      }}>
        <span>Search</span><span style=${{ fontFamily: 'var(--font-sans)', fontSize: 10 }}>⌘K</span>
      </button>

      <button type="button" onClick=${openCmd} style=${{
        margin: '0 10px 16px', padding: '8px 10px', borderRadius: 'var(--r-pill)', border: 'none',
        background: t.gradient, color: t.onSolid, font: '600 11.5px/1.2 var(--font-brand)',
        textAlign: 'center', cursor: 'pointer', width: 'calc(100% - 20px)'
      }}>+ Quick add</button>

      ${NAV_GROUPS.map(g => {
        const items = g.items.filter(([key]) => canSeeScreen(state, key));
        if (!items.length) return null;   /* a whole group can vanish for a role */
        return html`
        <div key=${g.label} style=${{ marginBottom: 6 }}>
          <div class="of-nav-group" style=${{
            font: '600 9px/1 var(--font-brand)', color: 'rgba(255,255,255,.3)', padding: '12px 14px 7px'
          }}>${g.label}</div>

          ${items.map(([key, label, count, tone]) => {
            const active = state.screen === key || (key === 'clients' && state.screen === 'client');
            const shown = Object.prototype.hasOwnProperty.call(live, key) ? live[key] : count;
            const badge = BADGE[tone] || BADGE.neutral;
            return html`
              <button key=${key} type="button" onClick=${() => go(key)}
                aria-current=${active ? 'page' : undefined}
                style=${{
                  margin: '2px 10px', padding: '8px 12px', borderRadius: 'var(--r-pill)', cursor: 'pointer',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8,
                  font: '500 13px/1.25 var(--font-brand)', letterSpacing: '-.01em', border: 'none',
                  width: 'calc(100% - 20px)', textAlign: 'left',
                  fontWeight: active ? 600 : 500,
                  background: active ? 'rgba(255,255,255,.14)' : 'transparent',
                  color: active ? '#FFFFFF' : 'rgba(255,255,255,.62)',
                  transition: 'background var(--dur-fast) var(--ease-standard)'
                }}>
                <span class="of-nav-label">${label}</span>
                ${shown && html`
                  <span style=${{
                    fontFamily: 'var(--font-sans)', fontWeight: 700, fontSize: '9.5px',
                    minWidth: 16, textAlign: 'center', padding: '3px 5px',
                    borderRadius: 'var(--r-pill)', flex: 'none',
                    background: badge.bg, color: badge.fg
                  }}>${shown}</span>`}
              </button>`;
          })}
        </div>`;
      })}

      ${can(state, 'switchApps') && html`
        <div class="of-nav-switch" style=${{ marginTop: 'auto', padding: '0 10px 10px' }}>
          <a href="team.html" title="Open the team app — your own queue"
            style=${{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
              padding: '8px 12px', borderRadius: 'var(--r-pill)',
              background: 'rgba(255,255,255,.09)', color: 'rgba(255,255,255,.75)',
              font: '500 11.5px/1.2 var(--font-brand)', textDecoration: 'none',
              transition: 'background var(--dur-fast) var(--ease-standard)'
            }}>
            <span>Team app</span>
            <span style=${{ fontFamily: 'var(--font-sans)', fontSize: 11 }}>›</span>
          </a>
        </div>`}

      <div class="of-nav-me" style=${{
        padding: 14, borderTop: '1px solid rgba(255,255,255,.08)',
        marginTop: can(state, 'switchApps') ? 0 : 'auto',
        display: 'flex', alignItems: 'center', gap: 9, position: 'relative'
      }}>
        <div style=${{
          width: 26, height: 26, borderRadius: '50%', background: me.color,
          color: '#fff', font: '600 9px/26px var(--font-sans)', textAlign: 'center', flex: 'none'
        }}>${me.initials}</div>
        <div style=${{ minWidth: 0 }}>
          <div style=${{ font: '600 11.5px/1.2 var(--font-brand)' }}>${me.name}</div>
          <button type="button" onClick=${() => setWhoOpen(v => !v)}
            aria-expanded=${whoOpen}
            title="Change who is signed in"
            style=${{
              font: '400 10px/1.3 var(--font-sans)', color: 'rgba(255,255,255,.4)',
              marginTop: 2, background: 'none', border: 'none', padding: 0, cursor: 'pointer'
            }}>${ROLE_OF[me.role] || me.role} ›</button>
        </div>

      </div>

      ${whoOpen && html`<${WhoSheet} t=${t} me=${me}
        onPick=${(name) => { setWhoOpen(false); actAs(name); }}
        onClose=${() => setWhoOpen(false)} />`}
    </nav>`;
}
