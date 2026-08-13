/* Seed data for the Team app.
   One entry per role. A person only ever sees their own queue, their own
   clients, and the work assigned to them — pricing, contracts and sales stay
   with the office. */

export const PEOPLE = [
  {
    id: 'seo', name: 'Ahmed', role: 'SEO', initials: 'AH', color: 'var(--blue-500)',
    dayline: 'Four things are yours today. Two of them are gated on a client reply, so start with the audit.',
    queue: [
      { what: 'Build 6 backlinks — batch 3', client: 'Meridian Dental', month: 'Month 3', note: 'Committed in standup', due: 'Today', tone: 'now' },
      { what: 'Send keyword list', client: "Tazla's Aesthetics", month: 'Month 1', note: '24 h from questionnaire', due: 'In 6 h', tone: 'now' },
      { what: 'On-page fixes — 8 pages', client: 'iFix Deep Computer', month: 'Month 2', note: 'From the audit', due: 'Tomorrow', tone: 'plain' },
      { what: 'Website audit write-up', client: 'Sea Sea Marine', month: 'Month 1', note: '48 h from keyword approval', due: '2d late', tone: 'late' }
    ],
    week: [
      { what: 'Backlink cycle 1 — 20 links', client: 'Vian Diamonds', due: 'Fri 15 Aug', state: 'In progress' },
      { what: 'Keyword map approval chase', client: 'Legacy Wear', due: 'Wed 13 Aug', state: 'Waiting on client' },
      { what: 'GBP posts — 4', client: 'iFix Deep Computer', due: 'Thu 14 Aug', state: 'Not started' },
      { what: 'Technical audit', client: 'Sea Sea Marine', due: 'Mon 11 Aug', state: 'Late' },
      { what: 'Month 3 report data pull', client: 'Meridian Dental', due: 'Fri 15 Aug', state: 'Not started' }
    ],
    clients: [
      { name: 'Meridian Dental', month: 'Month 3', next: 'Report data due Friday', done: 14, total: 20 },
      { name: 'Vian Diamonds', month: 'Month 2', next: 'Backlink cycle 1 · 18 of 40', done: 18, total: 40 },
      { name: 'iFix Deep Computer', month: 'Month 2', next: 'On-page fixes on 8 pages', done: 11, total: 20 },
      { name: "Tazla's Aesthetics", month: 'Month 1', next: 'Keywords out in 6 hours', done: 2, total: 16 },
      { name: 'Sea Sea Marine', month: 'Month 1', next: 'Audit is 2 days late', done: 4, total: 18 }
    ],
    logs: [
      { what: '4 backlinks built — DA 32-48', client: 'Meridian Dental', when: '09:41' },
      { what: 'Title and meta rewrites — 6 pages', client: 'iFix Deep Computer', when: 'Yesterday' },
      { what: 'Keyword research — 120 terms shortlisted to 20', client: 'Legacy Wear', when: '8 Aug' }
    ],
    presets: ['Backlinks built', 'On-page fixes', 'Blog posted', 'GBP post', 'Audit section done', 'Keyword research'],
    placeholder: 'e.g. 6 backlinks built, DA 30+',
    waiting: [
      { title: 'Keyword approval — Sea Sea Marine', body: 'Sent 4 days ago. The audit cannot be written until this comes back.' },
      { title: 'CMS access — Legacy Wear', body: 'Asked Hamza on Friday. Blogs cannot go live without it.' }
    ],
    stats: [
      { label: 'Delivered this month', value: '38' },
      { label: 'On time', value: '82%' },
      { label: 'Average turnaround', value: '1.6 days' },
      { label: 'Currently late', value: '1' }
    ]
  },
  {
    id: 'social', name: 'Mohib', role: 'Social media', initials: 'MO', color: 'var(--warning-500)',
    dayline: 'Two calendars need approving before you can schedule. Everything else is yours to post.',
    queue: [
      { what: 'Schedule 12 posts — 12 to 25 Aug', client: 'Aster & Vine', month: 'Month 1', note: 'Calendar approved', due: 'Today', tone: 'now' },
      { what: 'Draft September grid', client: 'Vian Diamonds', month: 'Month 2', note: '9 posts, 3 reels', due: 'Tomorrow', tone: 'plain' },
      { what: 'Send calendar for approval', client: 'Sea Sea Marine', month: 'Month 1', note: 'First month calendar', due: 'In 24 h', tone: 'now' },
      { what: 'Reply to comments — week 32', client: 'Volt Fitness', month: 'Month 8', note: 'Daily engagement pass', due: 'Today', tone: 'plain' }
    ],
    week: [
      { what: '12 posts scheduled', client: 'Aster & Vine', due: 'Mon 11 Aug', state: 'In progress' },
      { what: 'September grid draft', client: 'Vian Diamonds', due: 'Tue 12 Aug', state: 'Not started' },
      { what: 'Calendar approval', client: 'Sea Sea Marine', due: 'Wed 13 Aug', state: 'Waiting on client' },
      { what: '3 reels edited', client: 'Legacy Wear', due: 'Thu 14 Aug', state: 'Not started' },
      { what: 'Engagement report data', client: 'Volt Fitness', due: 'Fri 15 Aug', state: 'Not started' }
    ],
    clients: [
      { name: 'Aster & Vine', month: 'Month 1', next: '12 posts to schedule today', done: 9, total: 24 },
      { name: 'Vian Diamonds', month: 'Month 2', next: 'September grid due tomorrow', done: 14, total: 30 },
      { name: 'Sea Sea Marine', month: 'Month 1', next: 'Calendar out for approval', done: 9, total: 24 },
      { name: 'Legacy Wear', month: 'Month 1', next: '3 reels to edit', done: 5, total: 18 },
      { name: 'Volt Fitness', month: 'Month 8', next: 'Daily engagement pass', done: 22, total: 28 }
    ],
    logs: [
      { what: '9 posts scheduled — week 32 and 33', client: 'Vian Diamonds', when: '10:12' },
      { what: '2 reels edited and published', client: 'Volt Fitness', when: 'Yesterday' },
      { what: 'August calendar approved by client', client: 'Aster & Vine', when: '8 Aug' }
    ],
    presets: ['Posts scheduled', 'Reel edited', 'Calendar sent', 'Engagement pass', 'Story set posted'],
    placeholder: 'e.g. 9 posts scheduled for weeks 32-33',
    waiting: [
      { title: 'Calendar approval — Sea Sea Marine', body: 'With the client since Friday. Nothing can be scheduled until it is back.' },
      { title: 'Product photos — Legacy Wear', body: 'Reels are on hold. Umaid has the brief.' }
    ],
    stats: [
      { label: 'Delivered this month', value: '46' },
      { label: 'On time', value: '91%' },
      { label: 'Average turnaround', value: '0.9 days' },
      { label: 'Currently late', value: '0' }
    ]
  },
  {
    id: 'design', name: 'Umaid', role: 'Design', initials: 'UM', color: 'var(--navy-600)',
    dayline: 'Round 3 on Northgate is the one holding a client up. Start there.',
    queue: [
      { what: 'Logo round 3 — 2 directions', client: 'Northgate Law', month: 'Month 1', note: 'Client notes attached', due: 'Today', tone: 'now' },
      { what: 'Brand mark concepts', client: 'Sana Skincare', month: 'Month 1', note: 'Moodboard approved', due: 'Tomorrow', tone: 'plain' },
      { what: 'Social templates — 6', client: 'Legacy Wear', month: 'Month 1', note: 'For Mohib to fill', due: 'Wed 13 Aug', tone: 'plain' },
      { what: 'Homepage visual — desktop', client: 'Copperline Roofing', month: 'Month 2', note: 'Proof is with the client', due: 'Waiting', tone: 'plain' }
    ],
    week: [
      { what: 'Logo round 3', client: 'Northgate Law', due: 'Mon 11 Aug', state: 'In progress' },
      { what: 'Brand mark concepts', client: 'Sana Skincare', due: 'Tue 12 Aug', state: 'Not started' },
      { what: '6 social templates', client: 'Legacy Wear', due: 'Wed 13 Aug', state: 'Not started' },
      { what: 'Inner page visuals — 4', client: 'Copperline Roofing', due: 'Fri 15 Aug', state: 'Waiting on client' },
      { what: 'Brand sheet export', client: 'Northgate Law', due: 'Fri 15 Aug', state: 'Not started' }
    ],
    clients: [
      { name: 'Northgate Law', month: 'Month 1', next: 'Round 3 due today', done: 6, total: 12 },
      { name: 'Sana Skincare', month: 'Month 1', next: 'Concepts due tomorrow', done: 2, total: 10 },
      { name: 'Legacy Wear', month: 'Month 1', next: '6 templates for social', done: 1, total: 8 },
      { name: 'Copperline Roofing', month: 'Month 2', next: 'Proof approval pending', done: 6, total: 14 }
    ],
    logs: [
      { what: 'Logo round 2 sent — 3 directions', client: 'Northgate Law', when: 'Yesterday' },
      { what: 'Moodboard approved', client: 'Sana Skincare', when: '8 Aug' },
      { what: 'Homepage proof exported', client: 'Copperline Roofing', when: '6 Aug' }
    ],
    presets: ['Round sent', 'Concepts delivered', 'Templates built', 'Assets exported', 'Revisions applied'],
    placeholder: 'e.g. Round 3 sent, 2 directions',
    waiting: [
      { title: 'Proof sign-off — Copperline', body: '12 days with the client. Inner pages cannot start.' },
      { title: 'Brand notes — Legacy Wear', body: 'Need the tone reference before templates.' }
    ],
    stats: [
      { label: 'Delivered this month', value: '17' },
      { label: 'On time', value: '88%' },
      { label: 'Average turnaround', value: '2.1 days' },
      { label: 'Currently late', value: '0' }
    ]
  },
  {
    id: 'dev', name: 'Taha', role: 'Development', initials: 'TA', color: 'var(--danger-500)',
    dayline: 'The Kite QA pass is two days late and it is holding a handover. Clear it first.',
    queue: [
      { what: 'QA pass before handover', client: 'Kite & Co.', month: 'Month 3', note: 'Blocking the handover', due: '2d late', tone: 'late' },
      { what: 'Landing page build — sections 4-7', client: 'Volt Fitness', month: 'One-off', note: 'Copy is in the brief', due: 'Today', tone: 'now' },
      { what: 'Audit fixes — 12 technical items', client: 'Halcyon Dental', month: 'Month 1', note: 'From Ahmed’s audit', due: 'Thu 14 Aug', tone: 'plain' },
      { what: 'Speed pass — images and caching', client: 'iFix Deep Computer', month: 'Month 2', note: 'Core Web Vitals failing', due: 'Fri 15 Aug', tone: 'plain' }
    ],
    week: [
      { what: 'QA pass and fix list', client: 'Kite & Co.', due: 'Sat 9 Aug', state: 'Late' },
      { what: 'Landing page sections 4-7', client: 'Volt Fitness', due: 'Mon 11 Aug', state: 'In progress' },
      { what: '12 audit fixes', client: 'Halcyon Dental', due: 'Thu 14 Aug', state: 'Not started' },
      { what: 'Speed and caching pass', client: 'iFix Deep Computer', due: 'Fri 15 Aug', state: 'Not started' },
      { what: 'Inner pages build', client: 'Copperline Roofing', due: 'Fri 15 Aug', state: 'Waiting on client' }
    ],
    clients: [
      { name: 'Kite & Co.', month: 'Month 3', next: 'QA pass is 2 days late', done: 11, total: 12 },
      { name: 'Volt Fitness', month: 'One-off', next: 'Sections 4-7 today', done: 5, total: 9 },
      { name: 'Halcyon Dental', month: 'Month 1', next: '12 audit fixes', done: 0, total: 12 },
      { name: 'iFix Deep Computer', month: 'Month 2', next: 'Speed pass Friday', done: 7, total: 14 },
      { name: 'Copperline Roofing', month: 'Month 2', next: 'On hold — proof approval', done: 6, total: 14 }
    ],
    logs: [
      { what: 'QA pass finished — 9 issues found', client: 'Kite & Co.', when: '2 days ago' },
      { what: 'Tracking installed and tested', client: 'Brightpath Movers', when: '7 Aug' },
      { what: 'Sections 1-3 built', client: 'Volt Fitness', when: '6 Aug' }
    ],
    presets: ['Pages built', 'Fixes deployed', 'QA pass done', 'Tracking installed', 'Speed pass done'],
    placeholder: 'e.g. 12 audit fixes deployed',
    waiting: [
      { title: 'Your review — Kite QA', body: 'The fix list has been with Abdul Ahad for 2 days.' },
      { title: 'Proof approval — Copperline', body: 'Build cannot start until the client signs off.' }
    ],
    stats: [
      { label: 'Delivered this month', value: '23' },
      { label: 'On time', value: '74%' },
      { label: 'Average turnaround', value: '2.4 days' },
      { label: 'Currently late', value: '1' }
    ]
  }
];

