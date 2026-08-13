/* The paper-like screens: intake form, report builder, calendar, activity trail
   and the onboarding empty states. */

import { html } from '../../ui.js';
import { GREEN, AMBER, RED } from '../theme.js';
import { INTAKE_SECTIONS, CALENDAR_DAYS, AUDIT_ENTRIES } from '../data.js';
import { Pill, FootNote, CardTitle, SectionLabel, Dot, Bar } from '../kit.js';

/* ----------------------------------------------------------------- intake */

export function Intake({ t, state, actions }) {
  return html`
    <div style=${{ padding: 22, display: 'flex', justifyContent: 'center', background: t.deskBg }}>
      <div style=${{
        width: '100%', maxWidth: 640, background: t.panel, border: '1px solid ' + t.border,
        padding: '32px 36px', height: 'fit-content'
      }}>
        <div style=${{
          display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
          borderBottom: '2px solid ' + t.border, paddingBottom: 10, gap: 10
        }}>
          <div style=${{ font: '700 12px/1 var(--font-brand)' }}>SKY&nbsp;HIGH&nbsp;DESIGNS</div>
          <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n5 }}>Client intake</div>
        </div>

        <div style=${{ font: '700 19px/1.3 var(--font-brand)', marginTop: 18 }}>Before we start</div>
        <div style=${{ font: '400 12px/1.65 var(--font-brand)', color: t.n7, marginTop: 8 }}>
          Ten minutes here saves a fortnight later. Send it back and we start the same day —
          the keyword work is due within 24 hours of receiving it.
        </div>

        ${INTAKE_SECTIONS.map(sec => html`
          <div key=${sec.title} style=${{ marginTop: 24 }}>
            <${SectionLabel} t=${t}>${sec.title}</${SectionLabel}>
            ${sec.fields.map(label => html`
              <div key=${label} style=${{ marginTop: 10 }}>
                <div style=${{ font: '500 11.5px/1.4 var(--font-brand)' }}>${label}</div>
                <div style=${{
                  height: 34, border: '1px solid ' + t.border, borderRadius: 'var(--r-pill)',
                  marginTop: 5, background: t.panelAlt
                }}></div>
              </div>`)}
          </div>`)}

        <div style=${{
          display: 'flex', gap: 8, marginTop: 26, paddingTop: 16,
          borderTop: '1px solid ' + t.border, flexWrap: 'wrap', alignItems: 'center'
        }}>
          <${Pill} t=${t} solid onClick=${actions.sendIntake} style=${{ padding: '9px 14px' }}>Send to client</${Pill}>
          <${Pill} t=${t} onClick=${actions.copyIntakeLink} style=${{ padding: '9px 14px' }}>Copy form link</${Pill}>
          <${Pill} t=${t} onClick=${() => actions.go('processes')} style=${{ padding: '9px 14px' }}>Edit questions</${Pill}>
          ${state.intakeNote && html`
            <span role="status" style=${{ font: '600 11px/1.4 var(--font-brand)', color: 'var(--success-500)' }}>
              ${state.intakeNote}
            </span>`}
        </div>
      </div>
    </div>`;
}

/* ---------------------------------------------------------- report builder */

const SEED_PULLED = [['Backlinks created', '20'], ['On-page fixes', '6'], ['GBP posts', '4'], ['Blog posts published', '1']];
const SECTIONS = [['Summary', true], ['Work completed', true], ['Results', true], ['Competitor snapshot', false], ['Next month', true]];

