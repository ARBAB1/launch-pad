/* Settings — team and permissions, automations, the AI router, email sync and
   integrations. */

import { html } from '../../ui.js';
import { toneChip } from '../theme.js';
import {
  SETTINGS_TABS, TEAM, ROLES, ROLE_OF, TOGGLE_LABELS, HEALTH_RULES,
  PROVIDERS, ROUTER_ROWS, ROUTER_RULES, CHANNELS, EMAIL_ROWS, INTEGRATIONS
} from '../data.js';
import { matrix, cellLocked, roleIndex, member, can, deniedNote } from '../permissions.js';
import { usingProxy } from '../ai.js';
import { settings as cadenceSettings, workload } from '../cadence.js';
import { Pill, TableHead, Row, FootNote, CardTitle, Dot, Field, Switch, SectionLabel } from '../kit.js';

const TEAM_COLS = '1.4fr 1fr 1.2fr';
const PERM_COLS = '1.8fr repeat(6, 1fr)';
const PROVIDER_COLS = '1fr 1.1fr 1.3fr 1.1fr 1.2fr .6fr';
const ROUTER_COLS = '1.3fr 1fr';
const EMAIL_COLS = '1.5fr 1.7fr 1fr .9fr';
const INTEG_COLS = '1.1fr 2fr .7fr';

