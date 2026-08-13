/* The right rail: today's agenda in time order, and the assistant's
   screen-aware suggestions underneath it. */

import { React, html } from '../../ui.js';
import { AGENDA_ROWS, SUGGESTIONS, SCREENS } from '../data.js';
import { allClients, allProjects, allTasks, lateTaskCount, isTaskDone } from '../model.js';
import { member, roleName } from '../permissions.js';
import { board, settings } from '../cadence.js';
import { ask, systemPrompt, hasKey, detectProxy } from '../ai.js';
import { TOOLS, describeTool, runTool } from '../tools.js';
import { Pill, Field } from '../kit.js';

const KIND = {
  call: { label: 'CALL', bg: 'var(--blue-50)', fg: 'var(--blue-600)' },
  task: { label: 'TASK', bg: 'var(--grey-100)', fg: 'var(--ink-600)' }
};

const PRI_COLOR = { Now: 'var(--warning-500)', Late: 'var(--danger-500)' };

/** A short, honest summary of what the office actually holds right now, so the
    model answers from the data rather than guessing. */
function officeContext(state) {
  const clients = allClients(state);
  const projects = allProjects(state);
  const tasks = allTasks(state);
  const open = tasks.filter(x => !isTaskDone(state, x));
  const meta = SCREENS[state.screen] || ['', ''];

  return {
    user: member(state).name,
    role: roleName(state),
    screen: meta[0] + (meta[1] ? ' — ' + meta[1] : ''),
    data: [
      clients.length + ' clients: ' + clients.map(c => c.name + ' (' + c.services + ', ' + c.mrr + ', health ' + c.health + ')').join('; '),
      projects.length + ' projects: ' + projects.map(p => p.name + ' — ' + p.status + ', due ' + p.due + ', ' + p.owner).join('; '),
      open.length + ' open tasks (' + lateTaskCount(state) + ' late): ' +
        open.map(x => x.name + ' — ' + (x.mine ? 'me' : x.owner) + ', due ' + x.due).join('; '),
      /* The contact clock, so the assistant can raise a client who has gone
         quiet without being asked about that client by name. */
      'Days since each client was last spoken to (target: ' + settings(state).perMonth +
        ' calls a month each, chase at ' + settings(state).gap + ' days): ' +
        board(state).map(r => r.name + ' ' + r.days + 'd' +
          (r.state === 'ok' ? '' : ' — ' + r.state.toUpperCase() + ', owed a ' + r.slot.label.toLowerCase())).join('; ')
    ].join('\n\n')
  };
}

