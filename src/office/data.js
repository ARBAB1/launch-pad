/* Office seed data — the agency's book of business.
   Everything the office screens render comes from here; model.js turns it into
   view shapes and nothing else invents data. */

import { RED, AMBER, GREEN } from './theme.js';

/* -------------------------------------------------------------- navigation */

export const SCREENS = {
  dashboard: ['Dashboard', 'Thursday 6 August · Abdul Ahad'],
  clients: ['Clients', 'Every client, what they buy and when you last spoke'],
  client: ['Client', ''],
  sales: ['Sales and leads', '4 new leads · $4,310 upsell pipeline'],
  tasks: ['Tasks and follow-ups', 'Team view · 2 late'],
  calendar: ['Calendar', 'August 2026 · deadlines, calls and renewals'],
  processes: ['Processes', 'SOP templates that generate every task'],
  reports: ['Reports and insights', 'Commitments, turnaround and revenue'],
  retainers: ['Retainers and long-term plans', 'Hosting, care plans and multi-month deals'],
  settings: ['Settings', 'Teams, roles, automations, AI and email'],
  leads: ['Lead inbox', '3 open · 1 unread'],
  approvals: ['Waiting on me', 'Everything the team and clients need from you'],
  capacity: ['Team load', 'Next 7 days · who has room and who does not'],
  invoices: ['Invoices', '1 overdue · $650 scheduled this month'],
  intake: ['Client intake questionnaire', 'The form clients fill in before month one starts'],
  inbox: ['Inbox', 'Outlook mail and OpenPhone calls, matched to clients'],
  proposal: ['Proposal — Delta Plumbing', 'Built from the qualification notes'],
  activity: ['Activity and audit trail', 'Nothing is deleted — every change is kept'],
  builder: ['Report builder', 'Meridian Dental · SEO · July 2026'],
  project: ['Halcyon Dental — SEO month 1', 'Live runbook · questionnaire to first report'],
  onboarding: ['Setup and empty states', 'What the app looks like on day one'],
  archive: ['Archive', 'Clients and projects that are no longer live'],
  keeping: ['Keeping in touch', 'Two calls a month, and who is overdue one']
};

export const NAV_GROUPS = [
  { label: 'Today', items: [
    ['dashboard', 'Dashboard', '', ''],
    ['approvals', 'Waiting on me', '6', 'red'],
    ['inbox', 'Inbox', '2', 'amber'],
    ['calendar', 'Calendar', '', '']
  ] },
  { label: 'Sales', items: [
    ['leads', 'Lead inbox', '3', 'neutral'],
    ['sales', 'Pipeline and upsells', '', ''],
    ['retainers', 'Retainers and renewals', '2', 'amber']
  ] },
  { label: 'Clients', items: [
    ['clients', 'Client directory', '8', 'neutral'],
    ['keeping', 'Keeping in touch', '', 'amber'],
    ['invoices', 'Invoices', '1', 'red'],
    ['archive', 'Archive', '', '']
  ] },
  { label: 'Production', items: [
    ['tasks', 'Tasks', '2', 'red'],
    ['capacity', 'Team load', '1', 'amber'],
    ['processes', 'Processes and runbooks', '', '']
  ] },
  { label: 'Oversight', items: [
    ['reports', 'Reports and KPIs', '', ''],
    ['activity', 'Activity trail', '', '']
  ] },
  { label: 'Admin', items: [
    ['settings', 'Settings', '', ''],
    ['intake', 'Intake form', '', ''],
    ['onboarding', 'Setup states', '', '']
  ] }
];

/* ---------------------------------------------------------------- projects */

export const PROJECT_ROWS = [
  { name: 'Copperline Roofing — website', sub: 'Month 2 of 3 · $650/mo', status: 'Held up — needs client approval', statusColor: RED, health: 38, healthColor: RED, due: 'Passed 1 Aug', dueColor: RED, owner: 'Taha', service: 'Website', client: 'copperline' },
  { name: 'Meridian Dental — SEO', sub: 'Month 3 of 3 · $400/mo', status: 'In progress · 14/20', statusColor: 'INK', health: 86, healthColor: GREEN, due: 'Fri 8 Aug', dueColor: 'INK', owner: 'Ahmed', service: 'SEO', client: 'meridian' },
  { name: 'Halcyon Dental — SEO', sub: 'Month 1 of 3 · $600/mo · runbook running', status: 'Waiting on keyword approval', statusColor: AMBER, health: 72, healthColor: AMBER, due: 'Day 14', dueColor: 'INK', owner: 'Ahmed', service: 'SEO', client: 'halcyon', workspace: true },
  { name: 'Volt Fitness — landing page', sub: 'One-off · linked to retainer', status: 'In production', statusColor: 'INK', health: 64, healthColor: AMBER, due: 'Today', dueColor: 'INK', owner: 'Taha', service: 'Website', client: 'volt' },
  { name: 'Northgate Law — logo', sub: 'Round 2 sent', status: 'Waiting on client', statusColor: AMBER, health: 61, healthColor: AMBER, due: 'Thu 7 Aug', dueColor: 'INK', owner: 'Umaid', service: 'Logo', client: 'northgate' },
  { name: 'Aster & Vine — social media', sub: 'Month 1 of 3 · $250/mo', status: 'Review · 12 posts', statusColor: 'INK', health: 79, healthColor: GREEN, due: 'Mon 11 Aug', dueColor: 'INK', owner: 'Mohib', service: 'Social', client: 'aster' },
  { name: 'Brightpath Movers — PPC', sub: 'Onboarding · $500/mo', status: 'Brief · step 2 of 9', statusColor: 'Soft', health: '—', healthColor: 'Faint', due: 'Thu 7 Aug', dueColor: 'INK', owner: 'Hamza', service: 'PPC', client: 'brightpath' },
  { name: 'iFix Deep Computer — SEO', sub: 'Month 2 · $450/mo', status: 'In progress · 11/20', statusColor: 'INK', health: 74, healthColor: AMBER, due: 'Mon 11 Aug', dueColor: 'INK', owner: 'Ahmed', service: 'SEO', client: 'ifix' },
  { name: "Tazla's Aesthetics — SEO", sub: 'Month 1 · $250/mo · runbook running', status: 'Waiting on questionnaire', statusColor: AMBER, health: 58, healthColor: AMBER, due: 'Day 3', dueColor: AMBER, owner: 'Ahmed', service: 'SEO', client: 'tazla' },
  { name: 'Vian Diamonds — SEO', sub: 'Month 2 of 6 · prepaid $2,800', status: 'Backlinks · 18/40', statusColor: 'INK', health: 81, healthColor: GREEN, due: 'Fri 15 Aug', dueColor: 'INK', owner: 'Ahmed', service: 'SEO', client: 'vian' },
  { name: 'Vian Diamonds — social media', sub: 'Month 2 of 6 · prepaid', status: 'Calendar approved', statusColor: 'INK', health: 81, healthColor: GREEN, due: 'Mon 11 Aug', dueColor: 'INK', owner: 'Mohib', service: 'Social', client: 'vian' },
  { name: 'Sea Sea Marine — SEO', sub: 'Month 1 of 6 · prepaid $4,800', status: 'Audit sent — approval pending', statusColor: AMBER, health: 66, healthColor: AMBER, due: 'Day 9', dueColor: 'INK', owner: 'Ahmed', service: 'SEO', client: 'seasea' },
  { name: 'Sea Sea Marine — social media', sub: 'Month 1 of 6 · prepaid', status: 'Grid in production', statusColor: 'INK', health: 66, healthColor: AMBER, due: 'Wed 13 Aug', dueColor: 'INK', owner: 'Mohib', service: 'Social', client: 'seasea' },
  { name: 'Legacy Wear — SEO', sub: 'Month 1 of 3 · $1,200 total', status: 'Keywords sent — approval pending', statusColor: AMBER, health: 70, healthColor: AMBER, due: 'Day 5', dueColor: 'INK', owner: 'Ahmed', service: 'SEO', client: 'legacy' },
  { name: 'Legacy Wear — social media', sub: 'Month 1 of 3', status: 'Calendar drafted', statusColor: 'INK', health: 70, healthColor: AMBER, due: 'Tue 12 Aug', dueColor: 'INK', owner: 'Mohib', service: 'Social', client: 'legacy' }
];

export const CLIENT_ROWS = [
  { id: 'copperline', name: 'Copperline Roofing', services: 'Web, SEO', mrr: '$650', health: 38, healthColor: RED, contact: '12d', contactColor: RED, owner: 'Abdul Ahad', risk: true },
  { id: 'halcyon', name: 'Halcyon Dental', services: 'SEO', mrr: '$600', health: 72, healthColor: AMBER, contact: '1d', contactColor: 'INK', owner: 'Ahmed' },
  { id: 'meridian', name: 'Meridian Dental', services: 'SEO', mrr: '$400', health: 86, healthColor: GREEN, contact: '9d', contactColor: AMBER, owner: 'Ahmed' },
  { id: 'volt', name: 'Volt Fitness', services: 'Social, PPC, Web', mrr: '$400', health: 64, healthColor: AMBER, contact: '4d', contactColor: 'INK', owner: 'Abdul Ahad' },
  { id: 'aster', name: 'Aster & Vine', services: 'Web care, Social', mrr: '$250', health: 79, healthColor: GREEN, contact: '2d', contactColor: 'INK', owner: 'Mohib' },
  { id: 'brightpath', name: 'Brightpath Movers', services: 'PPC', mrr: '$500', health: '—', healthColor: 'Faint', contact: '1d', contactColor: 'INK', owner: 'Hamza' },
  { id: 'northgate', name: 'Northgate Law', services: 'Logo, Web', mrr: '—', health: 61, healthColor: AMBER, contact: '6d', contactColor: 'INK', owner: 'Umaid' },
  { id: 'sana', name: 'Sana Skincare', services: 'Logo, Web', mrr: '—', health: '—', healthColor: 'Faint', contact: '3d', contactColor: 'INK', owner: 'Abdul Ahad' },
  { id: 'ifix', name: 'iFix Deep Computer', services: 'SEO', mrr: '$450', health: 74, healthColor: AMBER, contact: '5d', contactColor: 'INK', owner: 'Ahmed' },
  { id: 'tazla', name: "Tazla's Aesthetics", services: 'SEO', mrr: '$250', health: 58, healthColor: AMBER, contact: '2d', contactColor: 'INK', owner: 'Ahmed' },
  { id: 'vian', name: 'Vian Diamonds', services: 'SEO, Social', mrr: '$467', health: 81, healthColor: GREEN, contact: '3d', contactColor: 'INK', owner: 'Hamza' },
  { id: 'seasea', name: 'Sea Sea Marine', services: 'SEO, Social', mrr: '$800', health: 66, healthColor: AMBER, contact: '7d', contactColor: AMBER, owner: 'Hamza' },
  { id: 'legacy', name: 'Legacy Wear', services: 'SEO, Social', mrr: '$400', health: 70, healthColor: AMBER, contact: '4d', contactColor: 'INK', owner: 'Hamza' }
];

