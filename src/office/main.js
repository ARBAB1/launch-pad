/* Office entry point.
 *
 * The top-level await is the gate. Module evaluation stops here until the
 * session is known, and requireSession never settles when it redirects — so for
 * a signed-out visitor nothing below this line runs and the office's ~35
 * modules are never even fetched. A person who is not allowed in should not be
 * downloading the CRM in order to be told so.
 *
 * There is deliberately no cached hint and no demo fallback. Rendering the shell
 * from anything the browser already holds means a missing rewrite, or an SPA
 * fallback answering HTML, quietly grants a session. One round trip of splash is
 * the price. */

import { React, ReactDOM, html } from '../ui.js';
import { ErrorBoundary } from '../shared/ErrorBoundary.js';
import { requireSession } from '../shared/session.js';

const boot = await requireSession('office');

/* Only now is the app graph worth fetching. */
const { OfficeApp } = await import('./App.js');

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(html`
  <${ErrorBoundary}>
    <${OfficeApp} session=${boot.session} policy=${boot.policy} />
  </${ErrorBoundary}>`);

const splash = document.getElementById('boot');
if (splash) splash.remove();