export function Builder({ t, state, actions }) {
  /* Anything the team logged in their own app is real work this month, so it
     goes into the report alongside the figures pulled from the integrations. */
  const logged = state.shared ? state.shared.workLog : [];
  const PULLED = SEED_PULLED.concat(logged.map(l => [l.what, l.person]));

  return html`
    <div class="of-two-col" style=${{ display: 'grid', gridTemplateColumns: '300px 1fr', flex: 1, minHeight: 0 }}>
      <div style=${{ borderRight: '1px solid ' + t.border, overflow: 'auto', minWidth: 0 }}>
        <div style=${{ padding: '12px 16px', borderBottom: '1px dashed ' + t.borderDash }}>
          <${SectionLabel} t=${t}>Pulled from activity log</${SectionLabel}>
          ${PULLED.map(([k, v]) => html`
            <div key=${k} style=${{ display: 'flex', justifyContent: 'space-between', font: '400 11.5px/1.9 var(--font-brand)', marginTop: 2 }}>
              <span>${k}</span><span style=${{ fontFamily: 'var(--font-sans)', fontWeight: 700 }}>${v}</span>
            </div>`)}
        </div>

        <div style=${{ padding: '12px 16px', borderBottom: '1px dashed ' + t.borderDash }}>
          <${SectionLabel} t=${t}>Attachments</${SectionLabel}>
          ${[['Activity sheet — July.xlsx', '18 KB'], ['GSC export.csv', '42 KB']].map(([n, s]) => html`
            <div key=${n} style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, gap: 8 }}>
              <span style=${{ font: '400 11.5px/1.3 var(--font-brand)' }}>${n}</span>
              <span style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n4 }}>${s}</span>
            </div>`)}
          <div style=${{
            marginTop: 10, border: '1px dashed ' + t.n25, borderRadius: 'var(--r-xl)',
            padding: 12, textAlign: 'center', font: '400 11px/1.35 var(--font-brand)', color: t.n5
          }}>Drop files to attach</div>
        </div>

        <div style=${{ padding: '12px 16px', borderBottom: '1px dashed ' + t.borderDash }}>
          <${SectionLabel} t=${t}>Sections</${SectionLabel}>
          ${SECTIONS.map(([label, on]) => html`
            <div key=${label} style=${{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 7 }}>
              <div style=${{
                width: 13, height: 13, borderRadius: 'var(--r-pill)', flex: 'none',
                background: on ? t.solid : 'transparent',
                border: on ? 'none' : '1.5px solid ' + t.n3
              }}></div>
              <span style=${{ font: '400 11.5px/1.3 var(--font-brand)', color: on ? 'inherit' : t.n55 }}>${label}</span>
            </div>`)}
        </div>

        <div style=${{ padding: '12px 16px' }}>
          <${SectionLabel} t=${t}>Send</${SectionLabel}>
          ${['To: dr.shah@meridiandental.com', 'Chase after 5 days · then 10 days', 'Book review call on approval'].map(l => html`
            <div key=${l} style=${{ font: '400 11.5px/1.6 var(--font-brand)', color: t.n6, marginTop: 2 }}>${l}</div>`)}
          <div style=${{ display: 'flex', gap: 6, marginTop: 11, flexWrap: 'wrap' }}>
            <${Pill} t=${t} solid onClick=${actions.sendReport} style=${{ padding: '8px 12px' }}>Send report</${Pill}>
            <${Pill} t=${t} onClick=${actions.saveReportDraft} style=${{ padding: '8px 12px' }}>Save draft</${Pill}>
          </div>
          ${state.reportSent && html`
            <div role="status" style=${{
              font: '600 11px/1.5 var(--font-brand)', color: 'var(--success-500)', marginTop: 9
            }}>${state.reportSent}</div>`}
        </div>
      </div>

      <div style=${{ background: t.deskBg, padding: 24, overflow: 'auto', display: 'flex', justifyContent: 'center', minWidth: 0 }}>
        <div style=${{
          width: '100%', maxWidth: 520, background: t.panel, border: '1px solid ' + t.border,
          padding: '34px 38px', height: 'fit-content'
        }}>
          <div style=${{
            display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
            borderBottom: '2px solid ' + t.border, paddingBottom: 10, gap: 10
          }}>
            <div style=${{ font: '700 13px/1 var(--font-brand)' }}>SKY&nbsp;HIGH&nbsp;DESIGNS</div>
            <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n5 }}>July 2026</div>
          </div>

          <div style=${{ font: '700 19px/1.25 var(--font-brand)', marginTop: 20 }}>
            SEO progress report<br />Meridian Dental
          </div>
          <div style=${{ font: '400 12px/1.65 var(--font-brand)', color: t.n7, marginTop: 14 }}>
            In July we finished month two of the plan. Twenty new backlinks are live, six on-page
            issues are fixed, and organic sessions are up 38% against your May baseline. Two service
            pages now rank on page one for local terms.
          </div>

          <${SectionLabel} t=${t} style=${{ marginTop: 22 }}>Work completed</${SectionLabel}>
          <div style=${{
            display: 'grid', gridTemplateColumns: '1fr auto', gap: '0 12px', marginTop: 9,
            font: '400 12px/1.9 var(--font-brand)', borderTop: '1px solid ' + t.border
          }}>
            ${PULLED.flatMap(([k, v], i) => {
              const edge = { borderBottom: i < PULLED.length - 1 ? '1px dashed ' + t.borderDash : 'none' };
              return [
                html`<div key=${k + 'k'} style=${edge}>${k}</div>`,
                html`<div key=${k + 'v'} style=${{ ...edge, fontFamily: 'var(--font-sans)', fontWeight: 700, textAlign: 'right' }}>${v}</div>`
              ];
            })}
          </div>

          <${SectionLabel} t=${t} style=${{ marginTop: 22 }}>Results</${SectionLabel}>
          <div style=${{ display: 'flex', gap: 26, marginTop: 10, flexWrap: 'wrap' }}>
            ${[['+38%', 'Organic sessions', GREEN], ['14', 'Keywords on page 1', null], ['27', 'Calls from search', null]]
              .map(([v, l, c]) => html`
                <div key=${l}>
                  <div style=${{ font: '300 30px/1.05 var(--font-display)', letterSpacing: '-.03em', color: c || 'inherit' }}>${v}</div>
                  <div style=${{ font: '400 10.5px/1.3 var(--font-brand)', color: t.n55, marginTop: 4 }}>${l}</div>
                </div>`)}
          </div>

          <${SectionLabel} t=${t} style=${{ marginTop: 22 }}>Next month</${SectionLabel}>
          <div style=${{ font: '400 12px/1.65 var(--font-brand)', color: t.n7, marginTop: 8 }}>
            Twenty further backlinks, four blog posts targeting implant terms, and a
            review-generation flow for post-appointment emails.
          </div>

          <div style=${{
            marginTop: 24, paddingTop: 12, borderTop: '1px solid ' + t.border,
            font: '400 10px/1.5 var(--font-sans)', color: t.n4
          }}>PREPARED BY HAMZA · APPROVED BY ABDUL AHAD · SKYHIGHDESIGNS.COM</div>
        </div>
      </div>
    </div>`;
}