/* Hand-written detail for the two clients with real history. */
export const CLIENT_DETAIL = {
  meridian: {
    mrr: '$400', health: 86, healthColor: GREEN, contact: '9d ago', renews: '31 Aug',
    upsellTitle: 'Upsell — ready now',
    upsellBody: 'Month 3 ends 31 August, traffic is up 38% and nothing has shipped late. Offer six months upfront at 10% off — $2,160.',
    comms: [
      { title: 'Email — follow-up 1', when: '3 AUG', body: 'Nudge on the July report. Opened, no reply.' },
      { title: 'July report sent', when: '28 JUL', body: 'Report and activity sheet delivered by Ahmed.' },
      { title: 'Review call', when: '30 JUN', body: 'Happy with progress. Asked about adding Google Ads later in the year.' }
    ],
    months: {
      1: { summary: 'Month 1 — audit and foundations. Approved 2 June.', files: [
        { name: 'SEO audit.pdf', meta: '38 ISSUES · 22 PAGES', sent: '12 May', status: 'Approved', ok: true },
        { name: 'Keyword map.xlsx', meta: '148 KEYWORDS', sent: '16 May', status: 'Approved', ok: true },
        { name: 'May report.pdf', meta: 'SUMMARY, WORK, RESULTS', sent: '30 May', status: 'Approved', ok: true }
      ] },
      2: { summary: 'Month 2 — on-page and content. Approved 1 July.', files: [
        { name: 'On-page fix log.pdf', meta: '6 TEMPLATES · 14 PAGES', sent: '11 Jun', status: 'Approved', ok: true },
        { name: 'Service pages — 3 live', meta: 'IMPLANTS, WHITENING, VENEERS', sent: '19 Jun', status: 'Approved', ok: true },
        { name: 'June report.pdf', meta: 'TRAFFIC +19% VS MAY', sent: '28 Jun', status: 'Approved', ok: true }
      ] },
      3: { summary: 'Month 3 — current. July pack sent 28 July, no reply after two follow-ups.', files: [
        { name: 'July report.pdf', meta: 'OPENED 2× · NOT ACKNOWLEDGED', sent: '28 Jul', status: 'NO REPLY 9d', ok: false },
        { name: 'Activity sheet — July.xlsx', meta: '31 ITEMS LOGGED', sent: '28 Jul', status: 'Sent', ok: null },
        { name: 'August report — AI draft', meta: 'Awaiting your review', sent: 'Not sent', status: 'Draft', ok: null }
      ] }
    }
  },
  copperline: {
    mrr: '$650', health: 38, healthColor: RED, contact: '12d ago', renews: '18 Aug',
    upsellTitle: 'Upsell — hold',
    upsellBody: 'A social add-on worth $300/mo fits, but health is 38 and the proof is stuck. Clear the hold-up, ship month 2, then ask.',
    comms: [
      { title: 'SMS · OpenPhone — no reply', when: '3 AUG', body: 'Second nudge on the homepage proof. Delivered, not answered.' },
      { title: 'Email — follow-up 1', when: '30 JUL', body: 'Opened three times, no response.' },
      { title: 'Call — Abdul Ahad', when: '21 JUL', body: 'Dave is mid-season and short on time. Asked for a shorter proof round.' }
    ],
    months: {
      1: { summary: 'Month 1 — discovery and structure. Approved 4 June.', files: [
        { name: 'Sitemap and content plan.pdf', meta: '14 PAGES', sent: '20 May', status: 'Approved', ok: true },
        { name: 'Wireframes.pdf', meta: '6 KEY TEMPLATES', sent: '2 Jun', status: 'Approved', ok: true }
      ] },
      2: { summary: 'Month 2 — design proof. Sent 25 July, silent since.', files: [
        { name: 'Homepage proof.pdf', meta: 'OPENED 3× · NO NOTES', sent: '25 Jul', status: 'NO REPLY 12d', ok: false },
        { name: 'Follow-up 1 — email', meta: 'Automated chase', sent: '30 Jul', status: 'No reply', ok: false },
        { name: 'Follow-up 2 — SMS', meta: 'DELIVERED, NOT ANSWERED', sent: '3 Aug', status: 'No reply', ok: false }
      ] },
      3: { summary: 'Month 3 has not started. Build is on hold until the proof is signed off.', files: [] }
    }
  }
};

export const FALLBACK_DETAIL = {
  mrr: '—', health: '—', healthColor: 'Faint', contact: '—', renews: '—',
  upsellTitle: 'No upsell yet',
  upsellBody: 'Deliver a full month on time before suggesting anything.',
  comms: [{ title: 'No history yet', when: '', body: 'Connect an inbox to pull past email into this client.' }],
  months: {
    1: { summary: 'Nothing delivered yet.', files: [] },
    2: { summary: 'Nothing delivered yet.', files: [] },
    3: { summary: 'Nothing delivered yet.', files: [] }
  }
};

export const CONTACTS = {
  'Copperline Roofing': { who: 'Dave Mullen', phone: '+44 7700 900412' },
  'Meridian Dental': { who: 'Dr Shah', phone: '+44 7700 900255' },
  'Halcyon Dental': { who: 'Priya Raman', phone: '+44 7700 900188' },
  'Volt Fitness': { who: 'Ryan Cole', phone: '+44 7700 900771' },
  'Aster & Vine': { who: 'Lena Fox', phone: '+44 7700 900318' },
  'Northgate Law': { who: 'Reception', phone: '+44 7700 900604' },
  'Brightpath Movers': { who: 'Joe Whitcombe', phone: '+44 7700 900529' },
  'Kite & Co.': { who: 'Marta Kite', phone: '+44 7700 900147' },
  'Sana Skincare': { who: 'Nadia Rahman', phone: '+44 7700 900983' },
  'Delta Plumbing': { who: 'Sam Okafor', phone: '+44 7700 900462' },
  'iFix Deep Computer': { who: 'Ibrahim Dib', phone: '+44 7700 900341' },
  "Tazla's Aesthetics": { who: 'Tazla Reppin', phone: '+44 7700 900876' },
  'Vian Diamonds': { who: 'Darshana Desai', phone: '+44 7700 900215' },
  'Sea Sea Marine': { who: 'Operations', phone: '+44 7700 900733' },
  'Legacy Wear': { who: 'Joe', phone: '+44 7700 900668' }
};

/* ------------------------------------------------------------------- plans */

export const PLAN_TEMPLATES = {
  SEO: [
    { text: 'Questionnaire received and attached', date: '13 Aug', done: true },
    { text: 'Keyword list sent — 24 h from questionnaire', date: '14 Aug', done: true },
    { text: 'Keywords approved by client', date: '16 Aug', done: false },
    { text: 'Website audit sent — 48 h from approval', date: '18 Aug', done: false },
    { text: 'Audit approved, content and backlinks start', date: '20 Aug', done: false },
    { text: 'First content batch live', date: '27 Aug', done: false },
    { text: 'Backlink cycle 1 complete', date: '3 Sep', done: false },
    { text: 'Month report + review call', date: '10 Sep', done: false }
  ],
  Website: [
    { text: 'Kick-off call and content collection', date: '13 Aug', done: true },
    { text: 'Sitemap and page list agreed', date: '15 Aug', done: false },
    { text: 'Homepage proof sent', date: '19 Aug', done: false },
    { text: 'Proof signed off by client', date: '22 Aug', done: false },
    { text: 'Inner pages built', date: '29 Aug', done: false },
    { text: 'QA pass and handover', date: '5 Sep', done: false }
  ],
  Logo: [
    { text: 'Brand questionnaire received', date: '13 Aug', done: true },
    { text: 'Moodboard and direction agreed', date: '15 Aug', done: false },
    { text: 'Round 1 concepts sent', date: '19 Aug', done: false },
    { text: 'Revisions round 2', date: '22 Aug', done: false },
    { text: 'Final files and brand sheet delivered', date: '27 Aug', done: false }
  ],
  Social: [
    { text: 'Access to all accounts confirmed', date: '13 Aug', done: true },
    { text: 'Tone, pillars and posting cadence agreed', date: '15 Aug', done: false },
    { text: 'First month calendar sent for approval', date: '18 Aug', done: false },
    { text: 'Calendar approved', date: '20 Aug', done: false },
    { text: 'First 12 posts scheduled', date: '25 Aug', done: false },
    { text: 'Month report + review call', date: '5 Sep', done: false }
  ],
  PPC: [
    { text: 'Ad account and billing access', date: '13 Aug', done: true },
    { text: 'Conversion tracking installed and tested', date: '15 Aug', done: false },
    { text: 'Keyword and audience plan approved', date: '18 Aug', done: false },
    { text: 'Campaigns live', date: '21 Aug', done: false },
    { text: 'First optimisation pass', date: '28 Aug', done: false },
    { text: 'Month report + review call', date: '5 Sep', done: false }
  ]
};

