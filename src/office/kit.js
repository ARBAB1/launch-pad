/* Office UI primitives.
   The office re-themes itself, so these take the generated token object `t`
   rather than reading design-system CSS variables for surfaces. Type, radii and
   status colours still come from the design system. */

import { html } from '../ui.js';

/* ------------------------------------------------------------------ pills */

/** Filled or outlined pill. `solid` fills with the current accent. */
export function Pill({ t, solid, tone, onClick, children, style, title }) {
  const base = {
    font: '500 11px/1.2 var(--font-brand)',
    whiteSpace: 'nowrap',
    padding: '7px 11px',
    borderRadius: 'var(--r-pill)',
    cursor: onClick ? 'pointer' : 'default',
    border: '1px solid ' + (solid ? 'transparent' : (tone === 'red' ? t.edgeRed : t.border)),
    background: solid ? t.solid : 'transparent',
    color: solid ? t.onSolid : (tone === 'red' ? 'var(--danger-500)' : 'inherit'),
    transition: 'var(--transition-control)',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    ...style
  };
  if (!onClick) return html`<div style=${base} title=${title}>${children}</div>`;
  return html`
    <button type="button" onClick=${onClick} title=${title}
      style=${{ ...base, font: base.font, appearance: 'none' }}>${children}</button>`;
}

/** Small status chip — the 9.5px tinted capsule used all over the tables. */
export function Chip({ bg, fg, children, style }) {
  return html`
    <span style=${{
      fontFamily: 'var(--font-sans)', fontWeight: 600, fontSize: '9.5px', lineHeight: 1.2,
      padding: '4px 7px', borderRadius: 'var(--r-pill)', whiteSpace: 'nowrap',
      justifySelf: 'start', display: 'inline-block',
      background: bg, color: fg, ...style
    }}>${children}</span>`;
}

/** The bordered "Edit"/"Restore" affordance at the end of a row. */
export function GhostButton({ t, onClick, children, danger, style }) {
  return html`
    <button type="button" onClick=${onClick} style=${{
      font: '600 10px/1.2 var(--font-brand)', whiteSpace: 'nowrap',
      padding: '5px 9px', borderRadius: 'var(--r-pill)',
      border: '1px solid ' + t.border, background: 'transparent',
      color: danger ? 'var(--danger-500)' : t.n5, cursor: 'pointer',
      transition: 'var(--transition-control)', ...style
    }}>${children}</button>`;
}

/* ------------------------------------------------------------------ bars */

export function Bar({ t, pct, color, height = 7, style }) {
  return html`
    <div style=${{ height, borderRadius: 'var(--r-pill)', background: t.n07, overflow: 'hidden', ...style }}>
      <div style=${{ height, borderRadius: 'var(--r-pill)', width: pct, background: color }}></div>
    </div>`;
}

/* ---------------------------------------------------------------- layout */

/** The four-across figure strip that opens most screens. */
export function StatStrip({ t, cells, columns }) {
  return html`
    <div style=${{
      display: 'grid',
      gridTemplateColumns: 'repeat(' + (columns || cells.length) + ', minmax(0,1fr))',
      background: t.panel, borderBottom: '1px solid ' + t.border
    }}>
      ${cells.map((c, i) => html`
        <div key=${i} style=${{
          padding: '14px 20px',
          borderRight: i === cells.length - 1 ? 'none' : '1px dashed ' + t.borderDash
        }}>
          <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n45 }}>${c.label}</div>
          <div style=${{
            font: '300 34px/1.05 var(--font-display)', letterSpacing: '-.03em',
            marginTop: 6, color: c.color || 'inherit'
          }}>${c.value}</div>
          ${c.note && html`
            <div style=${{ font: '400 10.5px/1.3 var(--font-brand)', color: t.n5, marginTop: 3 }}>${c.note}</div>`}
        </div>`)}
    </div>`;
}

/** A grid table header row. */
export function TableHead({ t, cols, labels }) {
  return html`
    <div style=${{
      display: 'grid', gridTemplateColumns: cols, padding: '8px 20px',
      background: t.tableHead, borderBottom: '1px solid ' + t.border,
      font: '600 11px/1.25 var(--font-brand)', color: t.n45
    }}>
      ${labels.map((l, i) => html`<div key=${i}>${l}</div>`)}
    </div>`;
}

/** A grid table body row. */
export function Row({ t, cols, onClick, children, style, bg }) {
  return html`
    <div
      class=${onClick ? 'of-row' : ''}
      role=${onClick ? 'button' : undefined}
      tabindex=${onClick ? 0 : undefined}
      onClick=${onClick}
      onKeyDown=${onClick ? (e => { if (e.key === 'Enter') { e.preventDefault(); onClick(e); } }) : undefined}
      style=${{
        display: 'grid', gridTemplateColumns: cols, padding: '11px 20px',
        background: bg || t.panel, borderBottom: '1px dashed ' + t.borderDash,
        alignItems: 'center', gap: 8, cursor: onClick ? 'pointer' : 'default', ...style
      }}>${children}</div>`;
}

/** The muted paragraph that closes most screens. */
export function FootNote({ t, children, style }) {
  return html`
    <div style=${{
      padding: '14px 20px', font: '400 11.5px/1.55 var(--font-brand)',
      color: t.n55, maxWidth: 760, ...style
    }}>${children}</div>`;
}

/** Section heading inside a padded screen. */
export function SectionLabel({ t, children, style }) {
  return html`
    <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n45, ...style }}>${children}</div>`;
}

export function CardTitle({ children, style }) {
  return html`<div style=${{ font: '600 12px/1 var(--font-brand)', ...style }}>${children}</div>`;
}

