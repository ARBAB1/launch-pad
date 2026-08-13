/* Runtime glue.
   React, ReactDOM, lucide, htm and the design-system bundle are all loaded as
   classic scripts in index.html, so they are on `window` by the time any module
   here evaluates. This file is the single place that reaches for them. */

export const React = window.React;
export const ReactDOM = window.ReactDOM;

const ns = window.CrextioDesignSystem_db117b;
if (!ns) {
  throw new Error('Design system bundle did not load — check ds/_ds_bundle.js in index.html.');
}
if (ns.__errors && ns.__errors.length) {
  console.error('Design system components failed to evaluate:', ns.__errors);
}

/* Design system components. Names match the bundle's namespace exactly. */
export const {
  Avatar, AvatarGroup, Badge, Button, Card, Checkbox, Chip,
  Icon, IconButton, Input, PillTabs, SegmentedProgress, StatFigure
} = ns;

/* JSX-alike tagged templates, compiled at parse time by htm. No build step.
   htm emits '' as the tag for `<>…</>`; React needs the Fragment symbol. */
function h(type, props, ...children) {
  return React.createElement(type === '' ? React.Fragment : type, props, ...children);
}
export const html = window.htm.bind(h);

/* ---------------------------------------------------------------- helpers */

/** Progress bar colour follows completion, per the design system's one-hue rule. */
export function progressColor(pct) {
  if (pct >= 70) return 'var(--success-500)';
  if (pct >= 40) return 'var(--blue-500)';
  return 'var(--warning-500)';
}

/** A client's month/total pair rendered as the single-segment bar used everywhere. */
export function progressFor(client) {
  const pct = client.total ? Math.round((client.done / client.total) * 100) : 0;
  return {
    pct,
    count: client.done + ' of ' + client.total,
    segments: [{ value: pct, caption: pct + '%', color: progressColor(pct) }]
  };
}

/** "Month 3" -> 3. Anything unparseable (e.g. "One-off") counts as month one. */
export function monthNumber(month) {
  const m = /month\s*(\d+)/i.exec(month || '');
  return m ? Number(m[1]) : 1;
}

/** Badge tone for a deliverable state string. */
export function stateTone(state, done) {
  if (done) return 'success';
  if (state === 'Late') return 'danger';
  if (state === 'Waiting on client') return 'warning';
  if (state === 'In progress') return 'tint';
  return 'neutral';
}

/** Badge tone for a queue item's urgency. */
export function dueTone(tone, done) {
  if (done) return 'success';
  if (tone === 'late') return 'danger';
  if (tone === 'now') return 'warning';
  return 'neutral';
}

/* Lateness is a real comparison now — see src/shared/deadline.js. Re-exported
   here so the dozen call sites that already import it from ui.js keep working;
   pass the whole row rather than just the text where you have it, so a row
   carrying a real dueAt is judged on the clock instead of on its wording. */
export { isLate } from './shared/deadline.js';

/* Shared inline styles, so the repeated font shorthands live in one place. */
export const T = {
  cardTitle: { font: '600 12.5px/1.2 var(--font-brand)' },
  sectionLabel: { font: '600 11px/1.25 var(--font-brand)', color: 'rgba(20,33,58,.45)' },
  rowTitle: { font: '500 12.5px/1.35 var(--font-brand)' },
  rowMeta: { font: '400 10.5px/1.35 var(--font-brand)', color: 'rgba(20,33,58,.45)' },
  body: { font: '400 11.5px/1.5 var(--font-brand)', color: 'rgba(20,33,58,.6)' },
  note: { font: '400 11px/1.5 var(--font-brand)', color: 'rgba(20,33,58,.55)' },
  footNote: {
    padding: '11px 16px',
    borderTop: '1px solid var(--grey-300)',
    background: 'var(--grey-50)',
    font: '400 11px/1.5 var(--font-brand)',
    color: 'rgba(20,33,58,.55)'
  },
  tableHead: {
    padding: '9px 16px',
    background: 'var(--grey-100)',
    borderBottom: '1px solid var(--grey-300)',
    font: '600 11px/1.25 var(--font-brand)',
    color: 'rgba(20,33,58,.45)'
  },
  dashedRow: { borderTop: '1px dashed var(--grey-300)' },
  num: { font: '600 10px/1 var(--font-sans)', color: 'rgba(20,33,58,.5)', whiteSpace: 'nowrap' }
};

/** The card surface used for every list panel: no padding, clipped corners. */
export const FLUSH_CARD = { padding: 0, style: { overflow: 'hidden' } };