/* Signed-in accounts. `person: null` means the account authenticated but has no
   role, so there is nothing for it to see. */
export const ACCOUNTS = [
  { email: 'ahmed@skyhighdesigns.com', person: 0 },
  { email: 'mohib@skyhighdesigns.com', person: 1 },
  { email: 'umaid@skyhighdesigns.com', person: 2 },
  { email: 'taha@skyhighdesigns.com', person: 3 },
  { email: 'joe@skyhighdesigns.com', person: null, name: 'Joe', role: 'No role' }
];

/* Files already with the office, per role. */
export const FILE_SEED = {
  seo: [
    { name: 'backlinks-jul-2026.xlsx', meta: 'Backlink sheet · 31 Jul', icon: 'table-2' },
    { name: 'activity-sheet-jul.pdf', meta: 'Activity report · 31 Jul', icon: 'file-check-2' }
  ],
  social: [
    { name: 'calendar-aug.xlsx', meta: 'Content · 5 Aug', icon: 'table-2' },
    { name: 'engagement-jul.pdf', meta: 'Activity report · 31 Jul', icon: 'file-check-2' }
  ],
  design: [{ name: 'logo-round-2.pdf', meta: 'Content · 8 Aug', icon: 'file-text' }],
  dev: [{ name: 'qa-fix-list.xlsx', meta: 'Activity report · 9 Aug', icon: 'table-2' }]
};

