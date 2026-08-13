/* Shared modal shell: scrim, Escape to close, click-outside to close, focus
   moved into the sheet on open and returned to the trigger on close. */

import { React, html, Button, T } from '../ui.js';

export function Modal({ title, subtitle, width = 540, top = 90, onClose, footer, children }) {
  const sheet = React.useRef(null);
  const returnTo = React.useRef(null);

  React.useEffect(() => {
    returnTo.current = document.activeElement;
    const onKey = e => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    if (sheet.current) {
      const focusable = sheet.current.querySelector('input, button, [tabindex]');
      if (focusable) focusable.focus();
    }

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      if (returnTo.current && returnTo.current.focus) returnTo.current.focus();
    };
  }, [onClose]);

  return html`
    <div class="lp-scrim" role="dialog" aria-modal="true" aria-label=${title}
      onMouseDown=${e => { if (e.target === e.currentTarget) onClose(); }}
      style=${{
        position: 'fixed', inset: 0, background: 'rgba(10,20,38,.45)',
        display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
        padding: `${top}px 16px 60px`, zIndex: 10, overflow: 'auto'
      }}>
      <div class="lp-sheet" ref=${sheet} style=${{
        width: '100%', maxWidth: width, background: 'var(--white)',
        borderRadius: 'var(--r-xl)', boxShadow: '0 24px 60px rgba(14,37,71,.28)', overflow: 'hidden'
      }}>
        <div style=${{
          padding: '15px 18px', borderBottom: '1px solid var(--grey-300)',
          display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12
        }}>
          <div>
            <div style=${{ font: '600 14px/1.25 var(--font-brand)' }}>${title}</div>
            ${subtitle && html`
              <div style=${{ font: '400 11px/1.45 var(--font-brand)', color: 'rgba(20,33,58,.55)', marginTop: 3 }}>${subtitle}</div>`}
          </div>
          <${Button} variant="ghost" size="sm" onClick=${onClose}>Close</${Button}>
        </div>

        ${children}

        ${footer && html`
          <div style=${{
            padding: '14px 18px', marginTop: 10, borderTop: '1px solid var(--grey-300)',
            background: 'var(--grey-50)', display: 'flex', alignItems: 'center',
            justifyContent: 'space-between', gap: 12, flexWrap: 'wrap'
          }}>${footer}</div>`}
      </div>
    </div>`;
}

/** A labelled block inside a modal body. */
export function Field({ label, children, style }) {
  return html`
    <div style=${{ padding: '14px 18px 4px', ...style }}>
      <div style=${T.sectionLabel}>${label}</div>
      ${children}
    </div>`;
}

/** The pill text input the design uses throughout. */
export function PillInput({ value, onChange, onKeyDown, placeholder, big }) {
  return html`
    <input
      value=${value}
      onInput=${e => onChange(e.target.value)}
      onKeyDown=${onKeyDown}
      placeholder=${placeholder}
      style=${{
        width: '100%', boxSizing: 'border-box', marginTop: 8,
        font: big ? '400 13px/1.3 var(--font-brand)' : '400 12.5px/1.3 var(--font-brand)',
        padding: big ? '10px 13px' : '9px 13px',
        border: '1px solid var(--grey-300)', borderRadius: 'var(--r-pill)',
        background: 'var(--grey-50)', color: 'var(--ink-900)', outline: 'none'
      }} />`;
}
