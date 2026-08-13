/* Office theming.
   The office app re-themes itself (light/dark, four accents), so its surfaces
   come from a generated token object rather than the design system's fixed CSS
   variables. Status colours stay fixed — red always means late. */

export const RED = 'var(--danger-500)';
export const AMBER = 'var(--warning-500)';
export const GREEN = 'var(--success-500)';
export const MUTED = 'var(--ink-500)';

export const ACCENTS = [
  { name: 'Launchpad blue', from: '#1668E3', to: '#0F57C4' },
  { name: 'Navy', from: '#143260', to: '#0E2547' },
  { name: 'Sky', from: '#2E86FF', to: '#1668E3' },
  { name: 'Deep water', from: '#0B47A8', to: '#143260' }
];

const ALPHAS = ['06', '07', '08', '09', '1', '12', '14', '15', '16', '18',
  '2', '22', '25', '28', '3', '35', '4', '42', '45', '5', '55', '6', '65', '7'];

/** Every surface, border and text tint for one mode + accent pair. */
export function themeTokens(mode, accent) {
  const base = mode === 'dark' ? '255,255,255' : '20,33,58';
  const t = {};
  ALPHAS.forEach(a => { t['n' + a] = 'rgba(' + base + ',.' + a + ')'; });

  t.gradient = 'linear-gradient(140deg,' + accent.from + ',' + accent.to + ')';
  t.accentFrom = accent.from;
  t.accentTo = accent.to;
  t.solid = accent.from;
  t.onSolid = '#FFFFFF';

  if (mode === 'dark') {
    t.tintRed = 'rgba(217,74,74,.16)'; t.tintAmber = 'rgba(232,163,61,.16)'; t.tintGreen = 'rgba(23,166,107,.16)';
    t.edgeRed = 'rgba(217,74,74,.45)'; t.edgeAmber = 'rgba(232,163,61,.45)'; t.edgeGreen = 'rgba(23,166,107,.45)';
    t.appBg = '#0E2547'; t.panel = '#143260'; t.panelAlt = '#17376A'; t.tableHead = '#1B4079';
    t.deskBg = '#0A1B34'; t.ink = '#EDF3FB'; t.navBg = '#0A1B34'; t.navInk = '#FFFFFF';
    t.border = 'rgba(255,255,255,.14)'; t.borderDash = 'rgba(255,255,255,.10)'; t.tint = 'rgba(46,134,255,.10)';
    t.shadow = '0 1px 2px rgba(4,12,26,.3), 0 8px 20px rgba(4,12,26,.34)';
  } else {
    t.tintRed = '#FBE9E9'; t.tintAmber = '#FDF2E0'; t.tintGreen = '#E4F6EE';
    t.edgeRed = 'rgba(217,74,74,.4)'; t.edgeAmber = 'rgba(232,163,61,.45)'; t.edgeGreen = 'rgba(23,166,107,.35)';
    t.appBg = 'linear-gradient(150deg,#EAF1FA 0%,#F5F9FD 46%,#EEF3FA 100%)';
    t.panel = '#FFFFFF'; t.panelAlt = '#F7FAFD'; t.tableHead = '#F2F6FC';
    t.deskBg = '#E9EFF7'; t.ink = '#14213A'; t.navBg = '#143260'; t.navInk = '#FFFFFF';
    t.border = '#E4EBF5'; t.borderDash = '#E4EBF5'; t.tint = '#EEF4FE';
    t.shadow = '0 1px 2px rgba(20,46,86,.04), 0 8px 20px rgba(20,46,86,.05)';
  }
  return t;
}

/** Row data carries a tone name; this is the one place tone becomes colour. */
export function toneChip(t, tone) {
  if (tone === 'red') return { bg: t.tintRed, fg: RED };
  if (tone === 'amber') return { bg: t.tintAmber, fg: '#8A5A12' };
  if (tone === 'green') return { bg: t.tintGreen, fg: GREEN };
  return { bg: t.n08, fg: t.n6 };
}

export function toneBar(tone) {
  if (tone === 'red') return RED;
  if (tone === 'amber') return AMBER;
  if (tone === 'green') return GREEN;
  return 'transparent';
}

/** Health, load and reliability all read the same way: high is good. */
export function scoreColor(n) {
  if (n >= 80) return GREEN;
  if (n >= 60) return AMBER;
  return RED;
}

/** Capacity is inverted — high load is bad. */
export function loadColor(n) {
  if (n > 100) return RED;
  if (n >= 85) return AMBER;
  return GREEN;
}

/** projectRows/clientRows store sentinel colour names the theme resolves. */
export function mapColor(t, c) {
  if (c === 'INK') return t.ink;
  if (c === 'Faint') return t.n45;
  if (c === 'Soft') return t.n55;
  return c;
}