export const RECURRING_TEMPLATES = {
  SEO: [
    { text: 'Backlinks — 20 this month', date: 'By 20th', done: false },
    { text: 'Blogs — 4 posted', date: 'Weekly', done: false },
    { text: 'On-page fixes from the last audit', date: 'By 15th', done: false },
    { text: 'Google Business posts — 4', date: 'Weekly', done: false },
    { text: 'Rank and traffic check', date: 'By 25th', done: false },
    { text: 'Activity sheet updated', date: 'Rolling', done: false },
    { text: 'Month report sent + review call', date: 'Month end', done: false }
  ],
  Website: [
    { text: 'Maintenance and plugin updates', date: 'Weekly', done: false },
    { text: 'Backups verified', date: 'Weekly', done: false },
    { text: 'Speed and uptime check', date: 'By 20th', done: false },
    { text: 'Content or page changes requested', date: 'Rolling', done: false },
    { text: 'Month report sent', date: 'Month end', done: false }
  ],
  Logo: [
    { text: 'Extra assets or resizes requested', date: 'Rolling', done: false },
    { text: 'Brand sheet kept current', date: 'Rolling', done: false }
  ],
  Social: [
    { text: 'Calendar approved for the month', date: 'By 3rd', done: false },
    { text: '12 posts scheduled', date: 'By 8th', done: false },
    { text: 'Reels or video — 3', date: 'By 15th', done: false },
    { text: 'Engagement pass', date: 'Weekly', done: false },
    { text: 'Month report sent + review call', date: 'Month end', done: false }
  ],
  PPC: [
    { text: 'Budget pacing check', date: 'Weekly', done: false },
    { text: 'Negative keywords and search terms', date: 'By 10th', done: false },
    { text: 'Ad and landing page test', date: 'By 18th', done: false },
    { text: 'Conversion and cost per lead review', date: 'By 25th', done: false },
    { text: 'Month report sent + review call', date: 'Month end', done: false }
  ]
};

/* ------------------------------------------------------------------- tasks */

export const TASK_ROWS = [
  { id: 't1', mine: false, owner: 'Taha', initials: 'TA', color: RED, name: 'Site QA pass before handover', who: 'Assigned by me · 4 aug · waiting on my review', project: 'Kite & Co.', status: 'Review', tone: 'amber', due: '2d late' },
  { id: 't2', mine: true, name: 'Landing page build — sections 4-7', who: 'My voice note · 31 jul', project: 'Volt Fitness', status: 'In progress', tone: 'plain', due: 'Today' },
  { id: 't3', mine: true, name: 'Call Dave — homepage proof escalation', who: 'AI Suggested · escalation rule', project: 'Copperline', status: 'Todo', tone: 'plain', due: 'Today' },
  { id: 't9', mine: true, name: 'Approve 12 August posts', who: 'Mohib is waiting on me', project: 'Aster & Vine', status: 'Review', tone: 'amber', due: 'Mon 11 Aug' },
  { id: 't10', mine: true, name: 'Review August report draft', who: 'AI Drafted from 31 items', project: 'Meridian SEO', status: 'Todo', tone: 'plain', due: 'Wed 12 Aug' },
  { id: 't4', mine: false, owner: 'Ahmed', initials: 'AH', color: 'var(--blue-500)', name: 'Build 20 backlinks — 14 done', who: 'Committed in standup · 1 aug', project: 'Meridian SEO', status: 'In progress', tone: 'plain', due: 'Fri 8 Aug' },
  { id: 't5', mine: false, owner: 'Mohib', initials: 'MO', color: AMBER, name: '12 August posts — drafted, needs my approval', who: 'Committed in standup · 1 aug', project: 'Aster & Vine', status: 'Review', tone: 'amber', due: 'Mon 11 Aug' },
  { id: 't6', mine: false, owner: 'Umaid', initials: 'UM', color: 'var(--navy-600)', name: 'Logo round 3 — awaiting client notes', who: 'Assigned by me · 4 aug', project: 'Northgate Law', status: 'Waiting on client', tone: 'amber', due: '4d late' },
  { id: 't7', mine: false, owner: 'Ahmed', initials: 'AH', color: 'var(--blue-500)', name: 'Google Business profile setup', who: 'Auto from PPC process · step 2', project: 'Brightpath PPC', status: 'Todo', tone: 'plain', due: 'Thu 7 Aug' },
  { id: 't8', mine: false, owner: 'Ahmed', initials: 'AH', color: 'var(--blue-500)', name: 'Log July activity sheet', who: 'Auto from SEO process · step 6', project: 'Copperline SEO', status: 'Done', tone: 'green', due: '4 Aug' }
];

export const SEED_ARCHIVE = [
  { id: 'a1', week: 'Week of 27 Jul', name: 'Meridian July report — built and sent', owner: 'Ahmed', project: 'Meridian SEO', closed: '31 Jul', how: 'Completed' },
  { id: 'a2', week: 'Week of 27 Jul', name: 'Brightpath PPC account setup', owner: 'Ahmed', project: 'Brightpath PPC', closed: '30 Jul', how: 'Completed' },
  { id: 'a3', week: 'Week of 27 Jul', name: 'Kite hosting renewal reminder', owner: 'Hamza', project: 'Kite & Co.', closed: '29 Jul', how: 'Removed — duplicate' },
  { id: 'a4', week: 'Week of 20 Jul', name: 'Vian Diamonds keyword approval chase', owner: 'Ahmed', project: 'Vian Diamonds', closed: '25 Jul', how: 'Completed' },
  { id: 'a5', week: 'Week of 20 Jul', name: 'Aster & Vine July calendar', owner: 'Mohib', project: 'Aster & Vine', closed: '22 Jul', how: 'Completed' }
];

export const AGENDA_ROWS = [
  { time: '09:00', kind: 'task', label: 'Halcyon keywords — send to client', meta: 'Ahmed · due in 6 h', pri: 'Now', screen: 'project' },
  { time: '10:30', kind: 'call', label: 'Meridian Dental — monthly review', meta: 'Sarah Whitfield · 30 min', pri: '', screen: 'client', client: 'meridian' },
  { time: '12:00', kind: 'task', label: 'Approve Northgate logo round 3', meta: 'Umaid is waiting on you', pri: 'Now', screen: 'approvals' },
  { time: '14:00', kind: 'task', label: 'Kite & Co. QA sign-off', meta: 'Taha · 2 days late', pri: 'Late', screen: 'tasks' },
  { time: '15:30', kind: 'call', label: 'Copperline Roofing — chase the proof', meta: 'Dave Mullen · 12 days silent', pri: 'Now', screen: 'client', client: 'copperline' },
  { time: '16:30', kind: 'task', label: 'Send Brightpath month 1 report', meta: 'Draft ready in the report builder', pri: '', screen: 'builder' },
  { time: 'Tomorrow', kind: 'task', label: 'Volt Fitness renewal call prep', meta: 'Renews in 9 days', pri: '', screen: 'retainers' }
];

/* --------------------------------------------------------- people and load */

export const TEAM = [
  { initials: 'AA', color: 'var(--blue-600)', name: 'Abdul Ahad', role: 'Admin — owner', access: 'Full control, billing, upsells', note: 'Sees everything. Final approval on client-facing work.' },
  { initials: 'HZ', color: GREEN, name: 'Hamza', role: 'Project manager', access: 'All projects, all people', note: 'Oversees the team and makes sure production delivers.' },
  { initials: 'AH', color: 'var(--blue-500)', name: 'Ahmed', role: 'SEO specialist', access: 'SEO workspace', note: 'Audits, keywords, backlinks, on-page.' },
  { initials: 'TA', color: RED, name: 'Taha', role: 'Developer', access: 'Website projects', note: 'Builds, fixes, speed and technical work.' },
  { initials: 'UM', color: 'var(--navy-600)', name: 'Umaid', role: 'Designer', access: 'Design and branding', note: 'Logos, web design, content design.' },
  { initials: 'MO', color: AMBER, name: 'Mohib', role: 'Social media', access: 'Social projects', note: 'Calendars, posts, community replies.' }
];

/* The six roles the matrix has a column for, in column order. Every team member
   maps onto exactly one. */
export const ROLES = ['Admin', 'Project mgr', 'SEO', 'Designer', 'Developer', 'Social'];

export const ROLE_OF = {
  'Admin — owner': 'Admin',
  'Project manager': 'Project mgr',
  'SEO specialist': 'SEO',
  'Developer': 'Developer',
  'Designer': 'Designer',
  'Social media': 'Social'
};

/* Capabilities are keyed so code can ask `can(state, 'assistant')` rather than
   matching on a label. `locked` rows cannot be taken away from Admin — an owner
   must never be able to lock themselves out of their own settings. */
export const CAPABILITIES = [
  /* Who may open the office system at all. Delivery roles work in the team app;
     without this they are shown the door rather than a half-empty CRM. */
  { key: 'officeAccess', label: 'Open the office system', seed: [1, 1, 0, 0, 0, 0], locked: true },
  { key: 'switchApps', label: 'Move between the office and the team app', seed: [1, 0, 0, 0, 0, 0], locked: true },

  { key: 'billing', label: 'See client billing and revenue', seed: [1, 1, 0, 0, 0, 0] },
  { key: 'sales', label: 'Work the sales pipeline and leads', seed: [1, 1, 0, 0, 0, 0] },
  { key: 'sendFiles', label: 'Send files to a client', seed: [1, 1, 0, 0, 0, 0] },
  { key: 'assign', label: 'Assign work to other people', seed: [1, 1, 0, 0, 0, 0] },
  { key: 'complete', label: 'Mark a deliverable complete', seed: [1, 1, 1, 1, 1, 1] },
  { key: 'approve', label: 'Approve work before it goes out', seed: [1, 1, 0, 0, 0, 0] },
  { key: 'upsell', label: 'Create or change an upsell', seed: [1, 1, 0, 0, 0, 0] },
  { key: 'oversight', label: 'See reports and the activity trail', seed: [1, 1, 0, 0, 0, 0] },
  { key: 'settings', label: 'Change settings, team and permissions', seed: [1, 0, 0, 0, 0, 0], locked: true },
  { key: 'assistant', label: 'Use the AI assistant', seed: [1, 0, 0, 0, 0, 0], locked: true },
  { key: 'aiKeys', label: 'Manage AI keys and routing', seed: [1, 0, 0, 0, 0, 0], locked: true }
];

