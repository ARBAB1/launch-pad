/* The filtering engine, shared by both apps.

   A screen declares its groups as data — a label, the options, and how a row is
   tested against a chosen value — and this turns that into narrowed rows, chip
   counts and the props a filter bar needs. Neither app writes filtering logic.

   Options may be a plain array, or a function of the rows being filtered, so a
   group like "which client" can offer exactly the clients in front of you.

   Selection is one value per group plus a free-text query, which is what the
   design's chip rails already imply and keeps the saved state readable. */

const lower = (v) => String(v == null ? '' : v).toLowerCase();

export { isLate as isLateDue, isSoon as isSoonDue } from './deadline.js';

/** Resolve a group's options against the rows on screen. */
export function optionsFor(group, rows) {
  const opts = typeof group.options === 'function' ? group.options(rows) : group.options;
  return (opts || []).filter(Boolean);
}

/** What is selected for a screen right now. */
export function selection(s, screen) {
  return (s.filters && s.filters[screen]) || {};
}

/** How many groups (plus the query) are active — for the header badge. */
export function activeCount(s, screen) {
  const sel = selection(s, screen);
  return Object.keys(sel).filter(k => sel[k]).length;
}

function matchesQuery(row, q, fields) {
  if (!q) return true;
  const needle = lower(q);
  return (fields || []).some(f => lower(row[f]).indexOf(needle) !== -1);
}

/** Narrow a list by the screen's current selection. */
export function apply(s, screen, def, rows) {
  if (!def) return rows;
  const sel = selection(s, screen);

  return rows.filter(row => {
    if (!matchesQuery(row, sel.q, def.search)) return false;
    return def.groups.every(g => {
      const value = sel[g.key];
      if (!value) return true;
      return g.test(row, value, s);
    });
  });
}

/** How many rows a given option would leave, so chips can show numbers. */
export function countFor(s, def, rows, groupKey, value) {
  const g = def.groups.find(x => x.key === groupKey);
  if (!g) return 0;
  return rows.filter(row => g.test(row, value, s)).length;
}

/**
 * Everything a screen needs to render its bar and its narrowed rows.
 *
 *   const f = filtering(state, actions, 'deliverables', DEF, allRows);
 *   <FilterBar ...${f.bar} />  … then map over f.rows
 */
export function filtering(state, actions, screen, def, rows) {
  const sel = selection(state, screen);
  const narrowed = apply(state, screen, def, rows);

  return {
    rows: narrowed,
    active: activeCount(state, screen),
    bar: {
      screen,
      def,
      sel,
      groups: (def ? def.groups : []).map(g => ({ ...g, choices: optionsFor(g, rows) })),
      rows: narrowed.length,
      total: rows.length,
      count: (groupKey, value) => countFor(state, def, rows, groupKey, value),
      onPick: (key, value) => actions.setFilter(screen, key, value),
      onQuery: (q) => actions.setFilter(screen, 'q', q),
      onClear: () => actions.clearFilters(screen)
    }
  };
}
