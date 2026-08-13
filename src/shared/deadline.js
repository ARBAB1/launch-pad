/* Deadlines, as moments rather than as sentences.

   A due date used to be free text — "Fri 8 Aug", "Day 14", "Passed 1 Aug" — and
   "is this late?" was a regular expression looking for the word "late". So a
   deliverable was late exactly when somebody had typed that it was, which means
   nothing was ever late until a person noticed, and the reports counted the
   noticing rather than the missing.

   Anything set from now on carries `dueAt`, an ISO instant, and lateness is a
   comparison. Seed rows that only have the old text keep working through the
   same word-matching they always used: they are fixtures with no real moment
   behind them, and inventing one would put a date on the board that nobody
   chose. Where both exist, `dueAt` wins. */

const WORDS = /late|passed|overdue/i;

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const MS_MIN = 60000;
const MS_HOUR = 3600000;
const MS_DAY = 86400000;

/* Only this shape is an instant. `new Date` will happily parse "Fri 8 Aug" and
   give it this year, so without the pattern a legacy label becomes a real
   deadline — and only some of them, since "Day 14" and "This week" do not
   parse. Half the board would then be judged on a date nobody set. */
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

/** The moment a row is due, or null when it only carries the old text.
    Reads `dueAt` off a row; a bare string is only an instant if it is ISO. */
export function dueMoment(row) {
  const at = row && typeof row === 'object' ? row.dueAt : row;
  if (typeof at !== 'string' || !ISO.test(at)) return null;
  const d = new Date(at);
  return isNaN(d.getTime()) ? null : d;
}

/** Local midnight, for "is this the same day" questions. */
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/**
 * Past its deadline.
 *
 * `row` is a whole row when it might carry dueAt, or a plain due string for the
 * legacy callers. `now` is injectable so the tests and the reports can ask the
 * question about a moment other than this one.
 */
export function isLate(row, now) {
  const at = dueMoment(row);
  if (at) return at.getTime() < (now === undefined ? Date.now() : now);
  const text = row && typeof row === 'object' ? row.due : row;
  return WORDS.test(String(text || ''));
}

/** Due inside the next two days, and not already late. */
export function isSoon(row, now) {
  const at = dueMoment(row);
  const t = now === undefined ? Date.now() : now;
  if (at) {
    const left = at.getTime() - t;
    return left >= 0 && left <= 2 * MS_DAY;
  }
  const text = String((row && typeof row === 'object' ? row.due : row) || '');
  return /today|tomorrow|tonight|this week|in \d+\s*h/i.test(text) && !WORDS.test(text);
}

/** How far past, in whole days, for the wording. */
export function daysLate(row, now) {
  const at = dueMoment(row);
  if (!at) return 0;
  const t = now === undefined ? Date.now() : now;
  return Math.max(0, Math.floor((startOfDay(new Date(t)) - startOfDay(at)) / MS_DAY));
}

const hhmm = (d) => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');

/**
 * What to show on the row.
 *
 * Deliberately relative near the deadline and absolute away from it: "in 3 h"
 * is what decides whether you start now, and "Fri 21 Aug" is what decides
 * whether you care at all. Anything past says how far past, because "late" on
 * its own stops meaning anything once several rows say it.
 */
export function dueLabel(row, now) {
  const at = dueMoment(row);
  if (!at) return (row && typeof row === 'object' ? row.due : row) || '';

  const t = now === undefined ? Date.now() : now;
  const diff = at.getTime() - t;
  const days = Math.round((startOfDay(at) - startOfDay(new Date(t))) / MS_DAY);

  if (diff < 0) {
    const over = daysLate(row, t);
    if (over === 0) return 'Late · was ' + hhmm(at);
    if (over === 1) return '1 day late';
    if (over < 14) return over + ' days late';
    return 'Late · ' + at.getDate() + ' ' + MONTH[at.getMonth()];
  }

  if (diff < MS_HOUR) return 'In ' + Math.max(1, Math.round(diff / MS_MIN)) + ' min';
  if (days === 0) return 'Today · ' + hhmm(at);
  if (days === 1) return 'Tomorrow · ' + hhmm(at);
  if (days < 7) return DAY[at.getDay()] + ' · ' + hhmm(at);
  return DAY[at.getDay()] + ' ' + at.getDate() + ' ' + MONTH[at.getMonth()];
}

/* ------------------------------------------------------- the picker's format */

/** An <input type="date"> value, in local time rather than UTC — toISOString
    shifts the day across the date line for anyone east or west of Greenwich. */
export function dateValue(row) {
  const d = dueMoment(row);
  if (!d) return '';
  return d.getFullYear() + '-' +
    String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0');
}

/** An <input type="time"> value. */
export function timeValue(row) {
  const d = dueMoment(row);
  return d ? hhmm(d) : '';
}

/** The two picker fields back into an instant. Empty time means end of day,
    because "due Friday" means by the end of Friday, not one second past
    midnight — the commonest way a deadline system tells you off unfairly. */
export function toDueAt(date, time) {
  if (!date) return '';
  const [y, m, d] = String(date).split('-').map(Number);
  if (!y || !m || !d) return '';
  const [hh, mm] = String(time || '17:00').split(':').map(Number);
  const at = new Date(y, m - 1, d, isNaN(hh) ? 17 : hh, isNaN(mm) ? 0 : mm, 0, 0);
  return isNaN(at.getTime()) ? '' : at.toISOString();
}

/** Somewhere sensible for a picker that opens empty: tomorrow, end of day. */
export function defaultDue(now) {
  const t = new Date(now === undefined ? Date.now() : now);
  const at = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1, 17, 0, 0, 0);
  return at.toISOString();
}
