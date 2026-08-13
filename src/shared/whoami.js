/* Who is at the keyboard, across both apps.

   There is no sign-in yet, so identity is whoever the office is currently being
   viewed as. That is a stand-in, not a security boundary — anything that must
   actually be enforced belongs on the server. Its one job today is deciding
   whether the office ⇄ team switcher appears, which the owner alone gets.

   When authentication lands this reads the session instead, and every caller
   stays the same. */

const OFFICE_KEY = 'launchpad.office.v1';
const OWNER = 'Abdul Ahad';

/** The name the office is being viewed as, or the owner if nothing is stored. */
export function actingName() {
  try {
    const raw = window.localStorage.getItem(OFFICE_KEY);
    if (!raw) return OWNER;
    const saved = JSON.parse(raw);
    return (saved && saved.actingAs) || OWNER;
  } catch (e) {
    return OWNER;
  }
}

/** True only for the agency owner. */
export const isOwner = () => actingName() === OWNER;