export function Settings({ t, state, set, actions }) {
  const tab = state.settingsTab;
  const acting = member(state);
  const myRole = roleIndex(state);
  const isAdmin = myRole === 0;
  const cad = cadenceSettings(state);
  const load = workload(state);

  return html`
    <div>
      <div style=${{
        display: 'flex', gap: 6, padding: '12px 20px', background: t.panel,
        borderBottom: '1px solid ' + t.border, flexWrap: 'wrap'
      }}>
        ${SETTINGS_TABS.map(label => html`
          <${Pill} key=${label} t=${t} solid=${tab === label} onClick=${() => set({ settingsTab: label })}
            style=${{ font: '500 11px/1.2 var(--font-brand)', padding: '6px 11px' }}>${label}</${Pill}>`)}
      </div>

      ${tab === 'Team and permissions' && html`
        <div>
          <div style=${{
            padding: '14px 20px', background: t.panelAlt, borderBottom: '1px solid ' + t.border,
            display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap'
          }}>
            <div>
              <${SectionLabel} t=${t}>Signed in as</${SectionLabel}>
              <div style=${{ font: '400 11px/1.5 var(--font-brand)', color: t.n6, marginTop: 4, maxWidth: 460 }}>
                Switch to check what someone else can see. The matrix below decides it.
              </div>
            </div>
            <div style=${{ display: 'flex', gap: 6, flexWrap: 'wrap', marginLeft: 'auto' }}>
              ${TEAM.map(m => html`
                <${Pill} key=${m.name} t=${t} solid=${acting.name === m.name}
                  onClick=${() => actions.actAs(m.name)}
                  style=${{ font: '500 10.5px/1.2 var(--font-brand)', padding: '6px 10px' }}>
                  ${m.name} · ${ROLE_OF[m.role]}
                </${Pill}>`)}
            </div>
          </div>

          <div class="of-scroll">
            <div style=${{ minWidth: 640 }}>
              <${TableHead} t=${t} cols=${TEAM_COLS} labels=${['Person', 'Role', 'Access']} />
              ${TEAM.map(m => html`
                <${Row} key=${m.name} t=${t} cols=${TEAM_COLS} style=${{ padding: '12px 20px', gap: 10 }}
                  bg=${acting.name === m.name ? t.tint : t.panel}>
                  <div style=${{ display: 'flex', alignItems: 'center', gap: 9 }}>
                    <${Dot} color=${m.color} initials=${m.initials} size=${24} />
                    <div>
                      <div style=${{ font: '600 12.5px/1.2 var(--font-brand)' }}>${m.name}</div>
                      <div style=${{ font: '400 10.5px/1.3 var(--font-brand)', color: t.n5, marginTop: 2 }}>${m.note}</div>
                    </div>
                  </div>
                  <div style=${{ font: '500 11.5px/1.2 var(--font-brand)' }}>${m.role}</div>
                  <div style=${{ font: '400 11.5px/1.3 var(--font-brand)', color: t.n6 }}>${m.access}</div>
                </${Row}>`)}
            </div>
          </div>

          <div style=${{
            padding: '16px 20px 10px', display: 'flex', alignItems: 'baseline',
            justifyContent: 'space-between', gap: 12, flexWrap: 'wrap'
          }}>
            <${CardTitle}>Permission matrix</${CardTitle}>
            <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n4 }}>
              ${isAdmin ? 'CLICK A DOT TO CHANGE IT' : 'READ ONLY — ADMINS EDIT THIS'}
            </div>
          </div>

          <div class="of-scroll">
            <div style=${{ minWidth: 720 }}>
              <div style=${{
                display: 'grid', gridTemplateColumns: PERM_COLS, padding: '8px 20px',
                background: t.tableHead, borderBottom: '1px solid ' + t.border,
                font: '500 9.5px/1.3 var(--font-brand)', letterSpacing: '.06em', color: t.n45
              }}>
                <div>Capability</div>
                ${ROLES.map((r, i) => html`
                  <div key=${r} style=${{ color: i === myRole ? t.solid : t.n45 }}>${r}</div>`)}
              </div>

              ${matrix(state).map(cap => html`
                <${Row} key=${cap.key} t=${t} cols=${PERM_COLS} style=${{ padding: '8px 20px' }}>
                  <div style=${{ font: '500 11.5px/1.3 var(--font-brand)' }}>
                    ${cap.label}
                    ${cap.locked && html`
                      <span style=${{ font: '400 9.5px/1 var(--font-sans)', color: t.n4, marginLeft: 6 }}>ADMIN LOCKED</span>`}
                  </div>
                  ${cap.cells.map((v, i) => {
                    const fixed = cellLocked(cap, i);
                    const editable = isAdmin && !fixed;
                    return html`
                      <div key=${i}>
                        <button type="button"
                          disabled=${!editable}
                          onClick=${() => actions.togglePermission(cap.key, i)}
                          aria-pressed=${!!v}
                          title=${fixed ? 'Admins always keep this' : editable ? 'Click to change' : 'Only an admin can change this'}
                          style=${{
                            fontFamily: 'var(--font-sans)', fontWeight: 700, fontSize: 13,
                            lineHeight: 1, padding: '4px 6px', borderRadius: 'var(--r-pill)',
                            border: 'none', background: 'transparent',
                            color: v ? (i === myRole ? t.solid : t.ink) : t.n25,
                            cursor: editable ? 'pointer' : 'default'
                          }}>${v ? '●' : '○'}</button>
                      </div>`;
                  })}
                </${Row}>`)}
            </div>
          </div>

          <${FootNote} t=${t}>
            This matrix is live — a change here takes effect straight away for whoever is
            signed in, and screens a role cannot open disappear from their navigation. The
            rows marked ADMIN LOCKED keep their Admin dot on so an owner cannot shut
            themselves out; every other dot, including Admin's, is yours to change.
          </${FootNote}>
        </div>`}

      ${tab === 'Automations' && html`
        <div style=${{ padding: '18px 20px' }}>
          <${CardTitle}>Notifications and automations</${CardTitle}>
          <div style=${{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 11, maxWidth: 560 }}>
            ${TOGGLE_LABELS.map((label, i) => html`
              <${Switch} key=${label} t=${t} on=${state.toggles[i]} muted
                onClick=${() => actions.flipToggle(i)} label=${label} />`)}
          </div>

          <${CardTitle} style=${{ marginTop: 26 }}>Staying in touch</${CardTitle}>
          <div style=${{ font: '400 11.5px/1.6 var(--font-brand)', color: t.n6, marginTop: 6, maxWidth: 560 }}>
            The target is what you are aiming for; the two thresholds are when the
            office starts asking about it.
            ${' ' + load.clients + ' live clients at ' + cad.perMonth + ' calls a month is '}
            <strong>${load.perWeek + ' calls a week'}</strong>.
          </div>
          <div style=${{
            marginTop: 12, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: 10, maxWidth: 560
          }}>
            ${[
              { key: 'perMonth', label: 'Calls a month, per client', options: [1, 2, 3] },
              { key: 'gap', label: 'Nudge me after', options: [7, 10, 14, 21], unit: ' days' },
              { key: 'urgent', label: 'Treat as gone quiet after', options: [14, 21, 30], unit: ' days' }
            ].map(row => html`
              <div key=${row.key}>
                <div style=${{ font: '600 10.5px/1.4 var(--font-brand)', color: t.n5 }}>${row.label}</div>
                <div style=${{ display: 'flex', gap: 5, marginTop: 6, flexWrap: 'wrap' }}>
                  ${row.options.map(v => html`
                    <${Pill} key=${v} t=${t} solid=${cad[row.key] === v}
                      onClick=${() => actions.setCadence(row.key, v)}
                      style=${{ font: '500 10.5px/1.2 var(--font-brand)', padding: '5px 10px' }}>
                      ${v}${row.unit || ''}
                    </${Pill}>`)}
                </div>
              </div>`)}
          </div>
          ${cad.gap >= cad.urgent && html`
            <div style=${{ font: '400 11px/1.5 var(--font-brand)', color: 'var(--danger-500)', marginTop: 10 }}>
              The nudge has to come before the quiet mark, or nothing will ever be
              flagged early.
            </div>`}

          <${CardTitle} style=${{ marginTop: 26 }}>Health and risk scoring</${CardTitle}>
          <div style=${{
            marginTop: 12, display: 'grid', gridTemplateColumns: '1fr auto', gap: '0 12px',
            font: '400 11.5px/2 var(--font-brand)', borderTop: '1px solid ' + t.border, maxWidth: 420
          }}>
            ${HEALTH_RULES.flatMap(([k, v], i) => {
              const edge = { borderBottom: i < HEALTH_RULES.length - 1 ? '1px dashed ' + t.borderDash : 'none' };
              return [
                html`<div key=${k + 'k'} style=${edge}>${k}</div>`,
                html`<div key=${k + 'v'} style=${{ ...edge, fontFamily: 'var(--font-sans)', fontWeight: 700, textAlign: 'right' }}>${v}</div>`
              ];
            })}
          </div>
          <div style=${{ font: '400 11px/1.5 var(--font-brand)', color: t.n5, marginTop: 12, maxWidth: 420 }}>
            Below 50 a project shows as at risk on the dashboard and pauses upsell suggestions.
          </div>
        </div>`}

      ${tab === 'AI router' && !can(state, 'aiKeys') && html`
        <${FootNote} t=${t} style=${{ padding: '22px 20px' }}>${deniedNote(state, 'aiKeys')}</${FootNote}>`}

      ${tab === 'AI router' && can(state, 'aiKeys') && usingProxy() && html`
        <div style=${{
          margin: '14px 20px', padding: '12px 14px', border: '1px solid ' + t.edgeGreen,
          borderRadius: 'var(--r-xl)', background: t.tintGreen, maxWidth: 720
        }}>
          <div style=${{ font: '600 12px/1.35 var(--font-brand)' }}>
            This site holds the key for you
          </div>
          <div style=${{ font: '400 11.5px/1.6 var(--font-brand)', color: t.n65, marginTop: 5 }}>
            Requests go through <code>/api/ai</code> on the server, so the key is never sent to
            the browser and nobody visiting the site can take it. The endpoint and key settings
            below are only used when you run the app locally without that proxy — they are
            ignored here.
          </div>
        </div>`}

      ${tab === 'AI router' && can(state, 'aiKeys') && html`
        <div style=${{ opacity: usingProxy() ? 0.55 : 1 }}>
          <${CardTitle} style=${{ padding: '14px 20px 10px' }}>
            Endpoint${usingProxy() ? ' — local development only' : ''}
          </${CardTitle}>
          <div style=${{ padding: '0 20px 12px', font: '400 11.5px/1.5 var(--font-brand)', color: t.n6, maxWidth: 640 }}>
            Where requests go. Anything OpenAI-compatible works — OpenRouter, a provider's own
            endpoint, or your own gateway. Leave a slot's own URL blank and it uses this one.
          </div>
          <div style=${{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: 12, padding: '0 20px 16px', maxWidth: 900
          }}>
            <div>
              <${SectionLabel} t=${t}>Base URL</${SectionLabel}>
              <${Field} t=${t} mono value=${state.apiBase || ''}
                onChange=${v => actions.setApiBase(v)}
                placeholder="https://openrouter.ai/api/v1"
                style=${{ marginTop: 7 }} />
            </div>
            <div>
              <${SectionLabel} t=${t}>Default model</${SectionLabel}>
              <${Field} t=${t} mono value=${state.apiModel || ''}
                onChange=${v => actions.setApiModel(v)}
                placeholder="openai/gpt-oss-20b:free"
                style=${{ marginTop: 7 }} />
            </div>
          </div>

          <${CardTitle} style=${{ padding: '14px 20px 10px', borderTop: '1px solid ' + t.border }}>
            Connected brains
          </${CardTitle}>
          <div style=${{ padding: '0 20px 12px', font: '400 11.5px/1.5 var(--font-brand)', color: t.n6, maxWidth: 640 }}>
            Paste a key for each provider you have. The assistant uses whichever ones are connected,
            and can ask several at once when the answer matters. Give a slot its own base URL to
            point it somewhere else.
          </div>

          <div class="of-scroll">
            <div style=${{ minWidth: 980 }}>
              <${TableHead} t=${t} cols=${PROVIDER_COLS}
                labels=${['Slot', 'Model', 'Base URL', 'API key', 'Used for', 'Status']} />
              ${PROVIDERS.map(p => {
                const key = state.apiKeys[p.id] || '';
                const url = (state.apiUrls || {})[p.id] || '';
                const effective = url || state.apiBase || 'https://openrouter.ai/api/v1';
                const chip = toneChip(t, key ? 'green' : 'plain');
                return html`
                  <${Row} key=${p.id} t=${t} cols=${PROVIDER_COLS} style=${{ gap: 10 }}>
                    <div style=${{ font: '600 12px/1.3 var(--font-brand)' }}>${p.name}</div>
                    <div style=${{ fontFamily: 'var(--font-sans)', fontSize: 11, color: t.n65 }}>${p.model}</div>
                    <${Field} t=${t} mono value=${url}
                      onChange=${v => actions.setApiUrl(p.id, v)}
                      placeholder=${state.apiBase || 'https://openrouter.ai/api/v1'}
                      style=${{ padding: '7px 11px' }} />
                    <${Field} t=${t} mono value=${key}
                      onChange=${v => actions.setApiKey(p.id, v)}
                      placeholder=${p.id === 'own' ? 'sk-…' : 'sk-or-v1-…'}
                      style=${{ padding: '7px 11px' }} />
                    <div style=${{ font: '400 11px/1.4 var(--font-brand)', color: t.n6 }}>
                      ${p.jobs}
                      <div style=${{ font: '400 9.5px/1.4 var(--font-sans)', color: t.n42, marginTop: 3, wordBreak: 'break-all' }}>
                        → ${effective}
                      </div>
                    </div>
                    <div style=${{
                      fontFamily: 'var(--font-sans)', fontWeight: 600, fontSize: '9.5px',
                      padding: '4px 7px', borderRadius: 'var(--r-pill)', justifySelf: 'start',
                      whiteSpace: 'nowrap', background: chip.bg, color: chip.fg
                    }}>${key ? 'Connected' : 'Not set'}</div>
                  </${Row}>`;
              })}
            </div>
          </div>

          <${FootNote} t=${t} style=${{ padding: '12px 20px', maxWidth: 700 }}>
            Keys are held in this browser only — they are never sent anywhere by this app.
            Point the base URL at your own gateway if you would rather keys never reach the
            browser at all.
          </${FootNote}>

          <${CardTitle} style=${{ padding: '14px 20px 10px' }}>How it picks</${CardTitle}>
          <div style=${{ padding: '0 20px 14px', display: 'flex', flexDirection: 'column', gap: 11, maxWidth: 620 }}>
            ${ROUTER_RULES.map((r, i) => html`
              <${Switch} key=${r.label} t=${t} on=${state.routerRules ? state.routerRules[i] : r.on}
                muted onClick=${() => actions.flipRouterRule(i)} label=${r.label} />`)}
          </div>

          <div style=${{
            margin: '0 20px 16px', padding: '11px 13px', border: '1px solid ' + t.border,
            borderRadius: 'var(--r-xl)', background: t.panelAlt, maxWidth: 620
          }}>
            <div style=${{ font: '600 11.5px/1.35 var(--font-brand)' }}>This month · $18.40 spent</div>
            <div style=${{ font: '400 11px/1.5 var(--font-brand)', color: t.n6, marginTop: 4 }}>
              Claude $9.10 · OpenAI $5.30 · Gemini $2.60 · Perplexity $1.40. Set a monthly cap and
              the assistant drops to cheaper models when it gets close.
            </div>
          </div>

          <${CardTitle} style=${{ padding: '14px 20px 10px', borderTop: '1px solid ' + t.border }}>
            Default per job
          </${CardTitle}>
          <div style=${{ padding: '0 20px 10px', font: '400 11.5px/1.5 var(--font-brand)', color: t.n6, maxWidth: 620 }}>
            Override the automatic routing here if you want a specific model on a specific job.
          </div>
          <${TableHead} t=${t} cols=${ROUTER_COLS} labels=${['Job', 'Model']} />
          ${ROUTER_ROWS.map(([job, model]) => html`
            <${Row} key=${job} t=${t} cols=${ROUTER_COLS}>
              <div style=${{ font: '500 12px/1.3 var(--font-brand)' }}>${job}</div>
              <div style=${{ font: '400 11.5px/1.3 var(--font-brand)', color: t.n65 }}>${model}</div>
            </${Row}>`)}
        </div>`}

      ${tab === 'Email sync' && html`
        <div>
          <${CardTitle} style=${{ padding: '14px 20px 10px' }}>Connected mailboxes and phones</${CardTitle}>
          <div style=${{ padding: '0 20px 12px', font: '400 11.5px/1.55 var(--font-brand)', color: t.n6, maxWidth: 740 }}>
            Each person connects their own Outlook and their own OpenPhone number. Everything lands
            in one client timeline: mail both ways, texts, call recordings, transcripts and the call
            summary. The assistant reads all of it — it never sends anything without asking you first.
          </div>

          <div style=${{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 10, padding: '0 20px 14px'
          }}>
            ${CHANNELS.map(seed => {
              const live = (state.channelState || {})[seed.account];
              const ch = live ? { ...seed, state: live, tone: live === 'Synced' ? 'green' : 'amber' } : seed;
              const chip = toneChip(t, ch.tone);
              return html`
                <div key=${ch.account} style=${{
                  border: '1px solid ' + t.border, borderRadius: 'var(--r-xl)',
                  padding: '12px 13px', background: t.panel
                }}>
                  <div style=${{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
                    <div>
                      <div style=${{ font: '600 12.5px/1.3 var(--font-brand)' }}>${ch.account}</div>
                      <div style=${{ font: '400 10.5px/1.35 var(--font-brand)', color: t.n5, marginTop: 3 }}>
                        ${ch.owner} · ${ch.service}
                      </div>
                    </div>
                    <div style=${{
                      fontFamily: 'var(--font-sans)', fontWeight: 600, fontSize: '9.5px',
                      padding: '4px 8px', borderRadius: 'var(--r-pill)', whiteSpace: 'nowrap',
                      background: ch.tone === 'green' ? 'var(--success-500)' : chip.bg,
                      color: ch.tone === 'green' ? '#fff' : chip.fg
                    }}>${ch.state}</div>
                  </div>
                  <div style=${{ font: '400 11px/1.5 var(--font-brand)', color: t.n65, marginTop: 7 }}>${ch.reads}</div>
                  <div style=${{ display: 'flex', gap: 6, marginTop: 9, flexWrap: 'wrap' }}>
                    <${Pill} t=${t} onClick=${() => actions.flipChannel(ch.account, ch.state)}
                      style=${{ font: '500 10.5px/1.2 var(--font-brand)', padding: '6px 10px' }}>
                      ${ch.state === 'Synced' ? 'Disconnect' : 'Connect'}
                    </${Pill}>
                    <${Pill} t=${t} onClick=${() => set({ settingsTab: 'AI router' })}
                      style=${{ font: '500 10.5px/1.2 var(--font-brand)', padding: '6px 10px' }}>
                      What the AI may read
                    </${Pill}>
                  </div>
                </div>`;
            })}
          </div>

          <${CardTitle} style=${{ padding: '14px 20px 10px' }}>Needs matching</${CardTitle}>
          <div class="of-scroll">
            <div style=${{ minWidth: 780 }}>
              <${TableHead} t=${t} cols=${EMAIL_COLS} labels=${['From', 'Subject', 'Best guess', 'Action']} />
              ${EMAIL_ROWS.map(e => {
                const done = (state.emailResolved || {})[e.from];
                return html`
                  <${Row} key=${e.from} t=${t} cols=${EMAIL_COLS} bg=${done ? t.panelAlt : t.panel}>
                    <div>
                      <div style=${{ font: '500 12px/1.3 var(--font-brand)' }}>${e.from}</div>
                      <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n45, marginTop: 3 }}>${e.tag}</div>
                    </div>
                    <div style=${{ font: '400 11.5px/1.4 var(--font-brand)', color: t.n7 }}>${e.subject}</div>
                    <div style=${{ font: '500 11.5px/1.3 var(--font-brand)' }}>
                      ${e.guess} <span style=${{ fontFamily: 'var(--font-sans)', fontSize: 10, color: t.n45 }}>${e.pct}</span>
                    </div>
                    ${done
                      ? html`<span style=${{
                          font: '600 10px/1.2 var(--font-brand)', color: 'var(--success-500)', justifySelf: 'start'
                        }}>${done} ✓</span>`
                      : html`
                        <${Pill} t=${t} solid=${e.primary} onClick=${() => actions.resolveEmail(e.from, e.action)}
                          style=${{ font: '500 10px/1.2 var(--font-brand)', padding: '5px 8px', justifySelf: 'start' }}>
                          ${e.action}
                        </${Pill}>`}
                  </${Row}>`;
              })}
            </div>
          </div>
          <${FootNote} t=${t} style=${{ padding: '12px 20px' }}>
            Matched mail lands in the client's communication history and stops their silence counter.
          </${FootNote}>
        </div>`}

      ${tab === 'Integrations' && html`
        <div>
          <div style=${{ padding: '14px 20px 12px', font: '400 11.5px/1.5 var(--font-brand)', color: t.n6, maxWidth: 700 }}>
            Everything below has a public API, so all of it can be wired in. Outlook mail and
            OpenPhone calls both feed the same client timeline, which is what the silence counters
            and risk scores read from.
          </div>
          <div class="of-scroll">
            <div style=${{ minWidth: 680 }}>
              <${TableHead} t=${t} cols=${INTEG_COLS} labels=${['Service', 'What it feeds', 'Status']} />
              ${INTEGRATIONS.map(i => {
                const chip = toneChip(t, i.tone);
                return html`
                  <${Row} key=${i.name} t=${t} cols=${INTEG_COLS} style=${{ gap: 10 }}>
                    <div style=${{ font: '600 12px/1.3 var(--font-brand)' }}>${i.name}</div>
                    <div style=${{ font: '400 11.5px/1.45 var(--font-brand)', color: t.n65 }}>${i.what}</div>
                    <div style=${{
                      fontFamily: 'var(--font-sans)', fontWeight: 600, fontSize: '9.5px',
                      padding: '4px 7px', borderRadius: 'var(--r-pill)', justifySelf: 'start',
                      whiteSpace: 'nowrap', background: chip.bg, color: chip.fg
                    }}>${i.status}</div>
                  </${Row}>`;
              })}
            </div>
          </div>
          <${FootNote} t=${t} style=${{ maxWidth: 700 }}>
            Rank tracking is the one gap. Search Console gives average position for terms you
            already rank for; a dedicated tracker like Semrush is what gives you a fixed keyword
            list with daily positions to show in the report. Set up one project per client there
            and it flows through automatically.
          </${FootNote}>
        </div>`}
    </div>`;
}