/* --------------------------------------------------------------- calendar */

const EVENT_TONE = (t, tone) => {
  if (tone === 'red') return { bg: t.tintRed, fg: RED };
  if (tone === 'amber') return { bg: t.tintAmber, fg: '#8A5A12' };
  if (tone === 'dark') return { bg: t.solid, fg: t.onSolid };
  return { bg: t.tint, fg: 'var(--blue-600)' };
};

export function Calendar({ t, state, openCallBlank }) {
  /* Calls booked from the scheduler land on the calendar too. */
  const extra = {};
  (state.bookedCalls || []).forEach(c => {
    const day = /today/i.test(c.slot) ? '6 · TODAY'
      : /tomorrow/i.test(c.slot) ? '7'
      : /friday/i.test(c.slot) ? '8' : '11';
    (extra[day] = extra[day] || []).push({ text: c.client + ' — ' + c.purpose, tone: 'dark' });
  });

  return html`
    <div>
      <div style=${{
        padding: '12px 20px', background: t.panel, borderBottom: '1px solid ' + t.border,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap'
      }}>
        <div style=${{ font: '400 11.5px/1.5 var(--font-brand)', color: t.n6 }}>
          Deadlines, review calls and renewal dates together. Anything you book with a client
          lands here and in Outlook.
        </div>
        <${Pill} t=${t} solid onClick=${openCallBlank} style=${{ padding: '7px 12px' }}>+ Schedule a call</${Pill}>
      </div>

      <div class="of-scroll">
        <div style=${{ minWidth: 760 }}>
          <div style=${{
            display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', background: t.tableHead,
            borderBottom: '1px solid ' + t.border, font: '600 11px/1.25 var(--font-brand)', color: t.n45
          }}>
            ${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => html`
              <div key=${d} style=${{ padding: '8px 10px' }}>${d}</div>`)}
          </div>

          <div style=${{
            display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)',
            gridAutoRows: 'minmax(112px, auto)', background: t.panel
          }}>
            ${CALENDAR_DAYS.map(d => {
              const events = (d.events || []).concat(extra[d.label] || []);
              return html`
                <div key=${d.label} style=${{
                  borderRight: '1px dashed ' + t.borderDash, borderBottom: '1px dashed ' + t.borderDash,
                  padding: '8px 9px', background: d.today ? t.tint : d.weekend ? t.panelAlt : t.panel
                }}>
                  <div style=${{
                    fontFamily: 'var(--font-sans)', fontSize: 11,
                    fontWeight: d.today ? 700 : 400, color: d.today ? t.ink : t.n5
                  }}>${d.label}</div>
                  ${events.map((e, i) => {
                    const c = EVENT_TONE(t, e.tone);
                    return html`
                      <div key=${i} style=${{
                        marginTop: 5, padding: '5px 7px', borderRadius: 'var(--r-pill)',
                        fontSize: '10.5px', lineHeight: 1.3, fontWeight: 500,
                        background: c.bg, color: c.fg
                      }}>${e.text}</div>`;
                  })}
                </div>`;
            })}
          </div>
        </div>
      </div>
    </div>`;
}

