/* A component tree that throws should not leave a blank page.

   Lifted out of src/main.js and src/office/main.js, which held one copy each.
   It has to be importable from above the top-level `await requireSession()`,
   and a class declaration evaluates without touching the network, so it is. */

import { React, html } from '../ui.js';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error((this.props.label || 'Launch Pad') + ' crashed:', error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return html`
      <div style=${{ padding: 40, font: 'var(--type-body)', color: 'var(--ink-700)' }}>
        <div style=${{ font: 'var(--type-title)', color: 'var(--danger-500)' }}>Something broke</div>
        <p>${String(this.state.error && this.state.error.message)}</p>
        <p style=${{ color: 'var(--ink-500)' }}>The details are in the browser console.</p>
      </div>`;
  }
}