/* Which capability each office screen sits behind. A screen with no entry is
   open to anyone who can open the office at all. */
export const SCREEN_ACCESS = {
  approvals: 'approve',
  leads: 'sales',
  sales: 'sales',
  proposal: 'sales',
  retainers: 'billing',
  invoices: 'billing',
  capacity: 'assign',
  reports: 'oversight',
  activity: 'oversight',
  builder: 'sendFiles',
  settings: 'settings',
  onboarding: 'settings'
};

export const CAPACITY_ROWS = [
  { name: 'Ahmed', role: 'SEO', initials: 'AH', color: 'var(--blue-500)', load: 118, hours: '47h of 40h', items: 'Halcyon keywords, Meridian backlinks, Copperline audit', verdict: 'Over — move one job' },
  { name: 'Umaid', role: 'Designer', initials: 'UM', color: 'var(--navy-600)', load: 92, hours: '37h of 40h', items: 'Northgate logo r3, Sana brand mark', verdict: 'Full' },
  { name: 'Taha', role: 'Developer', initials: 'TA', color: RED, load: 64, hours: '26h of 40h', items: 'Volt landing page, Kite QA fixes', verdict: 'Room for the Halcyon audit fixes' },
  { name: 'Mohib', role: 'Social', initials: 'MO', color: AMBER, load: 71, hours: '28h of 40h', items: 'Aster calendar, Volt grid', verdict: 'Room for one more client' },
  { name: 'Hamza', role: 'Project manager', initials: 'HZ', color: GREEN, load: 86, hours: '34h of 40h', items: 'Oversight across 8 projects, Delta proposal', verdict: 'Fine' },
  { name: 'Abdul Ahad', role: 'Admin', initials: 'AA', color: 'var(--blue-600)', load: 44, hours: '18h of 40h', items: '6 approvals, 2 client calls', verdict: 'Approvals are the constraint, not hours' }
];

/* ------------------------------------------------------------ money and deals */

export const INVOICE_ROWS = [
  { ref: 'INV-0231', client: 'Copperline Roofing', what: 'August retainer', amount: '$650', due: '18 Aug', state: 'Scheduled', tone: 'plain' },
  { ref: 'INV-0230', client: 'Halcyon Dental', what: 'SEO month 1', amount: '$600', due: '4 Aug', state: 'Paid', tone: 'green' },
  { ref: 'INV-0229', client: 'Meridian Dental', what: 'July retainer', amount: '$400', due: '28 Jul', state: 'Query raised', tone: 'amber' },
  { ref: 'INV-0228', client: 'Brightpath Movers', what: 'PPC month 1 + setup', amount: '$800', due: '28 Jul', state: 'Paid', tone: 'green' },
  { ref: 'INV-0227', client: 'Kite & Co.', what: 'Website final 50%', amount: '$1,200', due: '22 Jul', state: 'Overdue 15 days', tone: 'red' },
  { ref: 'INV-0226', client: 'Volt Fitness', what: 'July retainer', amount: '$400', due: '2 Jul', state: 'Paid', tone: 'green' }
];

export const RETAINERS = [
  { client: 'Meridian Dental', plan: 'SEO growth', sold: '6 May 2026', term: '3 months', value: '$400/mo', total: '$1,200', ends: '31 Aug 2026', daysLeft: 25, state: 'Expiring this month', tone: 'amber' },
  { client: 'Copperline Roofing', plan: 'Website care + SEO', sold: '18 Feb 2026', term: 'Rolling monthly', value: '$650/mo', total: '$3,900', ends: '18 Aug 2026', daysLeft: 12, state: 'Expiring this month', tone: 'red' },
  { client: 'Volt Fitness', plan: 'Social media', sold: '2 Jan 2026', term: '12 months', value: '$400/mo', total: '$4,800', ends: '2 Jan 2027', daysLeft: 149, state: 'Healthy', tone: 'green' },
  { client: 'Aster & Vine', plan: 'Web care + social', sold: '1 Jul 2026', term: '3 months', value: '$250/mo', total: '$750', ends: '30 Sep 2026', daysLeft: 55, state: 'Next month', tone: 'plain' },
  { client: 'Brightpath Movers', plan: 'PPC management', sold: '28 Jul 2026', term: '3 months', value: '$500/mo', total: '$1,500', ends: '28 Oct 2026', daysLeft: 83, state: 'Healthy', tone: 'green' },
  { client: 'Kite & Co.', plan: 'Hosting + maintenance', sold: '12 Sep 2025', term: '12 months', value: '$90/mo', total: '$1,080', ends: '12 Sep 2026', daysLeft: 37, state: 'Next month', tone: 'plain' },
  { client: 'iFix Deep Computer', plan: 'SEO', sold: '3 Jul 2026', term: 'Rolling monthly', value: '$450/mo', total: '$900', ends: '3 Sep 2026', daysLeft: 28, state: 'Next month', tone: 'plain' },
  { client: "Tazla's Aesthetics", plan: 'SEO', sold: '1 Aug 2026', term: 'Rolling monthly', value: '$250/mo', total: '$250', ends: '1 Sep 2026', daysLeft: 26, state: 'Next month', tone: 'plain' },
  { client: 'Vian Diamonds', plan: 'SEO + social media', sold: '2 Jul 2026', term: '6 months prepaid', value: '$467/mo', total: '$2,800', ends: '2 Jan 2027', daysLeft: 149, state: 'Healthy', tone: 'green' },
  { client: 'Sea Sea Marine', plan: 'SEO + social media', sold: '28 Jul 2026', term: '6 months prepaid', value: '$800/mo', total: '$4,800', ends: '28 Jan 2027', daysLeft: 175, state: 'Healthy', tone: 'green' },
  { client: 'Legacy Wear', plan: 'SEO + social media', sold: '4 Aug 2026', term: '3 months', value: '$400/mo', total: '$1,200', ends: '4 Nov 2026', daysLeft: 90, state: 'Healthy', tone: 'green' }
];

export const RENEWALS = [
  { client: 'Copperline Roofing', plan: 'Website care + SEO', due: '18 Aug', value: '$650/mo', ask: 'Renew + add social $300/mo', score: 34, results: 'Flat — the build is on hold', tone: 'Short replies, then silence', verdict: 'At risk', level: 'red' },
  { client: 'Meridian Dental', plan: 'SEO growth', due: '31 Aug', value: '$400/mo', ask: '6 months upfront — $2,160', score: 84, results: 'Traffic +38%, 14 keywords on page 1', tone: 'Warm, replies within a day historically', verdict: 'Ask now', level: 'green' },
  { client: 'Aster & Vine', plan: 'Web care + social', due: '30 Sep', value: '$250/mo', ask: 'Add PPC — $500/mo', score: 66, results: 'Engagement +22%, no lead data yet', tone: 'Friendly but quiet for 3 weeks', verdict: 'Book a call first', level: 'amber' },
  { client: 'Kite & Co.', plan: 'Hosting + maintenance', due: '12 Sep', value: '$90/mo', ask: 'Roll to annual — $1,080 upfront', score: 58, results: 'Site stable, one late QA from us', tone: 'Neutral, transactional', verdict: 'Clear the late item first', level: 'amber' },
  { client: "Tazla's Aesthetics", plan: 'SEO', due: '1 Sep', value: '$250/mo', ask: '3 months upfront — $675', score: 62, results: 'Month 1 still running', tone: 'Responsive, new relationship', verdict: 'Ask after month 1 report', level: 'amber' },
  { client: 'iFix Deep Computer', plan: 'SEO', due: '3 Sep', value: '$450/mo', ask: '6 months upfront — $2,430', score: 74, results: '11 of 20 keywords moving up', tone: 'Steady, replies same day', verdict: 'Ask now', level: 'green' }
];

export const FRONT_STAGES = [
  { label: 'New lead', cards: [{ name: 'Halcyon Dental', sub: 'Website + SEO', tag: 'FORM · 1d' }, { name: 'Rowan Cafe', sub: 'Logo', tag: 'EMAIL · 2d' }] },
  { label: 'Contacted', cards: [{ name: 'Pine Ridge Vet', sub: 'Social media', tag: 'Call booked' }] },
  { label: 'Qualified', cards: [{ name: 'Delta Plumbing', sub: 'PPC · $500/mo', tag: 'AA · 4d' }] },
  { label: 'Proposal sent', cards: [{ name: 'Verano Interiors', sub: 'Website $2,400', tag: 'SILENT 8d', alert: true }] },
  { label: 'Negotiation', cards: [{ name: 'Brightpath Movers', sub: 'PPC scope revision', tag: 'AA · Today' }] },
  { label: 'Won', cards: [{ name: 'Sana Skincare', sub: 'Logo + website', tag: 'Create project', win: true }] }
];