/* --------------------------------------------------------------- activity */

export function Activity({ t, state }) {
  /* The shared trail carries what the team did in their own app; the local one
     carries what happened in the office. Both are the same record to a reader. */
  const sharedTrail = (state.shared ? state.shared.trail : []).map(e => ({
    who: e.who, color: e.color, text: e.by + ' — ' + e.text, when: e.when
  }));
  const live = sharedTrail.concat(state.logEntries);

  const groups = (live.length
    ? [{ group: 'Just now · this session', items: live }]
    : []).concat(AUDIT_ENTRIES);

  return html`
    <div style=${{ background: t.panel }}>
      ${groups.map(g => html`
        <div key=${g.group}>
          <div style=${{
            padding: '10px 20px', background: t.panelAlt,
            borderBottom: '1px dashed ' + t.borderDash, borderTop: '1px dashed ' + t.borderDash,
            font: '600 11px/1.25 var(--font-brand)', color: t.n45
          }}>${g.group}</div>
          ${g.items.map((i, n) => html`
            <div key=${n} style=${{
              display: 'grid', gridTemplateColumns: 'auto 1fr auto', gap: 11, padding: '11px 20px',
              borderBottom: '1px dashed ' + t.borderDash, alignItems: 'center'
            }}>
              <${Dot} color=${i.color} initials=${i.who} size=${22} />
              <div style=${{ font: '400 12px/1.45 var(--font-brand)' }}>${i.text}</div>
              <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n4, whiteSpace: 'nowrap' }}>${i.when}</div>
            </div>`)}
        </div>`)}

      <${FootNote} t=${t}>
        Every status change, deadline move, send and approval is kept with the person who did it.
      </${FootNote}>
    </div>`;
}

/* ------------------------------------------------------------- onboarding */

