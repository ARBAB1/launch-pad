/* Who is signed in, and what their role lets them do.

   The matrix on Settings → Team is the single source of truth: edit a cell there
   and the app changes behaviour immediately. Admin keeps the two `locked`
   capabilities (assistant, AI keys) so an owner cannot lock themselves out. */

import { TEAM, ROLES, ROLE_OF, CAPABILITIES, SCREEN_ACCESS } from './data.js';

/* Who you are is the session, and nothing else can change it.
 *
 * Both of the fallbacks that used to live here defaulted to Admin: an unknown
 * name became TEAM[0], and a role the matrix did not recognise became column 0.
 * So a typo, a renamed person or a user record with no role was silently the
 * owner. An unknown identity is now nobody, and nobody can do anything. */

export function member(s) {
  const session = s.session;
  if (!session) return null;
  /* The roster row is only for the avatar and the initials — the role that
     decides anything comes from the session. */
  const row = TEAM.find(m => m.name === session.name) || {};
  return {
    ...row,
    uid: session.uid,
    name: session.name,
    email: session.email,
    role: session.role,
    initials: row.initials || initialsOf(session.name),
    color: row.color || 'var(--ink-500)'
  };
}

const initialsOf = (name) => String(name || '?')
  .split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';

/** The matrix column for the session's real role. -1 when it maps to none. */
export function roleIndex(s) {
  const session = s.session;
  if (!session) return -1;
  /* The session carries the matrix column name already (LAUNCHPAD_USERS holds
     one of ROLES), so ROLE_OF is only a fallback for a roster-shaped role. */
  const role = ROLES.indexOf(session.role) !== -1 ? session.role : ROLE_OF[session.role];
  return ROLES.indexOf(role);
}

export const roleName = (s) => {
  const i = roleIndex(s);
  return i === -1 ? (s.session && s.session.role) || 'no role' : ROLES[i];
};

/** Preview is narrowing only: an admin can look through a smaller role, never a
    larger one, and it is never what anything is attributed to. */
export function previewIndex(s) {
  if (!s.previewAs) return -1;
  const role = ROLES.indexOf(s.previewAs) !== -1 ? s.previewAs : ROLE_OF[s.previewAs];
  return ROLES.indexOf(role);
};

/** The live matrix: seed values with any edits laid on top. */
export function matrix(s) {
  const edits = s.permissions || {};
  return CAPABILITIES.map(cap => ({
    ...cap,
    cells: cap.seed.map((v, i) => {
      if (cap.locked && i === 0) return 1;
      const key = cap.key + ':' + i;
      return Object.prototype.hasOwnProperty.call(edits, key) ? (edits[key] ? 1 : 0) : v;
    })
  }));
}

/** The current value of one cell, seed or edited. */
export function matrixValue(s, capKey, roleIdx) {
  const row = matrix(s).find(c => c.key === capKey);
  return !!(row && row.cells[roleIdx]);
}

/**
 * Can the person actually signed in do this?
 *
 * The server resolved `caps` when it minted the session and re-resolves them on
 * every request, so this is a copy of that answer rather than a second opinion:
 * a demotion takes effect on the next request, not in twelve hours. The browser
 * asking is only about what to draw — the server refuses regardless.
 *
 * The `&&` on the preview is load-bearing. An admin previewing SEO sees what SEO
 * sees; an SEO cannot preview their way into Admin, because the real answer is
 * still one of the two operands.
 */
export function can(s, capKey) {
  const caps = (s.session && s.session.caps) || null;
  const real = caps ? caps[capKey] === true : false;
  if (!s.previewAs) return real;
  const i = previewIndex(s);
  return real && i !== -1 && matrixValue(s, capKey, i);
}

/** A cell is fixed when it would strip Admin of a locked capability. */
export function cellLocked(cap, roleIdx) {
  return !!cap.locked && roleIdx === 0;
}

export const capabilityLabel = (key) =>
  (CAPABILITIES.find(c => c.key === key) || {}).label || key;

/* --------------------------------------------------------------- screens */

/** The capability a screen sits behind, if any. */
export const screenCapability = (screen) => SCREEN_ACCESS[screen] || null;

/** May the acting user open this screen? */
export function canSeeScreen(s, screen) {
  if (!can(s, 'officeAccess')) return false;
  const cap = screenCapability(screen);
  return cap ? can(s, cap) : true;
}

/** May they be in the office system at all? */
export const canOpenOffice = (s) => can(s, 'officeAccess');

/** The line shown where a screen or control is withheld. Labels are written as
    sentence starts, so the first letter drops to fit mid-sentence. */
export function deniedNote(s, capKey) {
  const label = capabilityLabel(capKey);
  return 'Your role (' + roleName(s) + ') cannot ' +
    label.charAt(0).toLowerCase() + label.slice(1) +
    '. An admin can change that on Settings → Team and permissions.';
}
