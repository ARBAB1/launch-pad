/* Signed in, but with nothing to show. A role decides which clients, projects
   and deliverables an account can see. */

import { html, Button, Card } from '../ui.js';

export function NoRole({ email, onRequestRole, onSignOut, notice }) {
  return html`
    <div style=${{ display: 'flex', justifyContent: 'center', padding: '70px 24px' }}>
      <div style=${{ width: '100%', maxWidth: 520 }}>
        <${Card}>
          <div style=${{ font: '600 13px/1.2 var(--font-brand)', color: 'var(--danger-500)' }}>No role assigned</div>
          <div style=${{ font: '300 30px/1.15 var(--font-display)', letterSpacing: '-.03em', marginTop: 12 }}>${email}</div>
          <div style=${{ font: '400 12.5px/1.7 var(--font-brand)', color: 'rgba(20,33,58,.65)', marginTop: 12 }}>
            This account signed in successfully but has no role, so there is nothing to show.
            A role decides which clients, projects and deliverables you can see.
          </div>
          <div style=${{ font: '400 12px/1.7 var(--font-brand)', color: 'rgba(20,33,58,.5)', marginTop: 10 }}>
            Ask Abdul Ahad or Hamza to set your role to SEO, social media, design or
            development. You will land on your own queue the next time you sign in.
          </div>

          <div style=${{ display: 'flex', gap: 8, marginTop: 18 }}>
            <${Button} variant="primary" size="md" disabled=${!!notice} onClick=${onRequestRole}>
              ${notice ? 'Request sent' : 'Request a role'}
            </${Button}>
            <${Button} variant="secondary" size="md" onClick=${onSignOut}>Sign out</${Button}>
          </div>

          ${notice && html`
            <div role="status" style=${{
              marginTop: 14, padding: '11px 14px', borderRadius: 'var(--r-pill)',
              background: 'var(--blue-50)', border: '1px solid rgba(22,104,227,.18)',
              font: '500 11.5px/1.4 var(--font-brand)', color: 'var(--blue-600)'
            }}>${notice}</div>`}
        </${Card}>
      </div>
    </div>`;
}
