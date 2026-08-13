/* Sticky header plus the three panels that drop out of it:
   appearance, notifications and filters. */

import { html } from '../../ui.js';
import { ACCENTS } from '../theme.js';
import { NOTIFICATIONS } from '../data.js';
import { pageTitle, pageSubtitle } from '../model.js';
import { can } from '../permissions.js';
import { FILTERS, activeCount } from '../filters.js';
import { optionsFor } from '../../shared/filtering.js';
import { Pill } from '../kit.js';

export function Header({ t, state, set, title, subtitle }) {
  const alerts = NOTIFICATIONS.filter(n => n.tone === 'red' || n.tone === 'amber').length;
  const screen = state.screen === 'dashboard' ? 'projects'
    : state.screen === 'client' ? 'clients' : state.screen;
  const narrowing = FILTERS[screen] ? activeCount(state, screen) : 0;

  return html`
    <div style=${{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
      padding: '14px 20px', background: t.panel, borderBottom: '1px solid ' + t.border,
      position: 'sticky', top: 0, zIndex: 2, flexWrap: 'wrap'
    }}>
      <div>
        <div style=${{ font: '700 16px/1.1 var(--font-brand)' }}>${title || pageTitle(state)}</div>
        <div style=${{ font: '400 11.5px/1.3 var(--font-brand)', color: t.n5, marginTop: 3 }}>
          ${subtitle || pageSubtitle(state)}
        </div>
      </div>

      <div style=${{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
        <${Pill} t=${t} solid=${narrowing > 0}
          onClick=${() => set({ filtersOpen: !state.filtersOpen, notifOpen: false, themeOpen: false })}>
          Filters${narrowing ? ' ' + narrowing : ''}
        </${Pill}>

        <${Pill} t=${t} onClick=${() => set({ notifOpen: !state.notifOpen, filtersOpen: false, themeOpen: false })}>
          Alerts <span style=${{ fontFamily: 'var(--font-sans)', fontSize: 10, color: 'var(--danger-500)' }}>${alerts}</span>
        </${Pill}>

        ${can(state, 'assistant') && html`
          <${Pill} t=${t} onClick=${() => set({ aiOpen: !state.aiOpen })}>
            ${state.aiOpen ? 'Hide assistant' : 'Show assistant'}
          </${Pill}>`}

        <${Pill} t=${t} onClick=${() => set({ themeOpen: !state.themeOpen, notifOpen: false, filtersOpen: false })}
          style=${{ padding: '6px 11px' }}>
          <span style=${{ width: 13, height: 13, borderRadius: '50%', flex: 'none', background: t.gradient }}></span>
          ${state.mode === 'dark' ? 'Dark' : 'Light'}
        </${Pill}>
      </div>
    </div>`;
}

export function ThemePanel({ t, state, set }) {
  return html`
    <div style=${{
      background: t.panel, borderBottom: '1px solid ' + t.border, padding: '14px 20px',
      display: 'flex', gap: 34, alignItems: 'flex-start', flexWrap: 'wrap'
    }}>
      <div>
        <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n45 }}>Appearance</div>
        <div style=${{ display: 'flex', gap: 6, marginTop: 9 }}>
          ${['light', 'dark'].map(m => html`
            <${Pill} key=${m} t=${t} solid=${state.mode === m} onClick=${() => set({ mode: m })}
              style=${{ padding: '7px 14px' }}>
              ${m === 'light' ? 'Light' : 'Dark'}
            </${Pill}>`)}
        </div>
      </div>

      <div>
        <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n45 }}>Accent</div>
        <div style=${{ display: 'flex', gap: 10, marginTop: 9 }}>
          ${ACCENTS.map((a, i) => html`
            <button key=${a.name} type="button" onClick=${() => set({ accent: i })}
              aria-pressed=${state.accent === i}
              style=${{ cursor: 'pointer', textAlign: 'center', background: 'none', border: 'none', padding: 0 }}>
              <div style=${{
                width: 56, height: 26, borderRadius: 'var(--r-xl)',
                background: 'linear-gradient(100deg,' + a.from + ',' + a.to + ')',
                boxShadow: '0 0 0 2px ' + (state.accent === i ? t.ink : 'transparent')
              }}></div>
              <div style=${{
                fontSize: 10, lineHeight: 1.3, marginTop: 5, color: t.n6,
                fontWeight: state.accent === i ? 600 : 400
              }}>${a.name}</div>
            </button>`)}
        </div>
      </div>

      <div style=${{ maxWidth: 300 }}>
        <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n45 }}>Where it shows</div>
        <div style=${{ font: '400 11px/1.5 var(--font-brand)', color: t.n6, marginTop: 8 }}>
          Primary buttons, the active nav marker and progress bars pick up the gradient.
          Status colours stay fixed so red always means late.
        </div>
      </div>
    </div>`;
}