/** Circular initials badge. */
export function Dot({ color, initials, size = 26 }) {
  return html`
    <div style=${{
      width: size, height: size, borderRadius: '50%', color: '#fff', flex: 'none',
      font: '600 ' + Math.round(size * 0.35) + 'px/' + size + 'px var(--font-sans)',
      textAlign: 'center', background: color
    }}>${initials}</div>`;
}

/** Round tick used by plan steps, goals and task rows. */
export function Tick({ t, done, onClick, size = 18 }) {
  return html`
    <button type="button" onClick=${onClick} aria-pressed=${!!done}
      style=${{
        width: size, height: size, borderRadius: 'var(--r-pill)', flex: 'none', cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0,
        font: '700 ' + Math.round(size * 0.58) + 'px/1 var(--font-sans)',
        border: '1.5px solid ' + (done ? 'var(--success-500)' : t.n25),
        background: done ? 'var(--success-500)' : 'transparent',
        color: done ? '#fff' : 'transparent',
        transition: 'var(--transition-control)'
      }}>✓</button>`;
}

/** Pill text input matching the office forms. */
export function Field({ t, value, onChange, onKeyDown, placeholder, style, mono }) {
  return html`
    <input
      value=${value}
      onInput=${e => onChange(e.target.value)}
      onKeyDown=${onKeyDown}
      placeholder=${placeholder}
      style=${{
        width: '100%', boxSizing: 'border-box',
        font: mono ? '400 11px/1.3 var(--font-sans)' : '400 12.5px/1.3 var(--font-brand)',
        padding: '9px 13px', border: '1px solid ' + t.border,
        borderRadius: 'var(--r-pill)', background: t.panelAlt, color: t.ink, outline: 'none',
        ...style
      }} />`;
}

/**
 * The filter rail that sits above a table.
 *
 * Groups come from filters.js, so a screen only says which set it wants and
 * hands over the rows; the counts on each chip are worked out from the rows it
 * was given, before narrowing, so they do not all collapse to zero as you pick.
 */
export function FilterBar({ t, screen, def, sel, groups, rows, count, total, onPick, onQuery, onClear }) {
  const active = Object.keys(sel).filter(k => sel[k]).length;

  return html`
    <div style=${{
      padding: '10px 20px', background: t.panel, borderBottom: '1px solid ' + t.border,
      display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap'
    }}>
      ${(def.search || []).length > 0 && html`
        <input
          value=${sel.q || ''}
          onInput=${e => onQuery(e.target.value)}
          placeholder=${def.searchLabel || 'Search'}
          aria-label=${def.searchLabel || 'Search'}
          style=${{
            width: 190, boxSizing: 'border-box', font: '400 11.5px/1.2 var(--font-brand)',
            padding: '7px 12px', border: '1px solid ' + t.border, borderRadius: 'var(--r-pill)',
            background: t.panelAlt, color: t.ink, outline: 'none'
          }} />`}

      ${groups.map(g => html`
        <div key=${g.key} style=${{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
          <span style=${{
            font: '600 9.5px/1.2 var(--font-brand)', color: t.n4,
            letterSpacing: '.06em', textTransform: 'uppercase'
          }}>${g.label}</span>
          ${g.choices.map(o => {
            const on = sel[g.key] === o;
            const n = count(g.key, o);
            return html`
              <button key=${o} type="button"
                onClick=${() => onPick(g.key, on ? null : o)}
                aria-pressed=${on}
                title=${on ? 'Clear this filter' : n + ' match' + (n === 1 ? '' : 'es')}
                style=${{
                  font: '500 10.5px/1.2 var(--font-brand)', whiteSpace: 'nowrap',
                  padding: '5px 9px', borderRadius: 'var(--r-pill)', cursor: 'pointer',
                  border: '1px solid ' + (on ? 'transparent' : t.border),
                  background: on ? t.solid : 'transparent',
                  color: on ? t.onSolid : (n ? 'inherit' : t.n4),
                  opacity: n || on ? 1 : 0.55,
                  transition: 'var(--transition-control)'
                }}>${o}${n ? ' ' + n : ''}</button>`;
          })}
        </div>`)}

      <div style=${{
        marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8,
        font: '400 10.5px/1.2 var(--font-brand)', color: t.n5
      }}>
        <span>${active || sel.q ? rows + ' of ' + total : total + ' shown'}</span>
        ${(active || sel.q) && html`
          <button type="button" onClick=${onClear} style=${{
            font: '600 10px/1.2 var(--font-brand)', color: t.n5, background: 'none',
            border: '1px solid ' + t.border, borderRadius: 'var(--r-pill)',
            padding: '4px 9px', cursor: 'pointer'
          }}>Clear</button>`}
      </div>
    </div>`;
}

/** Settings toggle. */
export function Switch({ t, on, onClick, label, muted }) {
  return html`
    <button type="button" onClick=${onClick} aria-pressed=${!!on}
      style=${{
        display: 'flex', alignItems: 'center', gap: 11, cursor: onClick ? 'pointer' : 'default',
        background: 'none', border: 'none', padding: 0, textAlign: 'left', color: 'inherit'
      }}>
      <span style=${{
        width: 30, height: 17, borderRadius: 'var(--r-pill)', position: 'relative', flex: 'none',
        background: on ? t.solid : t.n16, transition: 'var(--transition-control)'
      }}>
        <span style=${{
          width: 13, height: 13, borderRadius: '50%', background: t.panel,
          position: 'absolute', top: 2, left: on ? 15 : 2, transition: 'left var(--dur-fast) var(--ease-standard)'
        }}></span>
      </span>
      <span style=${{ font: '400 11.5px/1.4 var(--font-brand)', color: muted && !on ? t.n55 : 'inherit' }}>${label}</span>
    </button>`;
}
