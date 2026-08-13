/* Team app entry point. See src/office/main.js — the gate works the same way,
   and for the same reasons. */

import { React, ReactDOM, html } from './ui.js';
import { ErrorBoundary } from './shared/ErrorBoundary.js';
import { requireSession } from './shared/session.js';

const boot = await requireSession('team');

const { App } = await import('./App.js');

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(html`
  <${ErrorBoundary}>
    <${App} session=${boot.session} policy=${boot.policy} />
  </${ErrorBoundary}>`);

const splash = document.getElementById('boot');
if (splash) splash.remove();