export const UPSELL_STAGES = [
  { label: 'Identified', cards: [{ name: 'Meridian Dental', sub: '$400/mo → 6 months upfront', tag: '+$2,160', win: true }, { name: 'Aster & Vine', sub: 'Add PPC service', tag: '+$500/mo' }] },
  { label: 'Discussed', cards: [{ name: 'Volt Fitness', sub: 'Social → Growth $750/mo', tag: '+$350/mo' }] },
  { label: 'Proposal sent', cards: [{ name: 'Northgate Law', sub: 'Care plan after launch', tag: 'SENT 4d' }] },
  { label: 'Won', cards: [{ name: 'Copperline Roofing', sub: 'SEO added to retainer', tag: 'Add service', win: true }] }
];

export const PROPOSAL_LINES = [
  { item: 'Conversion tracking setup', detail: 'Call tracking, form goals, GA4 events. Done in week one.', price: '$300', type: 'One-off' },
  { item: 'PPC management', detail: 'Emergency callout campaigns, weekly optimisation, monthly report. 3 month minimum.', price: '$500/mo', type: 'Retainer' },
  { item: 'Landing page review', detail: 'One round of conversion fixes on the pages we send traffic to.', price: 'Included', type: 'Bundled' }
];

/* ------------------------------------------------------------------- leads */

export const LEAD_LIST = [
  { id: 'rowan', name: 'Rowan Cafe', when: '2d', blurb: 'Logo only, small budget. Opening a second site in October.', src: 'Email · matched to new contact' },
  { id: 'delta', name: 'Delta Plumbing', when: '4d', blurb: 'PPC, $500/mo budget confirmed on call.', src: 'Qualified · abdul ahad' },
  { id: 'pine', name: 'Pine Ridge Vet', when: '6d', blurb: 'Social media. Call booked Friday.', src: 'Contacted · abdul ahad' }
];

export const LEAD_DETAIL = {
  halcyon: {
    name: 'Halcyon Dental', contact: 'Priya Raman · priya@halcyondental.co.uk · +44 7700 900188 · Leeds',
    value: '$3,600', fit: '82', source: 'Intake form', owner: 'Abdul Ahad',
    quals: [
      ['Budget', '$1,200/mo stated, flexible for results'],
      ['Timeline', 'Wants to start September'],
      ['Decision maker', 'Priya, practice owner. No committee.'],
      ['Risk', 'Currently with another agency until 31 Aug']
    ],
    suggestion: 'Website rebuild ($2,400 one-off) plus SEO growth ($600/mo, 3-month minimum). Matches budget and the September start.',
    intake: ['Current site: halcyondental.co.uk, WordPress, 2019', 'Main problem: "we rank nowhere for implants"', 'Competitors named: Bright Smile Leeds, Northside Dental', 'Wants: more implant enquiries, faster site, new booking flow']
  },
  rowan: {
    name: 'Rowan Cafe', contact: 'Jamie Rowan · jamie@rowancafe.co.uk · Leeds',
    value: '$600', fit: '48', source: 'Email', owner: 'Unassigned',
    quals: [
      ['Budget', 'Under $800 total'],
      ['Timeline', 'Before the October opening'],
      ['Decision maker', 'Jamie, owner'],
      ['Risk', 'One-off work, no retainer path yet']
    ],
    suggestion: 'Logo package ($600). Revisit social media once the second site opens.',
    intake: ['No current brand assets', 'Wants something that works on cups and signage', 'Second location opening October']
  },
  delta: {
    name: 'Delta Plumbing', contact: 'Sam Okafor · sam@deltaplumbing.co.uk · Bradford',
    value: '$6,000', fit: '88', source: 'Referral', owner: 'Abdul Ahad',
    quals: [
      ['Budget', '$500/mo confirmed on call'],
      ['Timeline', 'Start immediately'],
      ['Decision maker', 'Sam, owner-operator'],
      ['Risk', 'Has been burned by a previous PPC agency']
    ],
    suggestion: 'PPC management ($500/mo, 3-month minimum) with a transparent weekly spend report.',
    intake: ['Currently running ads themselves', 'No conversion tracking installed', 'Wants emergency callout leads specifically']
  },
  pine: {
    name: 'Pine Ridge Vet', contact: 'Dr Helen Vance · helen@pineridgevet.co.uk · Harrogate',
    value: '$4,800', fit: '71', source: 'Intake form', owner: 'Abdul Ahad',
    quals: [
      ['Budget', '$400/mo indicated'],
      ['Timeline', 'Call booked Friday'],
      ['Decision maker', 'Helen, plus a practice manager'],
      ['Risk', 'Wants daily posting, which is above the package']
    ],
    suggestion: 'Social media growth ($400/mo). Set posting expectations on the Friday call.',
    intake: ['Instagram exists, 400 followers, dormant since March', 'Wants more puppy-vaccination enquiries', 'Has photos already']
  }
};

/* --------------------------------------------------- inbox, approvals, alerts */

export const APPROVAL_QUEUE = [
  { what: 'Halcyon keyword map — client reply drafted', from: 'Assistant', client: 'Halcyon Dental', holdsUp: 'Releases the 48h audit clock', waited: '2 days', tone: 'red', kind: 'Send' },
  { what: '12 August social posts', from: 'Mohib', client: 'Aster & Vine', holdsUp: 'Mohib cannot schedule without sign-off', waited: '5 days', tone: 'red', kind: 'Approve' },
  { what: 'Kite & Co. site QA pass', from: 'Taha', client: 'Kite & Co.', holdsUp: 'Handover and final invoice', waited: '2 days', tone: 'red', kind: 'Review' },
  { what: 'Northgate logo round 3', from: 'Umaid', client: 'Northgate Law', holdsUp: 'Client is waiting on the next round', waited: '1 day', tone: 'amber', kind: 'Approve' },
  { what: 'Meridian August report draft', from: 'Assistant', client: 'Meridian Dental', holdsUp: 'Report is due before the renewal call', waited: '6 hours', tone: 'plain', kind: 'Review' },
  { what: 'Delta Plumbing PPC proposal', from: 'Hamza', client: 'Delta Plumbing (lead)', holdsUp: 'Lead has been qualified 4 days', waited: '1 day', tone: 'amber', kind: 'Send' }
];

export const INBOX_THREADS = [
  { channel: 'Call · openphone', client: 'Copperline Roofing', who: 'Dave Mullen', preview: 'Missed call, 3m 12s voicemail. Assistant transcript: mid-season, wants a shorter proof round, will look at the homepage this week.', when: '11:04 today', tone: 'red', flag: 'First contact in 12 days' },
  { channel: 'Email · outlook', client: 'Halcyon Dental', who: 'Priya Raman', preview: 'Thanks for the keyword list — the practice manager wants to add whitening terms. Can we hop on a quick call Thursday?', when: '09:41 today', tone: 'green', flag: 'Clears the keyword gate' },
  { channel: 'Email · outlook', client: 'Copperline Roofing', who: 'Dave Mullen', preview: 'Approved — the inner pages look great, go ahead and build them out.', when: '08:52 today', tone: 'green', flag: 'Unblocks work that is waiting' },
  { channel: 'Email · outlook', client: 'Meridian Dental', who: 'Accounts', preview: 'Query on the July invoice — the amount looks different from June.', when: 'Yesterday', tone: 'plain', flag: 'Billing, not delivery' },
  { channel: 'SMS · Openphone', client: 'Volt Fitness', who: 'Ryan Cole', preview: 'Grid looks great this month. Send me the numbers when you have them.', when: 'Yesterday', tone: 'green', flag: 'Warm — good upsell moment' },
  { channel: 'Email · outlook', client: 'Aster & Vine', who: 'Lena Fox', preview: 'Sorry for the slow reply, we have been short-staffed. Will review the calendar tomorrow.', when: '2 days ago', tone: 'amber', flag: 'Silence counter reset' },
  { channel: 'Call · openphone', client: 'Northgate Law', who: 'Reception', preview: 'Outbound, 42s. Left a message about logo round 2 feedback.', when: '3 days ago', tone: 'plain', flag: 'No answer yet' }
];

/* One assistant ask per inbox thread, in order. */
export const ASK_FOR = [
  { kind: 'call', yes: 'Book it', slot: 'Today 16:00', why: 'Agree a shorter proof round', q: 'Book a 20-minute call with Dave to agree a shorter proof round?', d: 'He said mid-season and asked for fewer rounds. Twelve days silent, two follow-ups already sent — a call is the fastest way to unstick the build.', done: 'Call booked for today 16:00. Invite sent from Outlook, agenda attached.' },
  { kind: 'task', yes: 'Add the task', task: 'Add whitening terms to the Halcyon keyword map', owner: 'Ahmed', due: 'In 24 h', mine: false, q: 'Add a task for Ahmed to include whitening terms, and hold the keyword approval?', d: 'The practice manager asked for extra terms. If the map changes, the 24-hour approval clock should restart from the new list.', done: 'Task added for Ahmed, due in 24 hours. Keyword approval put back to pending.' },
  { kind: 'task', yes: 'Add the task', task: 'Explain the July invoice difference to Meridian accounts', owner: 'Hamza', due: 'Today', mine: false, q: 'Reply with the July invoice breakdown and flag it to Hamza?', d: 'June was $400, July was $600 because month 1 setup was included. A one-line explanation usually settles this.', done: 'Task added for Hamza, due today. Draft reply saved but not sent.' },
  { kind: 'task', yes: 'Add the follow-up', task: 'Send Volt Fitness the August numbers', owner: 'Me', due: 'Tomorrow', mine: true, q: 'Add a follow-up to send Ryan the numbers tomorrow?', d: 'He asked for them and the tone is warm. This is also the natural moment to raise the renewal.', done: 'Follow-up added for tomorrow, with a note to raise the renewal on the same message.' },
  { kind: 'call', yes: 'Book it', slot: 'Thursday 11:00', why: 'Check-in — calendar approval', q: 'Book a check-in with Lena for Thursday?', d: 'She has been short-staffed and quiet for three weeks. The calendar approval is the only thing outstanding.', done: 'Check-in booked for Thursday 11:00.' },
  { kind: 'task', yes: 'Add the task', task: 'Chase Northgate for logo round 2 feedback', owner: 'Umaid', due: 'Tomorrow', mine: false, q: 'Try again tomorrow and add a chase task for Umaid?', d: 'One voicemail, no answer. Reception is the only number on file — worth asking for a direct line.', done: 'Chase task added for Umaid, due tomorrow.' }
];

