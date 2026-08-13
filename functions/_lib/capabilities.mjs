/* Launch Pad — the role and capability tables, for the JavaScript side.
 *
 * GENERATED FILE — do not edit. Every edit here is lost on the next run.
 *
 * Edit functions/_lib/capabilities.json and re-run:
 *
 *   python3 scripts/capsync.py
 *
 * It exists because the JavaScript cannot read the JSON: `import caps from
 * './capabilities.json' with { type: 'json' }` is not supported across the
 * Workers runtime, Node 20 and browsers alike, and Workers has no filesystem to
 * read the file from at request time. Everything after the `=` below is the
 * exact byte content of the JSON.
 *
 * scripts/predeploy.sh runs `capsync.py --check` and aborts if this file, the
 * JSON and the arrays in src/office/data.js have drifted apart.
 */
export const CAPABILITY_TABLES = {
  "roles": ["Admin", "Project mgr", "SEO", "Designer", "Developer", "Social"],
  "capabilities": [
    { "key": "officeAccess", "label": "Open the office system", "seed": [1, 1, 0, 0, 0, 0], "locked": true },
    { "key": "switchApps", "label": "Move between the office and the team app", "seed": [1, 0, 0, 0, 0, 0], "locked": true },
    { "key": "billing", "label": "See client billing and revenue", "seed": [1, 1, 0, 0, 0, 0] },
    { "key": "sales", "label": "Work the sales pipeline and leads", "seed": [1, 1, 0, 0, 0, 0] },
    { "key": "sendFiles", "label": "Send files to a client", "seed": [1, 1, 0, 0, 0, 0] },
    { "key": "assign", "label": "Assign work to other people", "seed": [1, 1, 0, 0, 0, 0] },
    { "key": "complete", "label": "Mark a deliverable complete", "seed": [1, 1, 1, 1, 1, 1] },
    { "key": "approve", "label": "Approve work before it goes out", "seed": [1, 1, 0, 0, 0, 0] },
    { "key": "upsell", "label": "Create or change an upsell", "seed": [1, 1, 0, 0, 0, 0] },
    { "key": "oversight", "label": "See reports and the activity trail", "seed": [1, 1, 0, 0, 0, 0] },
    { "key": "settings", "label": "Change settings, team and permissions", "seed": [1, 0, 0, 0, 0, 0], "locked": true },
    { "key": "assistant", "label": "Use the AI assistant", "seed": [1, 0, 0, 0, 0, 0], "locked": true },
    { "key": "aiKeys", "label": "Manage AI keys and routing", "seed": [1, 0, 0, 0, 0, 0], "locked": true }
  ]
};