export function NotifPanel({ t, set }) {
  return html`
    <div style=${{ background: t.panel, borderBottom: '1px solid ' + t.border, boxShadow: '0 8px 20px ' + t.n07 }}>
      <div style=${{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '11px 20px', borderBottom: '1px dashed ' + t.borderDash
      }}>
        <div style=${{ font: '600 12px/1 var(--font-brand)' }}>Notifications</div>
        <button type="button" onClick=${() => set({ notifOpen: false })} style=${{
          font: '600 11px/1.25 var(--font-brand)', color: t.n4, cursor: 'pointer',
          background: 'none', border: 'none'
        }}>Close</button>
      </div>

      ${NOTIFICATIONS.map((n, i) => html`
        <div key=${i} style=${{
          padding: '11px 20px', borderBottom: '1px dashed ' + t.borderDash,
          borderLeft: '2px solid ' + (n.tone === 'red' ? 'var(--danger-500)'
            : n.tone === 'amber' ? 'var(--warning-500)'
            : n.tone === 'green' ? 'var(--success-500)' : 'transparent'),
          background: n.tone === 'red' ? t.tintRed : t.panel
        }}>
          <div style=${{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            <div style=${{ font: '600 12px/1.35 var(--font-brand)' }}>${n.title}</div>
            <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n4, whiteSpace: 'nowrap' }}>${n.when}</div>
          </div>
          <div style=${{ font: '400 11px/1.45 var(--font-brand)', color: t.n6, marginTop: 3 }}>${n.body}</div>
        </div>`)}
    </div>`;
}

/** Screens whose filters this panel can drive, and what to call them. */
const SCREEN_LABEL = {
  tasks: 'tasks', projects: 'the project table', dashboard: 'the project table',
  clients: 'clients', client: 'clients', leads: 'leads',
  invoices: 'invoices', retainers: 'retainers', approvals: 'approvals', reports: 'reports'
};

export function FiltersPanel({ t, state, set, actions, saveView }) {
  /* The dashboard's table is the projects list, so the two share a filter set. */
  const screen = state.screen === 'dashboard' ? 'projects'
    : state.screen === 'client' ? 'clients' : state.screen;
  const def = FILTERS[screen];
  const sel = (state.filters && state.filters[screen]) || {};
  const views = state.savedViews || [];

  return html`
    <div style=${{
      background: t.panel, borderBottom: '1px solid ' + t.border,
      boxShadow: '0 8px 20px ' + t.n07, padding: '14px 20px'
    }}>
      <div style=${{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div style=${{ font: '600 12px/1 var(--font-brand)' }}>
          Filters and saved views
          ${def && html`
            <span style=${{ font: '400 11px/1 var(--font-brand)', color: t.n5, marginLeft: 8 }}>
              — narrowing ${SCREEN_LABEL[screen] || screen}
            </span>`}
        </div>
        <button type="button" onClick=${() => set({ filtersOpen: false })} style=${{
          font: '600 11px/1.25 var(--font-brand)', color: t.n4, cursor: 'pointer',
          background: 'none', border: 'none'
        }}>Close</button>
      </div>

      <div style=${{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: 18, marginTop: 14
      }}>
        ${def
          ? def.groups.map(group => html`
            <div key=${group.key}>
              <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n45 }}>${group.label}</div>
              <div style=${{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 9 }}>
                ${optionsFor(group, []).map(o => {
                  const on = sel[group.key] === o;
                  return html`
                    <${Pill} key=${o} t=${t} solid=${on}
                      onClick=${() => actions.setFilter(screen, group.key, on ? null : o)}
                      style=${{ font: '500 10.5px/1.2 var(--font-brand)', padding: '5px 9px' }}>
                      ${o}
                    </${Pill}>`;
                })}
              </div>
            </div>`)
          : html`
            <div style=${{ font: '400 11.5px/1.5 var(--font-brand)', color: t.n6, gridColumn: '1 / -1' }}>
              This screen has nothing to narrow. Open Tasks, Clients, Leads, Invoices,
              Retainers, Approvals or the dashboard and the groups appear here.
            </div>`}

        <div>
          <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n45 }}>Saved views</div>
          ${views.length === 0
            ? html`<div style=${{ font: '400 11px/1.6 var(--font-brand)', color: t.n45, marginTop: 6 }}>
                Nothing saved yet. Narrow a screen, then save it here.
              </div>`
            : views.map((v, i) => html`
              <button key=${v.label + i} type="button" onClick=${() => actions.applyView(v)}
                style=${{
                  display: 'block', font: '400 11.5px/1.8 var(--font-brand)', color: t.n65,
                  background: 'none', border: 'none', padding: 0, cursor: 'pointer', textAlign: 'left'
                }}>${v.label}</button>`)}

          ${def && html`
            <${Pill} t=${t} solid onClick=${saveView}
              style=${{ padding: '8px 12px', marginTop: 8 }}>Save this view</${Pill}>`}
        </div>
      </div>
    </div>`;
}
