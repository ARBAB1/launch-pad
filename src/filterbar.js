/* The team app's filter rail.

   The office has its own, styled from its generated theme tokens. This one is
   built from the design system's Chip so it sits inside the team app's calmer,
   card-based look rather than looking like a dense admin toolbar. */

import { html, Chip, T } from './ui.js';

export function FilterBar({ sel, groups, rows, total, count, onPick, onQuery, onClear, searchLabel }) {
  const narrowing = Object.keys(sel).filter(k => sel[k]).length;

  return html`
    <div style=${{
      display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap',
      padding: '0 24px 12px'
    }}>
      ${searchLabel && html`
        <input
          value=${sel.q || ''}
          onInput=${e => onQuery(e.target.value)}
          placeholder=${searchLabel}
          aria-label=${searchLabel}
          style=${{
            width: 180, boxSizing: 'border-box', font: '400 11.5px/1.2 var(--font-brand)',
            padding: '8px 13px', border: '1px solid var(--grey-300)',
            borderRadius: 'var(--r-pill)', background: 'var(--white)',
            color: 'var(--ink-900)', outline: 'none'
          }} />`}

      ${groups.map(g => html`
        <div key=${g.key} style=${{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
          <span style=${{
            font: '600 9.5px/1.2 var(--font-brand)', color: 'rgba(20,33,58,.4)',
            letterSpacing: 'var(--ls-caps)', textTransform: 'uppercase'
          }}>${g.label}</span>
          ${g.choices.map(o => {
            const on = sel[g.key] === o;
            const n = count(g.key, o);
            return html`
              <${Chip} key=${o} selected=${on}
                onClick=${() => onPick(g.key, on ? null : o)}
                style=${{
                  height: 28, padding: '0 11px', font: '500 10.5px/1.2 var(--font-brand)',
                  opacity: n || on ? 1 : 0.5
                }}>
                ${o}${n ? ' ' + n : ''}
              </${Chip}>`;
          })}
        </div>`)}

      <div style=${{
        marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8,
        font: '400 10.5px/1.2 var(--font-brand)', color: 'rgba(20,33,58,.5)'
      }}>
        <span>${narrowing || sel.q ? rows + ' of ' + total : total + ' shown'}</span>
        ${(narrowing || sel.q) && html`
          <button type="button" onClick=${onClear} style=${{
            font: '600 10px/1.2 var(--font-brand)', color: 'rgba(20,33,58,.5)',
            background: 'var(--white)', border: '1px solid var(--grey-300)',
            borderRadius: 'var(--r-pill)', padding: '5px 10px', cursor: 'pointer'
          }}>Clear</button>`}
      </div>
    </div>`;
}

/** The line shown when a filter has emptied a list. */
export function NoMatches({ children }) {
  return html`
    <div style=${{ ...T.footNote, borderTop: 'none', background: 'transparent' }}>${children}</div>`;
}