/* Month two onward: the same set of deliverables repeats every month. */
export const RECUR_SETS = {
  seo: [
    { label: 'Backlinks — 20', when: 'By 20th' },
    { label: 'Blogs — 4 posted', when: 'Weekly' },
    { label: 'On-page fixes', when: 'By 15th' },
    { label: 'Google Business posts — 4', when: 'Weekly' },
    { label: 'Rank and traffic check', when: 'By 25th' },
    { label: 'Activity sheet updated', when: 'Rolling' },
    { label: 'Month report', when: 'Month end' }
  ],
  social: [
    { label: 'Calendar approved', when: 'By 3rd' },
    { label: '12 posts scheduled', when: 'By 8th' },
    { label: 'Reels — 3', when: 'By 15th' },
    { label: 'Engagement pass', when: 'Weekly' },
    { label: 'Month report', when: 'Month end' }
  ],
  design: [
    { label: 'Assets requested', when: 'Rolling' },
    { label: 'Revisions applied', when: 'Rolling' },
    { label: 'Brand sheet current', when: 'Month end' }
  ],
  dev: [
    { label: 'Maintenance and updates', when: 'Weekly' },
    { label: 'Backups verified', when: 'Weekly' },
    { label: 'Speed and uptime check', when: 'By 20th' },
    { label: 'Change requests done', when: 'Rolling' },
    { label: 'Month report', when: 'Month end' }
  ]
};