export const NOTIFICATIONS = [
  { title: 'Copperline passed 12 days of silence', body: 'Two follow-ups sent. Escalation rule says call.', when: '08:00', tone: 'red' },
  { title: 'Kite & Co. QA is 2 days late', body: 'Assigned to you. It holds up the handover.', when: '07:55', tone: 'amber' },
  { title: 'Hamza finished 4 backlinks', body: 'Meridian SEO now at 14 of 20.', when: '09:41', tone: 'plain' },
  { title: 'Meridian is upsell-ready', body: 'Month 3 ends 31 Aug. Six months upfront is worth $2,160.', when: 'Yesterday', tone: 'green' },
  { title: 'New lead — Halcyon Dental', body: 'Website and SEO, from the intake form.', when: 'Yesterday', tone: 'plain' }
];

export const AUDIT_ENTRIES = [
  { group: 'Today', items: [
    { who: 'HZ', color: GREEN, text: 'Ahmed logged 4 backlinks on Meridian SEO', when: '09:41' },
    { who: 'AI', color: 'var(--navy-600)', text: 'Assistant drafted August report from 31 activity items', when: '08:02' },
    { who: 'AA', color: 'var(--blue-600)', text: 'Abdul Ahad changed Copperline risk from medium to high', when: '07:55' }
  ] },
  { group: 'Yesterday', items: [
    { who: 'UM', color: 'var(--navy-600)', text: 'Umaid moved Northgate logo r2 to Sent to client', when: '16:20' },
    { who: 'AA', color: 'var(--blue-600)', text: 'Abdul Ahad pushed Kite & Co. QA deadline by 2 days', when: '14:07' },
    { who: 'SYS', color: 'var(--ink-500)', text: 'Follow-up 2 sent automatically to Copperline Roofing', when: '09:00' }
  ] },
  { group: 'Earlier this week', items: [
    { who: 'HZ', color: GREEN, text: 'Ahmed marked SEO step 6 complete on Copperline', when: '4 AUG' },
    { who: 'AA', color: 'var(--blue-600)', text: 'Abdul Ahad added SEO service to Copperline Roofing', when: '1 AUG' },
    { who: 'SYS', color: 'var(--ink-500)', text: 'Volt Fitness approved July grid', when: '1 AUG' }
  ] }
];

/* ----------------------------------------------------------------- project */

export const RUNBOOK = [
  { id: 'r1', trigger: 'Trigger — client questionnaire uploaded', name: 'Questionnaire received', detail: 'Drop the completed questionnaire on the project. The system reads it, marks the project started and opens the keyword clock.', clock: 'Starts the 24H clock', owner: 'Auto', state: 'done', when: 'Received 09:12, 4 Aug' },
  { id: 'r2', trigger: 'SLA — 24 hours from questionnaire', name: 'Keyword research delivered', detail: 'Keyword map built and sent to the client. Mark it sent here and the approval wait begins.', clock: 'Due in 24H', owner: 'Ahmed', state: 'done', when: 'Sent 14:40, 4 Aug' },
  { id: 'r3', trigger: 'Gate — waiting on client', name: 'Keyword approval', detail: 'Nothing downstream moves until this is approved. Silence here counts against client health and triggers the chase rules.', clock: 'Waiting 2 days', owner: 'Client', state: 'current', when: 'Chased once, 5 Aug' },
  { id: 'r4', trigger: 'SLA — 48 hours from keyword approval', name: 'Website audit delivered', detail: 'Full technical and on-page audit sent to the client. Marking it sent starts the second approval wait.', clock: 'Due in 48H', owner: 'Ahmed', state: 'todo', when: 'Not started' },
  { id: 'r5', trigger: 'Gate — waiting on client', name: 'Audit approval', detail: 'On approval the project splits into two parallel tracks below.', clock: 'Holds both tracks', owner: 'Client', state: 'todo', when: 'Not started' },
  { id: 'r6', trigger: 'Track A — content', name: 'Blogs and on-page content', detail: 'Content team writes and publishes to the approved keyword map. Runs alongside track B.', clock: 'Due by day 14', owner: 'Ahmed + Umaid', state: 'todo', when: 'Not started' },
  { id: 'r7', trigger: 'Track B — technical and authority', name: 'Audit fixes and backlinks', detail: 'SEO and development work the audit list while backlinks are built in the background.', clock: 'Due by day 14', owner: 'Ahmed + Taha', state: 'todo', when: 'Not started' },
  { id: 'r8', trigger: 'Reminder — 7 days before month end', name: 'Build the monthly report', detail: 'Pulls Search Console, Analytics and Google Business figures plus everything logged in the project, and drafts the report for review.', clock: 'Fires day 23', owner: 'Auto + Abdul Ahad', state: 'todo', when: 'Not started' },
  { id: 'r9', trigger: 'Gate — client', name: 'Report sent and approved', detail: 'Sent, then chased on the standard schedule. Approval closes month one and opens the month two plan.', clock: 'Closes month 1', owner: 'Abdul Ahad', state: 'todo', when: 'Not started' }
];

export const LIVE_STAGES = [
  { id: 'p0', name: 'Questionnaire from client', waiting: 'Waiting for the file', action: 'Attach questionnaire', note: 'Drop the completed questionnaire here. Attaching it starts the project and the 24-hour keyword clock.', clock: 'Clock not started' },
  { id: 'p1', name: 'Keyword research', waiting: 'Due in 24 hours', action: 'Mark keywords sent', note: 'Ahmed builds the keyword map from the questionnaire. Sending it starts the client approval wait.', clock: '18H 40M LEFT' },
  { id: 'p2', name: 'Keyword approval', waiting: 'Waiting on client', action: 'Client approved keywords', note: 'Chased automatically at day 5 and day 10. Silence here counts against health.', clock: 'Waiting 2 days' },
  { id: 'p3', name: 'Website audit', waiting: 'Due in 48 hours', action: 'Mark audit sent', note: 'Technical and on-page audit, built against the approved keywords.', clock: '47H 12M LEFT' },
  { id: 'p4', name: 'Audit approval', waiting: 'Waiting on client', action: 'Client approved audit', note: 'Neither delivery track can start until this clears.', clock: 'Waiting' },
  { id: 'p5', name: 'Delivery — two tracks running', waiting: 'Due day 14', action: 'Mark both tracks complete', note: 'Content and technical work run in parallel from here.', clock: '9 DAYS LEFT' },
  { id: 'p6', name: 'Monthly report', waiting: 'Drafts day 23', action: 'Send report to client', note: 'Pulls Search Console, Analytics, Google Business and Semrush plus everything logged here.', clock: 'Reminder set' },
  { id: 'p7', name: 'Month one closed', waiting: 'Report approved', action: 'Plan month two', note: 'From here the project runs on deliverables and the risk score watches the trend.', clock: 'Complete' }
];

export const TRACK_WORK = {
  content: [
    { name: '4 blog posts, 900+ words', owner: 'Ahmed', due: 'Day 14', state: 'Waiting on audit approval' },
    { name: 'On-page copy for 3 service pages', owner: 'Ahmed', due: 'Day 12', state: 'Not started' },
    { name: '4 Google Business posts', owner: 'Mohib', due: 'Day 14', state: 'Not started' }
  ],
  technical: [
    { name: 'Audit fixes — 38 issues', owner: 'Taha', due: 'Day 14', state: 'Waiting on audit approval' },
    { name: '20 backlinks, DR30+', owner: 'Ahmed', due: 'Day 14', state: 'Waiting on audit approval' },
    { name: 'Schema and speed pass', owner: 'Taha', due: 'Day 14', state: 'Not started' }
  ]
};

export const RANK_ROWS = [
  { term: 'dental implants leeds', start: '24', now: '24', src: 'Semrush' },
  { term: 'emergency dentist leeds', start: '31', now: '31', src: 'Semrush' },
  { term: 'teeth whitening leeds', start: '18', now: '18', src: 'Semrush' },
  { term: 'invisalign near me', start: '—', now: '—', src: 'Search Console' }
];

export const SEED_GOALS = [
  { text: 'Rank top 3 for "dental implants leeds"', meta: 'Baseline position 24 · agreed 4 Aug', progress: 'Month 3 target', done: false },
  { text: 'Double implant enquiries by month 6', meta: '9/mo at start', progress: 'Tracking', done: false },
  { text: 'Fix everything stopping Google indexing us', meta: '38 issues found in the audit', progress: 'Month 1', done: false }
];

export const SEED_DELIVERABLES = [
  { name: 'Backlinks from DR30+ sites', qty: '20', due: 'Day 24', owner: 'Ahmed' },
  { name: 'Blog posts, 900+ words', qty: '4', due: 'Day 26', owner: 'Ahmed' },
  { name: 'Google Business posts', qty: '4', due: 'Day 20', owner: 'Mohib' },
  { name: 'Monthly report and review call', qty: '1', due: 'Day 28', owner: 'Abdul Ahad' }
];

/* --------------------------------------------------------------- processes */