export function Onboarding({ t, go, openEntityForm }) {
  const steps = [
    { state: 'Done', color: GREEN, title: 'Add your team', note: 'Abdul Ahad, Hamza, Umaid' },
    { state: 'Done', color: GREEN, title: 'Import clients', note: '7 imported from spreadsheet' },
    { state: 'Next', color: null, title: 'Write your processes', note: 'Start from the SEO, web and logo templates', current: true },
    { state: 'Later', color: null, title: 'Connect email', note: 'So silence tracking works', faint: true }
  ];

  return html`
    <div>
      <div style=${{ padding: '18px 24px', background: t.panel, borderBottom: '1px solid ' + t.border }}>
        <div style=${{ font: '700 16px/1.1 var(--font-brand)' }}>Set up LaunchPad</div>
        <div style=${{ font: '400 11.5px/1.4 var(--font-brand)', color: t.n55, marginTop: 5 }}>
          Four steps. About twenty minutes, and the assistant does most of the typing.
        </div>
        <${Bar} t=${t} pct="50%" color=${t.solid} height=${4} style=${{ marginTop: 14, maxWidth: 640 }} />
      </div>

      <div style=${{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        background: t.panel, borderBottom: '1px solid ' + t.border
      }}>
        ${steps.map((s, i) => html`
          <div key=${s.title} style=${{
            padding: '14px 18px', borderRight: i === 3 ? 'none' : '1px dashed ' + t.borderDash,
            background: s.current ? t.panelAlt : t.panel
          }}>
            <div style=${{
              font: '600 11px/1.25 var(--font-brand)',
              color: s.color || (s.faint ? t.n35 : t.n5)
            }}>${s.state}</div>
            <div style=${{
              font: '600 12.5px/1.35 var(--font-brand)', marginTop: 6,
              color: s.faint ? t.n6 : 'inherit'
            }}>${s.title}</div>
            <div style=${{
              font: '400 10.5px/1.4 var(--font-brand)',
              color: s.faint ? t.n45 : t.n55, marginTop: 4
            }}>${s.note}</div>
          </div>`)}
      </div>

      <div style=${{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: 20, padding: '20px 24px'
      }}>
        <div>
          <${SectionLabel} t=${t}>Empty — no projects yet</${SectionLabel}>
          <div style=${{
            marginTop: 12, border: '1px dashed ' + t.n22, borderRadius: 'var(--r-xl)',
            padding: '28px 20px', textAlign: 'center', background: t.panel
          }}>
            <div style=${{ font: '600 13px/1.4 var(--font-brand)' }}>Nothing in production</div>
            <div style=${{ font: '400 11.5px/1.5 var(--font-brand)', color: t.n55, marginTop: 6 }}>
              Win a lead or add a client, and the process templates create the month's tasks for you.
            </div>
            <div style=${{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 14, flexWrap: 'wrap' }}>
              <${Pill} t=${t} solid onClick=${() => openEntityForm('client')} style=${{ padding: '8px 12px' }}>Add client</${Pill}>
              <${Pill} t=${t} onClick=${() => openEntityForm('client')} style=${{ padding: '8px 12px' }}>Import spreadsheet</${Pill}>
            </div>
          </div>
        </div>

        <div>
          <${SectionLabel} t=${t}>Empty — nothing waiting</${SectionLabel}>
          <div style=${{
            marginTop: 12, border: '1px solid ' + t.edgeGreen, borderRadius: 'var(--r-xl)',
            padding: '28px 20px', textAlign: 'center', background: t.tintGreen
          }}>
            <div style=${{ font: '600 13px/1.4 var(--font-brand)' }}>No client is sitting on anything</div>
            <div style=${{ font: '400 11.5px/1.5 var(--font-brand)', color: t.n55, marginTop: 6 }}>
              Everything sent has been answered. Good week to ask for an upsell.
            </div>
            <div style=${{ marginTop: 14 }}>
              <${Pill} t=${t} onClick=${() => go('sales')} style=${{ padding: '8px 12px' }}>Open upsell pipeline</${Pill}>
            </div>
          </div>
        </div>
      </div>
    </div>`;
}