/* Month one only: the setup sequence, which runs once per client. */
export const STEP_SETS = {
  seo: [
    { label: 'Questionnaire in', when: '13 Aug' }, { label: 'Keywords sent', when: '14 Aug' },
    { label: 'Keywords approved', when: '16 Aug' }, { label: 'Audit sent', when: '18 Aug' },
    { label: 'Audit approved', when: '20 Aug' }, { label: 'Content live', when: '27 Aug' },
    { label: 'Backlink cycle 1', when: '3 Sep' }, { label: 'Month report', when: '10 Sep' }
  ],
  social: [
    { label: 'Account access', when: '13 Aug' }, { label: 'Pillars agreed', when: '15 Aug' },
    { label: 'Calendar sent', when: '18 Aug' }, { label: 'Calendar approved', when: '20 Aug' },
    { label: 'First 12 posts live', when: '25 Aug' }, { label: 'Engagement pass', when: 'Weekly' },
    { label: 'Month report', when: '5 Sep' }
  ],
  design: [
    { label: 'Brief in', when: '13 Aug' }, { label: 'Moodboard agreed', when: '15 Aug' },
    { label: 'Round 1 sent', when: '19 Aug' }, { label: 'Round 2 sent', when: '22 Aug' },
    { label: 'Final files out', when: '27 Aug' }
  ],
  dev: [
    { label: 'Access and staging', when: '13 Aug' }, { label: 'Sitemap agreed', when: '15 Aug' },
    { label: 'Build sections', when: '21 Aug' }, { label: 'QA pass', when: '28 Aug' },
    { label: 'Fix list cleared', when: '2 Sep' }, { label: 'Handover', when: '5 Sep' }
  ]
};

export const FILE_KINDS = ['Backlink sheet', 'Content', 'Activity report', 'Monthly report', 'Other'];

export const TABS = [
  { value: 'dash', label: 'My day' },
  { value: 'projects', label: 'Projects' },
  { value: 'clients', label: 'Clients' },
  { value: 'deliverables', label: 'Deliverables' }
];