export const PROCESSES = {
  SEO: [
    ['01', 'Technical audit', 'Ahmed', 'Day 3', ''],
    ['02', 'Keyword map and cluster plan', 'Ahmed', 'Day 6', 'Approval'],
    ['03', 'On-page fixes', 'Taha', 'Day 12', ''],
    ['04', 'Build 20 backlinks', 'Ahmed', 'Day 24', 'Evidence'],
    ['05', 'Publish 4 blog posts', 'Umaid', 'Day 26', 'Approval'],
    ['06', 'Compile activity sheet', 'Auto — AI', 'Day 27', ''],
    ['07', 'Send monthly report', 'Hamza', 'Day 28', 'Client'],
    ['08', 'Monthly review call', 'Admin', 'Day 30', 'Upsell']
  ],
  Website: [
    ['01', 'Discovery call and brief', 'Hamza', 'Day 2', ''],
    ['02', 'Sitemap and content plan', 'Hamza', 'Day 6', 'Approval'],
    ['03', 'Wireframes', 'Umaid', 'Day 10', 'Approval'],
    ['04', 'Homepage design proof', 'Umaid', 'Day 16', 'Client'],
    ['05', 'Inner page designs', 'Umaid', 'Day 22', 'Client'],
    ['06', 'Build', 'Taha', 'Day 34', ''],
    ['07', 'QA pass', 'Taha', 'Day 38', 'Approval'],
    ['08', 'Launch and handover', 'Hamza', 'Day 40', 'Client'],
    ['09', 'Offer care plan', 'Admin', 'Day 45', 'Upsell']
  ],
  Logo: [
    ['01', 'Brand questionnaire', 'Hamza', 'Day 2', 'Client'],
    ['02', 'Moodboard', 'Umaid', 'Day 5', 'Client'],
    ['03', 'Round 1 — three routes', 'Umaid', 'Day 10', 'Client'],
    ['04', 'Round 2 — refine chosen route', 'Umaid', 'Day 15', 'Client'],
    ['05', 'Round 3 — final tweaks', 'Umaid', 'Day 19', 'Client'],
    ['06', 'Deliver files and guidelines', 'Umaid', 'Day 22', ''],
    ['07', 'Offer website or social', 'Admin', 'Day 25', 'Upsell']
  ],
  Social: [
    ['01', 'Account audit and access', 'Hamza', 'Day 2', ''],
    ['02', 'Content pillars and tone', 'Umaid', 'Day 5', 'Approval'],
    ['03', 'Monthly calendar', 'Umaid', 'Day 8', 'Client'],
    ['04', 'Design 12 posts', 'Umaid', 'Day 18', 'Approval'],
    ['05', 'Schedule and publish', 'Umaid', 'Day 20', ''],
    ['06', 'Community replies', 'Umaid', 'Ongoing', ''],
    ['07', 'Monthly report', 'Hamza', 'Day 28', 'Client'],
    ['08', 'Review call', 'Admin', 'Day 30', 'Upsell']
  ],
  PPC: [
    ['01', 'Account and billing access', 'Hamza', 'Day 2', ''],
    ['02', 'Keyword and competitor research', 'Ahmed', 'Day 5', ''],
    ['03', 'Campaign structure and budget', 'Hamza', 'Day 7', 'Client'],
    ['04', 'Ad copy and extensions', 'Umaid', 'Day 10', 'Approval'],
    ['05', 'Landing page check', 'Taha', 'Day 12', ''],
    ['06', 'Launch campaigns', 'Hamza', 'Day 14', ''],
    ['07', 'Weekly optimisation', 'Hamza', 'Ongoing', ''],
    ['08', 'Monthly report', 'Hamza', 'Day 28', 'Client'],
    ['09', 'Review call', 'Admin', 'Day 30', 'Upsell']
  ]
};

export const RUNBOOK_TAB = 'Month one runbook';
export const PROCESS_TABS = Object.keys(PROCESSES).concat([RUNBOOK_TAB]);

/* ----------------------------------------------------------------- reports */

export const KPI_PERIODS = {
  '30 days': {
    committed: 46, kept: 34, avgTurnaround: '2.9d', clientWait: '6.2d', revenue: '$4,200', target: '$20,000', slipped: 12,
    people: [
      { name: 'Hamza', role: 'Project manager', assigned: 14, onTime: 12, turnaround: '1.8d', bar: 86 },
      { name: 'Ahmed', role: 'SEO', assigned: 16, onTime: 14, turnaround: '2.4d', bar: 88 },
      { name: 'Taha', role: 'Developer', assigned: 8, onTime: 5, turnaround: '4.6d', bar: 63 },
      { name: 'Umaid', role: 'Designer', assigned: 9, onTime: 6, turnaround: '3.7d', bar: 67 },
      { name: 'Mohib', role: 'Social', assigned: 11, onTime: 10, turnaround: '1.4d', bar: 91 },
      { name: 'Abdul Ahad', role: 'Admin', assigned: 7, onTime: 4, turnaround: '5.1d', bar: 57 }
    ]
  },
  '90 days': {
    committed: 138, kept: 108, avgTurnaround: '3.2d', clientWait: '5.8d', revenue: '$12,600', target: '$60,000', slipped: 30,
    people: [
      { name: 'Hamza', role: 'Project manager', assigned: 41, onTime: 36, turnaround: '2.0d', bar: 88 },
      { name: 'Ahmed', role: 'SEO', assigned: 48, onTime: 43, turnaround: '2.6d', bar: 90 },
      { name: 'Taha', role: 'Developer', assigned: 26, onTime: 17, turnaround: '4.9d', bar: 65 },
      { name: 'Umaid', role: 'Designer', assigned: 28, onTime: 20, turnaround: '3.9d', bar: 71 },
      { name: 'Mohib', role: 'Social', assigned: 33, onTime: 30, turnaround: '1.6d', bar: 91 },
      { name: 'Abdul Ahad', role: 'Admin', assigned: 19, onTime: 12, turnaround: '5.4d', bar: 63 }
    ]
  },
  '6 months': {
    committed: 271, kept: 214, avgTurnaround: '3.4d', clientWait: '5.5d', revenue: '$24,900', target: '$120,000', slipped: 57,
    people: [
      { name: 'Hamza', role: 'Project manager', assigned: 78, onTime: 68, turnaround: '2.1d', bar: 87 },
      { name: 'Ahmed', role: 'SEO', assigned: 92, onTime: 83, turnaround: '2.7d', bar: 90 },
      { name: 'Taha', role: 'Developer', assigned: 51, onTime: 34, turnaround: '5.1d', bar: 67 },
      { name: 'Umaid', role: 'Designer', assigned: 55, onTime: 41, turnaround: '4.0d', bar: 75 },
      { name: 'Mohib', role: 'Social', assigned: 61, onTime: 55, turnaround: '1.7d', bar: 90 },
      { name: 'Abdul Ahad', role: 'Admin', assigned: 38, onTime: 24, turnaround: '5.6d', bar: 63 }
    ]
  }
};

export const TIME_SPLIT = [
  ['Work in production', '41%'],
  ['Waiting on my approval', '17%'],
  ['Waiting on the client', '28%'],
  ['Rework after feedback', '9%'],
  ['Admin and reporting', '5%']
];

export const SERVICE_HEALTH = [
  { label: 'SEO — 3 clients', pct: 92 },
  { label: 'Social — 2 clients', pct: 89 },
  { label: 'Website — 4 clients', pct: 61 },
  { label: 'Logo — 2 clients', pct: 70 },
  { label: 'PPC — 2 clients', pct: 84 }
];

export const HEALTH_RULES = [
  ['Late deliverable', '-15'],
  ['Client silent past SLA', '-20'],
  ['No call in 21 days', '-10'],
  ['Report approved', '+10'],
  ['Month completed on time', '+15']
];

/* ---------------------------------------------------------------- calendar */

export const CALENDAR_DAYS = [
  { label: '3' },
  { label: '4', events: [{ text: 'Kite QA — missed', tone: 'red' }] },
  { label: '5' },
  { label: '6 · TODAY', today: true, events: [{ text: 'Volt landing page', tone: 'dark' }, { text: 'Call Dave — Copperline', tone: 'red' }] },
  { label: '7', events: [{ text: 'Northgate logo r3' }, { text: 'Brightpath GBP' }] },
  { label: '8', events: [{ text: 'Meridian backlinks' }] },
  { label: '9', weekend: true },
  { label: '10', weekend: true },
  { label: '11', events: [{ text: 'Aster 12 posts' }] },
  { label: '12' }, { label: '13' }, { label: '14' }, { label: '15' },
  { label: '16', weekend: true }, { label: '17', weekend: true },
  { label: '18', events: [{ text: 'Copperline renews', tone: 'amber' }] },
  { label: '19' }, { label: '20' },
  { label: '21', events: [{ text: 'Meridian review call' }] },
  { label: '22' }, { label: '23', weekend: true }
];

export const CALL_SLOTS = [
  { when: 'Today · 16:00', len: '20 min', note: 'Nothing else booked after 15:00', tag: 'Soonest' },
  { when: 'Tomorrow · 09:30', len: '30 min', note: 'Mornings get answered more often', tag: 'Best odds' },
  { when: 'Tomorrow · 14:00', len: '30 min', note: 'Clashes with the Aster review', tag: 'Clash' },
  { when: 'Friday · 11:00', len: '45 min', note: 'Room for a full walkthrough', tag: '' }
];

export const CALL_PURPOSES = [
  { label: 'Get the proof moving', agenda: 'What is holding the current deliverable up, what they need changed, and a date you can both hold.' },
  { label: 'Monthly review', agenda: "Last month's numbers, what shipped, what is next. Ends with the renewal question if the numbers are good." },
  { label: 'Renewal and upsell', agenda: 'Results so far, the case for six months upfront, and the discount if they commit now.' },
  { label: 'Kick-off', agenda: 'Introduce the team, walk through month one, and set the expectation that keywords come back within 24 hours of the questionnaire.' },
  { label: 'Recover a quiet client', agenda: 'No agenda beyond a human check-in. Ask what has changed on their side before pitching anything.' }
];

/* ---------------------------------------------------------------- settings */

