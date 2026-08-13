/* The end of a session, as an overlay rather than a redirect.

   Navigating away the instant a 401 arrives destroys whatever was half-typed
   into LogWork or a client note, and buys nothing: the server has already
   refused the request, so the page behind this is a picture, not a privilege.
   The overlay is not dismissable for the same reason it is not a redirect —
   there is no working state to go back to, only a draft worth keeping on
   screen while somebody signs in again. */

import { React, html } from '../ui.js';
import { loginUrl } from './session.js';

export function SignedOut({ t, reason = 'expired' }) {
  const link = React.useRef(null);

  React.useEffect(() => {
    if (link.current) link.current.focus();

    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  /* Escape is swallowed rather than handled — a modal that closes on Escape
     teaches the habit, and this one has nothing to close to. Tab is kept
     inside because everything behind the scrim is now inert. */
  const trap = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); }
    if (e.key === 'Tab' && link.current) { e.preventDefault(); link.current.focus(); }
  };

  const ink = (t && t.ink) || 'var(--ink-900)';
  const muted = (t && t.n6) || 'rgba(20,33,58,.6)';

  return html`
    <div role="alertdialog" aria-modal="true" aria-labelledby="lp-signedout-title"
      onKeyDown=${trap}
      style=${{
        position: 'fixed', inset: 0, zIndex: 200, padding: 20,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(10,27,52,.55)', backdropFilter: 'blur(3px)'
      }}>

      <div style=${{
        width: 'min(420px, 100%)', padding: 26, textAlign: 'center',
        background: (t && t.panel) || 'var(--surface-card)',
        border: '1px solid ' + ((t && t.border) || 'var(--border-subtle)'),
        borderRadius: 'var(--r-xl)', boxShadow: 'var(--shadow-float)'
      }}>
        <div id="lp-signedout-title" style=${{
          font: '600 16px/1.3 var(--font-brand)', letterSpacing: '-.01em', color: ink
        }}>
          Your session ended
        </div>

        <div style=${{ font: '400 12px/1.65 var(--font-brand)', color: muted, marginTop: 8 }}>
          Nothing has been lost — this page has simply stopped saving. Sign in
          again to carry on where you left off.
        </div>

        <a ref=${link} href=${loginUrl(reason)} style=${{
          display: 'inline-flex', alignItems: 'center', gap: 7, marginTop: 18,
          padding: '10px 18px', borderRadius: 'var(--r-pill)',
          background: (t && t.gradient) || 'var(--action-primary)',
          color: (t && t.onSolid) || '#FFFFFF',
          textDecoration: 'none', font: '600 12px/1.2 var(--font-brand)'
        }}>Sign in again <span style=${{ fontFamily: 'var(--font-sans)' }}>›</span></a>
      </div>
    </div>`;
}