export function Rail({ t, state, set, go, openTaskForm, actions }) {
  const suggestions = SUGGESTIONS[state.screen] || [];
  const [chat, setChat] = React.useState([]);
  const [draft, setDraft] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const log = React.useRef(null);
  const cancel = React.useRef(null);

  /* Whether the host proxies for us is only known after a round trip, so the
     "no key" prompt waits for the answer rather than flashing up wrongly. */
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    let dead = false;
    detectProxy().then(() => { if (!dead) setReady(true); });
    return () => { dead = true; };
  }, []);

  /* The live state has to be readable from inside an async handler that was
     created on an earlier render, or a confirmed tool acts on stale data. */
  const live = React.useRef(state);
  live.current = state;

  React.useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [chat.length, busy]);

  async function send(text) {
    const q = (text || '').trim();
    if (!q || busy) return;
    setDraft('');
    setError('');
    const next = chat.concat([{ role: 'user', content: q }]);
    setChat(next);
    setBusy(true);
    cancel.current = new AbortController();
    try {
      const ctx = officeContext(live.current);
      const history = next.filter(m => m.role === 'user' || m.role === 'assistant')
        .map(m => ({ role: m.role, content: m.content }));
      const reply = await ask(live.current, [
        { role: 'system', content: systemPrompt(live.current, ctx) },
        ...history
      ], { tools: TOOLS, signal: cancel.current.signal });

      setChat(c => c.concat([{
        role: 'assistant',
        content: reply.text,
        /* Proposed, not done. Each carries its own settled/failed state. */
        proposals: reply.calls.map(call => ({ ...call, status: 'open', note: '' }))
      }]));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
      cancel.current = null;
    }
  }

  /** Run one confirmed proposal and record what happened, in place. */
  function settle(msgIndex, callId, accept) {
    setChat(c => c.map((m, i) => {
      if (i !== msgIndex || !m.proposals) return m;
      return {
        ...m,
        proposals: m.proposals.map(p => {
          if (p.id !== callId || p.status !== 'open') return p;
          if (!accept) return { ...p, status: 'declined', note: 'Left alone.' };
          try {
            return { ...p, status: 'done', note: runTool(actions, live.current, p.name, p.args) };
          } catch (e) {
            return { ...p, status: 'failed', note: e.message };
          }
        })
      };
    }));
  }

  return html`
    <aside class="of-rail" aria-label="Agenda and assistant" style=${{
      width: 300, flex: 'none', background: t.panel, borderLeft: '1px solid ' + t.border,
      display: 'flex', flexDirection: 'column', overflow: 'hidden'
    }}>
      <div style=${{ flex: '1 1 55%', minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style=${{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '13px 14px', borderBottom: '1px solid ' + t.border
        }}>
          <div>
            <div style=${{ font: '600 12px/1.2 var(--font-brand)' }}>Up next</div>
            <div style=${{ font: '400 10.5px/1.3 var(--font-brand)', color: t.n45, marginTop: 2 }}>
              ${AGENDA_ROWS.length} items · in time order
            </div>
          </div>
          <${Pill} t=${t} solid onClick=${() => openTaskForm(null)}
            style=${{ font: '600 11px/1.25 var(--font-brand)', padding: '6px 11px' }}>+ Task</${Pill}>
        </div>

        <div style=${{ flex: 1, minHeight: 0, overflow: 'auto' }}>
          ${AGENDA_ROWS.map((a, i) => {
            const kind = KIND[a.kind] || KIND.task;
            return html`
              <div key=${i} class="of-row" role="button" tabindex="0"
                onClick=${() => go(a.screen, a.client)}
                onKeyDown=${e => { if (e.key === 'Enter') { e.preventDefault(); go(a.screen, a.client); } }}
                style=${{
                  display: 'flex', gap: 9, padding: '10px 14px',
                  borderBottom: '1px dashed ' + t.borderDash, cursor: 'pointer', alignItems: 'flex-start'
                }}>
                <div style=${{
                  width: 5, height: 5, borderRadius: 'var(--r-pill)', marginTop: 6, flex: 'none',
                  background: PRI_COLOR[a.pri] || t.solid
                }}></div>
                <div style=${{ flex: 1, minWidth: 0 }}>
                  <div style=${{ display: 'flex', alignItems: 'baseline', gap: 6, flexWrap: 'wrap' }}>
                    <span style=${{ font: '600 10.5px/1.2 var(--font-sans)', color: t.n55, whiteSpace: 'nowrap' }}>${a.time}</span>
                    <span style=${{
                      fontFamily: 'var(--font-brand)', fontWeight: 600, fontSize: 9, lineHeight: 1.2,
                      padding: '2px 6px', borderRadius: 'var(--r-pill)', whiteSpace: 'nowrap',
                      background: kind.bg, color: kind.fg
                    }}>${kind.label}</span>
                    ${a.pri && html`
                      <span style=${{
                        fontFamily: 'var(--font-brand)', fontWeight: 600, fontSize: 9, lineHeight: 1.2,
                        whiteSpace: 'nowrap', color: PRI_COLOR[a.pri] || t.n5
                      }}>${a.pri}</span>`}
                  </div>
                  <div style=${{ font: '500 11.5px/1.35 var(--font-brand)', marginTop: 4 }}>${a.label}</div>
                  <div style=${{ font: '400 10px/1.35 var(--font-brand)', color: t.n45, marginTop: 2 }}>${a.meta}</div>
                </div>
              </div>`;
          })}
        </div>
      </div>

      <div style=${{
        flex: '1 1 45%', minHeight: 0, display: 'flex', flexDirection: 'column',
        overflow: 'hidden', borderTop: '1px solid ' + t.border, background: t.panelAlt
      }}>
        <div style=${{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '13px 14px', borderBottom: '1px solid ' + t.border
        }}>
          <div style=${{ font: '600 12px/1 var(--font-brand)' }}>AI assistant</div>
          <button type="button" onClick=${() => set({ aiOpen: false })} style=${{
            font: '600 11px/1.25 var(--font-brand)', color: t.n4, cursor: 'pointer',
            background: 'none', border: 'none'
          }}>Hide ›</button>
        </div>

        <div ref=${log} style=${{ flex: 1, minHeight: 0, overflow: 'auto', padding: '12px 14px' }}>
          ${chat.length === 0 && html`
            <div>
              ${ready && !hasKey(state) && html`
                <div style=${{
                  border: '1px solid ' + t.edgeAmber, borderRadius: 'var(--r-xl)', padding: 11,
                  background: t.tintAmber
                }}>
                  <div style=${{ font: '600 11.5px/1.35 var(--font-brand)' }}>No API key yet</div>
                  <div style=${{ font: '400 10.5px/1.45 var(--font-brand)', color: t.n6, marginTop: 3 }}>
                    Add an OpenRouter key on Settings → AI router and this starts answering.
                  </div>
                  <div style=${{ marginTop: 8 }}>
                    <${Pill} t=${t} solid onClick=${() => go('settings')}
                      style=${{ font: '600 10.5px/1.2 var(--font-brand)', padding: '6px 10px' }}>
                      Open AI settings
                    </${Pill}>
                  </div>
                </div>`}

              <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n45, marginTop: 13 }}>On this screen</div>
              ${suggestions.length === 0
                ? html`<div style=${{ font: '400 10.5px/1.45 var(--font-brand)', color: t.n45, marginTop: 9 }}>
                    Nothing to flag on this screen.
                  </div>`
                : suggestions.map((s, i) => html`
                  <div key=${i} role="button" tabindex="0"
                    onClick=${() => send(s.title + ' — what should I do about it?')}
                    onKeyDown=${e => { if (e.key === 'Enter') send(s.title + ' — what should I do about it?'); }}
                    style=${{
                      marginTop: 9, padding: 10, borderRadius: 'var(--r-xl)', cursor: 'pointer',
                      background: t.panel, border: '1px solid ' + t.border
                    }}>
                    <div style=${{ font: '600 11.5px/1.35 var(--font-brand)' }}>${s.title}</div>
                    <div style=${{ font: '400 10.5px/1.45 var(--font-brand)', color: t.n55, marginTop: 3 }}>${s.body}</div>
                  </div>`)}
            </div>`}

          ${chat.map((m, i) => html`
            <div key=${i} style=${{ marginBottom: 10 }}>
              ${m.content && html`
                <div style=${{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                  <div style=${{
                    maxWidth: '92%', padding: '9px 11px', borderRadius: 'var(--r-lg)',
                    font: '400 11.5px/1.55 var(--font-brand)', whiteSpace: 'pre-wrap',
                    background: m.role === 'user' ? t.solid : t.panel,
                    color: m.role === 'user' ? t.onSolid : t.ink,
                    border: m.role === 'user' ? 'none' : '1px solid ' + t.border
                  }}>${m.content}</div>
                </div>`}

              ${(m.proposals || []).map(p => {
                const d = describeTool(p.name, p.args);
                return html`
                  <div key=${p.id} style=${{
                    marginTop: 8, padding: '10px 11px', borderRadius: 'var(--r-xl)',
                    background: p.status === 'done' ? t.tintGreen
                      : p.status === 'failed' ? t.tintRed : t.tint,
                    border: '1px solid ' + (p.status === 'done' ? t.edgeGreen
                      : p.status === 'failed' ? t.edgeRed : t.border)
                  }}>
                    <div style=${{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                      <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: 'var(--blue-600)' }}>Assistant</div>
                      <div style=${{ font: '400 10px/1.3 var(--font-sans)', color: t.n5 }}>wants to</div>
                    </div>
                    <div style=${{ font: '600 11.5px/1.4 var(--font-brand)', marginTop: 4 }}>${d.title}</div>
                    <div style=${{ font: '400 11px/1.5 var(--font-brand)', color: t.n6, marginTop: 3 }}>${d.body}</div>

                    ${p.status === 'open'
                      ? html`
                        <div style=${{ display: 'flex', gap: 6, marginTop: 9, flexWrap: 'wrap' }}>
                          <${Pill} t=${t} solid onClick=${() => settle(i, p.id, true)}
                            style=${{ font: '600 10.5px/1.2 var(--font-brand)', padding: '6px 11px' }}>${d.yes}</${Pill}>
                          <${Pill} t=${t} onClick=${() => settle(i, p.id, false)}
                            style=${{ font: '500 10.5px/1.2 var(--font-brand)', padding: '6px 11px' }}>No thanks</${Pill}>
                        </div>`
                      : html`
                        <div style=${{
                          font: '600 11px/1.45 var(--font-brand)', marginTop: 7,
                          color: p.status === 'done' ? 'var(--success-500)'
                            : p.status === 'failed' ? 'var(--danger-500)' : t.n5
                        }}>
                          ${p.status === 'done' ? '✓ ' : p.status === 'failed' ? '✕ ' : ''}${p.note}
                        </div>`}
                  </div>`;
              })}
            </div>`)}

          ${busy && html`
            <div style=${{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style=${{ font: '400 11px/1.5 var(--font-brand)', color: t.n45 }}>Thinking…</span>
              <button type="button" onClick=${() => cancel.current && cancel.current.abort()} style=${{
                font: '600 10px/1.2 var(--font-brand)', color: t.n5, background: 'none',
                border: '1px solid ' + t.border, borderRadius: 'var(--r-pill)',
                padding: '4px 9px', cursor: 'pointer'
              }}>Stop</button>
            </div>`}

          ${error && html`
            <div role="alert" style=${{
              marginTop: 6, padding: '9px 11px', borderRadius: 'var(--r-lg)',
              background: t.tintRed, border: '1px solid ' + t.edgeRed,
              font: '400 11px/1.5 var(--font-brand)', color: 'var(--danger-500)'
            }}>${error}</div>`}
        </div>

        <div style=${{ padding: '11px 14px', borderTop: '1px solid ' + t.border, background: t.panel }}>
          <div style=${{ display: 'flex', gap: 6 }}>
            <${Field} t=${t} value=${draft}
              onChange=${setDraft}
              onKeyDown=${e => { if (e.key === 'Enter') send(draft); }}
              placeholder=${busy ? 'Waiting for the model…' : 'Ask anything…'}
              style=${{ flex: 1, minWidth: 0, padding: '9px 11px' }} />
            <${Pill} t=${t} solid onClick=${() => send(draft)}
              style=${{ padding: '8px 12px', opacity: busy || !draft.trim() ? 0.5 : 1 }}>Ask</${Pill}>
          </div>
          ${chat.length > 0 && html`
            <button type="button" onClick=${() => { setChat([]); setError(''); }} style=${{
              font: '600 10px/1.2 var(--font-brand)', color: t.n45, background: 'none',
              border: 'none', padding: '7px 0 0', cursor: 'pointer'
            }}>Clear conversation</button>`}
        </div>
      </div>
    </aside>`;
}