export const PROVIDERS = [
  { id: 'or1', name: 'OpenRouter — key 1', model: 'openai/gpt-oss-20b:free', jobs: 'Task extraction from email and call transcripts' },
  { id: 'or2', name: 'OpenRouter — key 2', model: 'google/gemini-2.0-flash-exp:free', jobs: 'Long threads, bulk summarising, report drafts' },
  { id: 'or3', name: 'OpenRouter — key 3', model: 'deepseek/deepseek-r1:free', jobs: 'Reasoning — risk scoring, upsell timing' },
  { id: 'own', name: 'Direct provider (optional)', model: 'Any OpenAI-compatible endpoint', jobs: 'Use your own paid key instead of OpenRouter' }
];

export const ROUTER_ROWS = [
  ['Report and email drafting', 'Claude API'],
  ['Task extraction from voice', 'OpenAI API'],
  ['Speech transcription', 'OpenAI Whisper'],
  ['Competitor and market lookups', 'Perplexity API'],
  ['Lead research', 'You.com API'],
  ['Bulk summarising', 'Gemini API']
];

export const ROUTER_RULES = [
  { label: 'Route each job automatically to the best connected model', on: true },
  { label: 'For client-facing writing, ask two models and keep the better draft', on: true },
  { label: 'Fall back to the cheapest model when a job is routine', on: false },
  { label: 'Keep client records local — send only the text a job needs', on: true }
];

export const CHANNELS = [
  { account: 'abdul@skyhighdesigns.com', owner: 'Abdul Ahad', service: 'Outlook · Microsoft 365', state: 'Synced', tone: 'green', reads: 'Sent and received mail, both ways. Threads match to clients by address and domain.', action: 'Reconnect' },
  { account: '+44 7700 900100', owner: 'Abdul Ahad', service: 'OpenPhone', state: 'Synced', tone: 'green', reads: 'Calls, texts, voicemails, recordings and the AI call summary and transcript.', action: 'Manage number' },
  { account: 'hamza@skyhighdesigns.com', owner: 'Hamza', service: 'Outlook · Microsoft 365', state: 'Synced', tone: 'green', reads: 'Sent and received mail. Anything client-facing is shared with the office view.', action: 'Reconnect' },
  { account: '+44 7700 900101', owner: 'Hamza', service: 'OpenPhone', state: 'Connect', tone: 'amber', reads: 'Once connected, his calls and texts stop the silence counters too.', action: 'Connect OpenPhone' },
  { account: 'hello@skyhighdesigns.com', owner: 'Shared', service: 'Outlook · Microsoft 365', state: 'Synced', tone: 'green', reads: 'Incoming leads only. New enquiries open a lead card in the inbox.', action: 'Reconnect' }
];

export const EMAIL_ROWS = [
  { from: 'd.mullen@copperline-roofing.com', tag: 'New address', subject: 'Re: homepage — sorry, been flat out', guess: 'Copperline Roofing', pct: '96%', action: 'Link', primary: true },
  { from: 'accounts@meridiandental.com', tag: 'Same domain', subject: 'Invoice query — July', guess: 'Meridian Dental', pct: '99%', action: 'Link', primary: true },
  { from: 'priya@halcyondental.co.uk', tag: 'Unknown', subject: 'Enquiry — website and SEO', guess: 'New lead', pct: '', action: 'Create lead', primary: false },
  { from: 'noreply@stripe.com', tag: 'Automated', subject: 'Payment received — $650', guess: 'Ignore', pct: '', action: 'Mute sender', primary: false }
];

export const INTEGRATIONS = [
  { name: 'Outlook — Microsoft 365', what: 'Two-way mail sync, matched to clients. Silence counters read from this.', status: 'Ready', tone: 'green' },
  { name: 'OpenPhone', what: 'Calls and SMS logged to the client timeline. A call resets the contact clock.', status: 'Ready', tone: 'green' },
  { name: 'Google Search Console', what: 'Impressions, clicks and average position per client, pulled into the report.', status: 'Connected', tone: 'green' },
  { name: 'Google Analytics 4', what: 'Sessions, conversions and channel split for the results section.', status: 'Connected', tone: 'green' },
  { name: 'Google Business Profile', what: 'Calls, direction requests and post performance for local clients.', status: 'Connected', tone: 'green' },
  { name: 'Semrush', what: 'Tracked keyword positions. Needs a project set up per client first.', status: 'Needs setup', tone: 'amber' }
];

export const TOGGLE_LABELS = [
  'Chase a client automatically after 5 days of silence',
  'Alert me when a task passes its deadline',
  'Remind me to book a call after 21 quiet days',
  'Send chase emails without asking me first'
];

export const SETTINGS_TABS = ['Team and permissions', 'Automations', 'AI router', 'Email sync', 'Integrations'];

export const INTAKE_SECTIONS = [
  { title: 'About the business', fields: ['What do you do, in your own words?', 'Which services make you the most money?', 'Which areas do you cover?', 'Who are your three main competitors?'] },
  { title: 'What you want from this', fields: ['What does success look like in three months?', 'What has been tried before, and what happened?', 'Is there anything we must not do?'] },
  { title: 'Access we need', fields: ['Website login or hosting details', 'Google Analytics and Search Console access', 'Google Business Profile access', 'Social accounts, if in scope'] },
  { title: 'Practicalities', fields: ['Who approves work on your side?', 'Best number and email for updates', 'How quickly can you usually reply?'] }
];

/* ---------------------------------------------------------- assistant copy */

export const SUGGESTIONS = {
  dashboard: [
    { title: 'Call Copperline instead of emailing', body: '12 days silent after two follow-ups. Email is not working.' },
    { title: 'Meridian report is drafted', body: '31 activity items summarised and ready for your review.' }
  ],
  clients: [{ title: 'Three clients are overdue a call', body: 'Copperline, Meridian and Northgate. Want a call list for today?' }],
  client: [{ title: 'Draft a chase for this client', body: 'I can write it in the tone you used on the last call.' }],
  sales: [
    { title: 'Two renewals land this month', body: 'Copperline 18 Aug and Meridian 31 Aug. Meridian is the easy one — ask for six months upfront.' },
    { title: '$8,200 short of target', body: 'Closing Delta Plumbing and the Meridian upfront would cover most of it.' }
  ],
  retainers: [{ title: 'Kite & Co. hosting ends 12 Sep', body: 'Cheapest renewal you have. Roll it to annual and it stops needing attention.' }],
  reports: [{ title: 'Your approvals are the bottleneck', body: "17% of all project time is spent waiting on you — more than any single person's production time." }],
  tasks: [{ title: 'Two late items are both yours', body: 'Taha finished the Kite QA two days ago and it is still waiting on your review.' }],
  calendar: [{ title: 'Friday is stacked, Monday is empty', body: 'Move the Aster posts forward and nothing slips.' }],
  processes: [{ title: 'Step 4 runs late on 2 of 3 projects', body: 'Backlinks take longer than 24 days in practice. Move it to day 20?' }],
  settings: [{ title: 'Turn on auto-chase', body: 'It would have caught Copperline on day five.' }],
  leads: [{ title: 'Delta is your best lead this month', body: 'Budget confirmed on the call, owner decides alone, and they want to start immediately.' }],
  capacity: [{ title: 'Ahmed is at 118%', body: 'Move the Copperline audit to next week or give the Halcyon keyword work to Hamza — Taha and Mohib both have room.' }],
  invoices: [{ title: 'Kite & Co. is 15 days overdue', body: '$1,200 on the final website payment. The QA sign-off is what they are waiting on.' }],
  intake: [{ title: 'Send this before you start', body: 'Uploading the completed form is what opens the 24-hour keyword clock on a new SEO project.' }],
  approvals: [
    { title: 'Three of these are holding other people up', body: 'Mohib has been waiting five days. Clearing this list first would lift on-time delivery more than anything else.' },
    { title: 'Want me to batch them?', body: 'I can put the three approvals in one screen and send all replies together.' }
  ],
  inbox: [
    { title: 'Dave called back after 12 days', body: 'Copperline is no longer silent. Health goes 38 → 58 once you log the call outcome.' },
    { title: 'Priya wants whitening terms added', body: 'That is a keyword-map change, not a new scope. I can redraft and send for approval.' }
  ],
  proposal: [{ title: 'Priced from your packages page', body: 'PPC management at $500 matches the budget Sam confirmed. The tracking setup is the part that protects the retainer.' }],
  activity: [{ title: 'Deadlines moved 4 times this week', body: 'All four were Abdul Ahad. Worth a look at how you estimate.' }],
  builder: [{ title: 'I pulled 31 items from the log', body: 'Twenty backlinks, six on-page fixes, four GBP posts, one blog post.' }],
  onboarding: [{ title: 'Processes are the last big step', body: 'Start from a template and edit — it takes about ten minutes each.' }],
  project: [
    { title: 'Keyword approval is 2 days old', body: 'Nothing downstream can start. Want me to draft a nudge to Priya?' },
    { title: 'Day 14 is the delivery deadline', body: 'Neither track can start until the audit is approved. Every quiet day eats into the build window.' }
  ]
};

/* ------------------------------------------------------------ form options */

export const OWNER_OPTIONS = ['Ahmed', 'Hamza', 'Taha', 'Umaid', 'Mohib', 'Abdul Ahad'];
export const DUE_OPTIONS = ['Today', 'Tomorrow', 'This week', 'Fri 8 Aug', 'Mon 11 Aug', 'Next month'];
export const PRI_OPTIONS = ['Now', 'Normal', 'Late'];
export const SERVICE_OPTIONS = ['SEO', 'Website', 'Logo', 'Social', 'PPC', 'Hosting', 'Content'];
export const PKG_OPTIONS = ['$250 / month', '$400 / month', '$650 / month', 'One-off'];
export const TERM_OPTIONS = ['Rolling monthly', '3 months upfront', '6 months prepaid', '12 months'];
export const ENTITY_OWNER_OPTIONS = ['Hamza', 'Abdul Ahad', 'Ahmed'];
