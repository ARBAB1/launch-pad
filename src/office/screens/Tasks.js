/* Tasks — the live board, and the archive of everything that left it. */

import { html } from '../../ui.js';
import { toneChip } from '../theme.js';
import { allTasks, isTaskDone } from '../model.js';
import { filtering } from '../filters.js';
import { filesForTask } from '../../shared/actions.js';
import { Pill, TableHead, Row, FootNote, Dot, Tick, GhostButton, FilterBar } from '../kit.js';
import { dueLabel } from '../../shared/deadline.js';

const COLS = '2.2fr .9fr 1fr .9fr .9fr 52px';
const ARCHIVE_COLS = '2.2fr .9fr 1fr .9fr 78px';

export function Tasks({ t, state, set, actions }) {
  const tasks = allTasks(state);
  const doneCount = tasks.filter(x => isTaskDone(state, x)).length;

  const tabs = [
    { key: 'mine', label: 'Mine ' + tasks.filter(x => x.mine).length },
    { key: 'team', label: 'Team ' + tasks.filter(x => !x.mine).length },
    { key: 'archive', label: 'Archive ' + state.archived.length }
  ];

  /* The tab picks whose board you are on; the filter bar narrows it. */
  const onTab = state.taskTab === 'archive'
    ? []
    : tasks.filter(x => (state.taskTab === 'mine' ? x.mine : !x.mine));
  const f = filtering(state, actions, 'tasks', onTab);
  const shown = f.rows;

  /* Archive rows keep their week grouping. */
  const weeks = [];
  state.archived.forEach(a => {
    let w = weeks.find(x => x.week === a.week);
    if (!w) { w = { week: a.week, rows: [] }; weeks.push(w); }
    w.rows.push(a);
  });

  return html`
    <div>
      <div style=${{
        display: 'flex', gap: 6, alignItems: 'center', padding: '12px 20px',
        background: t.panel, borderBottom: '1px solid ' + t.border, flexWrap: 'wrap'
      }}>
        ${tabs.map(tab => html`
          <${Pill} key=${tab.key} t=${t} solid=${state.taskTab === tab.key}
            onClick=${() => set({ taskTab: tab.key })} style=${{ padding: '7px 12px' }}>${tab.label}</${Pill}>`)}

        <${GhostButton} t=${t} onClick=${actions.archiveDone}
          style=${{ marginLeft: 'auto', font: '500 11px/1.25 var(--font-brand)', padding: '8px 12px' }}>
          ${doneCount ? 'Archive ' + doneCount + ' done' : 'Nothing done yet'}
        </${GhostButton}>

        <${Pill} t=${t} solid onClick=${() => actions.openTaskForm(null)}
          style=${{ font: '600 11px/1.25 var(--font-brand)', padding: '8px 13px' }}>+ New task</${Pill}>
      </div>

      ${state.taskTab !== 'archive' && html`
        <div>
          <${FilterBar} t=${t} ...${f.bar} />
          <div class="of-scroll">
            <div style=${{ minWidth: 820 }}>
              <${TableHead} t=${t} cols=${COLS}
                labels=${['Task', 'Owner', 'Project', 'Status', 'Deadline', '']} />

              ${shown.length === 0
                ? html`<${FootNote} t=${t}>
                    ${f.active || f.bar.sel.q ? 'Nothing matches those filters.' : 'Nothing on this tab.'}
                  </${FootNote}>`
                : shown.map(task => {
                  const done = isTaskDone(state, task);
                  const chip = toneChip(t, done ? 'green' : task.tone);
                  const lateDue = /late|passed|overdue/i.test(String(task.due));
                  return html`
                    <${Row} key=${task.id} t=${t} cols=${COLS}
                      onClick=${() => actions.toggleTask(task.id)}
                      bg=${done ? t.panelAlt : t.panel}>
                      <div style=${{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <${Tick} t=${t} done=${done} size=${17}
                          onClick=${e => { e.stopPropagation(); actions.toggleTask(task.id); }} />
                        <div style=${{ minWidth: 0 }}>
                          <div style=${{
                            fontSize: 12, fontWeight: 500, fontFamily: 'var(--font-brand)',
                            color: done ? t.n45 : t.ink, textDecoration: done ? 'line-through' : 'none'
                          }}>${task.name}</div>
                          <div style=${{ font: '400 10px/1.3 var(--font-sans)', color: t.n42, marginTop: 3 }}>${task.who}</div>

                          ${/* What the team attached as evidence for this job. */''}
                          ${(state.shared ? filesForTask(state.shared, task.id) : []).map((file, n) => html`
                            <div key=${n} title=${file.note || file.kind} style=${{
                              display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 5, marginRight: 5,
                              font: '500 10px/1.2 var(--font-sans)', padding: '3px 8px',
                              borderRadius: 'var(--r-pill)', background: t.tintGreen, color: 'var(--success-500)'
                            }}>📎 ${file.name}</div>`)}
                        </div>
                      </div>

                      <div style=${{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        ${task.mine
                          ? html`<${Dot} color=${'var(--blue-600)'} initials="AA" size=${20} />`
                          : html`<${Dot} color=${task.color || 'var(--blue-600)'} initials=${task.initials || '??'} size=${20} />`}
                        <span style=${{ font: '400 11px/1.2 var(--font-brand)', color: t.n6 }}>
                          ${task.mine ? 'Me' : task.owner}
                        </span>
                      </div>

                      <div style=${{ font: '400 11px/1.3 var(--font-brand)', color: t.n6 }}>${task.project}</div>

                      <div style=${{
                        fontFamily: 'var(--font-sans)', fontWeight: 600, fontSize: '9.5px',
                        padding: '4px 7px', borderRadius: 'var(--r-pill)', justifySelf: 'start',
                        whiteSpace: 'nowrap', background: chip.bg, color: chip.fg
                      }}>${done ? 'Done' : task.status}</div>

                      <div style=${{
                        fontSize: 11, fontWeight: 600,
                        color: lateDue && !done ? 'var(--danger-500)' : t.n6
                      }}>${dueLabel(task)}</div>

                      <div style=${{ justifySelf: 'end' }}>
                        <${GhostButton} t=${t}
                          onClick=${e => { e.stopPropagation(); actions.openTaskForm(task.id); }}>Edit</${GhostButton}>
                      </div>
                    </${Row}>`;
                })}
            </div>
          </div>
          <${FootNote} t=${t}>
            Click a row to mark it done, or Edit to change the owner and deadline.
            ${' ' + doneCount + ' of ' + tasks.length + ' complete across both boards.'}
          </${FootNote}>
        </div>`}

      ${state.taskTab === 'archive' && html`
        <div>
          <div style=${{
            padding: '14px 20px', background: t.panel, borderBottom: '1px solid ' + t.border,
            font: '400 11.5px/1.5 var(--font-brand)', color: t.n6, maxWidth: 760
          }}>
            Everything closed or removed, grouped by the week it left the board.
            Restore puts an item back on the live list with its owner intact.
          </div>

          ${weeks.length === 0
            ? html`<${FootNote} t=${t}>The archive is empty.</${FootNote}>`
            : weeks.map(w => html`
              <div key=${w.week}>
                <div style=${{
                  display: 'flex', alignItems: 'baseline', gap: 8, padding: '11px 20px',
                  background: t.tableHead, borderBottom: '1px solid ' + t.border
                }}>
                  <div style=${{ font: '600 12px/1.2 var(--font-brand)' }}>${w.week}</div>
                  <div style=${{ font: '400 10.5px/1.2 var(--font-brand)', color: t.n45 }}>
                    ${w.rows.length} item${w.rows.length === 1 ? '' : 's'}
                  </div>
                </div>
                <div class="of-scroll">
                  <div style=${{ minWidth: 700 }}>
                    ${w.rows.map(r => html`
                      <${Row} key=${r.id} t=${t} cols=${ARCHIVE_COLS}>
                        <div style=${{ font: '500 12px/1.35 var(--font-brand)' }}>${r.name}</div>
                        <div style=${{ font: '400 11px/1.3 var(--font-brand)', color: t.n6 }}>${r.owner}</div>
                        <div style=${{ font: '400 11px/1.3 var(--font-brand)', color: t.n6 }}>${r.project}</div>
                        <div style=${{
                          font: '600 11px/1.3 var(--font-brand)',
                          color: /removed/i.test(r.how) ? 'var(--danger-500)' : 'var(--success-500)'
                        }}>${r.how} · ${r.closed}</div>
                        <div style=${{ justifySelf: 'end' }}>
                          <${GhostButton} t=${t} onClick=${() => actions.restoreTask(r.id)}>Restore</${GhostButton}>
                        </div>
                      </${Row}>`)}
                  </div>
                </div>
              </div>`)}
        </div>`}
    </div>`;
}
