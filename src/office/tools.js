/* What the assistant is allowed to do, and what happens when it asks.

   The product's rule is that the assistant never acts on its own — it proposes,
   you confirm. So a tool call does not run when the model emits it: it becomes a
   card in the rail with "Do it" and "No thanks", exactly like the inbox asks.

   Nothing client-facing is exposed. The assistant cannot send a proposal, a
   report or an email; those stay on the buttons a person has to press. */

import { OWNER_OPTIONS, DUE_OPTIONS, SERVICE_OPTIONS, PKG_OPTIONS, TERM_OPTIONS } from './data.js';
import { allTasks, isTaskDone, allClients } from './model.js';

export const TOOLS = [
  {
    type: 'function',
    function: {
      name: 'create_task',
      description: 'Put a piece of work on the board and assign it to someone.',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'What needs doing, in a few words' },
          owner: { type: 'string', enum: OWNER_OPTIONS.concat(['Me']), description: 'Who owns it. "Me" means Abdul Ahad.' },
          project: { type: 'string', description: 'The client or project it belongs to' },
          due: { type: 'string', description: 'Deadline, e.g. Today, Tomorrow, Fri 8 Aug' },
          priority: { type: 'string', enum: ['Now', 'Normal', 'Late'] }
        },
        required: ['name', 'owner']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'complete_task',
      description: 'Tick an existing task off as done. Match it by name.',
      parameters: {
        type: 'object',
        properties: { name: { type: 'string', description: 'Enough of the task name to identify it' } },
        required: ['name']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'book_call',
      description: 'Put a call with a client in the calendar.',
      parameters: {
        type: 'object',
        properties: {
          client: { type: 'string', description: 'The client to call' },
          when: { type: 'string', description: 'e.g. Today · 16:00, Tomorrow · 09:30' },
          purpose: { type: 'string', description: 'What the call is for' }
        },
        required: ['client']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'create_client',
      description: 'Add a new client, with a retainer and a month-one project per service.',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          contact: { type: 'string', description: 'Main contact name' },
          services: { type: 'array', items: { type: 'string', enum: SERVICE_OPTIONS } },
          pkg: { type: 'string', enum: PKG_OPTIONS },
          term: { type: 'string', enum: TERM_OPTIONS },
          manager: { type: 'string', description: 'Project manager' }
        },
        required: ['name']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'create_lead',
      description: 'Add a lead to the lead inbox.',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          services: { type: 'array', items: { type: 'string', enum: SERVICE_OPTIONS } }
        },
        required: ['name']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'log_note',
      description: 'Write a line to the activity trail. Use for decisions and outcomes worth keeping.',
      parameters: {
        type: 'object',
        properties: { text: { type: 'string' } },
        required: ['text']
      }
    }
  }
];

/* --------------------------------------------------------------- proposals */

const list = (v) => Array.isArray(v) ? v.filter(Boolean).join(', ') : (v || '');

/** One line describing what the assistant wants to do, for the confirm card. */
export function describeTool(name, args) {
  const a = args || {};
  switch (name) {
    case 'create_task':
      return {
        title: 'Add a task',
        body: '“' + (a.name || '—') + '” for ' + (a.owner || 'nobody') +
          (a.project ? ' on ' + a.project : '') + (a.due ? ', due ' + a.due : '') + '.',
        yes: 'Add it'
      };
    case 'complete_task':
      return { title: 'Tick a task off', body: '“' + (a.name || '—') + '” would be marked done.', yes: 'Mark done' };
    case 'book_call':
      return {
        title: 'Book a call',
        body: (a.client || 'a client') + (a.when ? ' — ' + a.when : '') +
          (a.purpose ? ', about ' + a.purpose.toLowerCase() : '') + '.',
        yes: 'Book it'
      };
    case 'create_client':
      return {
        title: 'Add a client',
        body: (a.name || '—') + (a.services ? ' — ' + list(a.services) : '') +
          (a.pkg ? ' on ' + a.pkg : '') + (a.term ? ', ' + a.term.toLowerCase() : '') +
          '. This also creates the retainer and a month-one project per service.',
        yes: 'Create it'
      };
    case 'create_lead':
      return { title: 'Add a lead', body: (a.name || '—') + (a.services ? ' — ' + list(a.services) : '') + '.', yes: 'Add it' };
    case 'log_note':
      return { title: 'Note it in the trail', body: '“' + (a.text || '—') + '”', yes: 'Log it' };
    default:
      return { title: name, body: JSON.stringify(a), yes: 'Do it' };
  }
}

/* --------------------------------------------------------------- execution */

/** Loosely find a live task by name — the model rarely quotes it exactly. */
function findTask(state, needle) {
  const q = String(needle || '').toLowerCase().trim();
  if (!q) return null;
  const open = allTasks(state).filter(x => !isTaskDone(state, x));
  return open.find(x => x.name.toLowerCase() === q)
    || open.find(x => x.name.toLowerCase().indexOf(q) !== -1)
    || open.find(x => q.indexOf(x.name.toLowerCase()) !== -1)
    || open.map(x => ({
      x,
      score: q.split(/\s+/).filter(w => w.length > 3 && x.name.toLowerCase().indexOf(w) !== -1).length
    })).sort((a, b) => b.score - a.score).filter(r => r.score > 0).map(r => r.x)[0]
    || null;
}

/** Resolve a client name the model typed onto one we actually hold. */
function findClient(state, needle) {
  const q = String(needle || '').toLowerCase().trim();
  const rows = allClients(state);
  return rows.find(c => c.name.toLowerCase() === q)
    || rows.find(c => c.name.toLowerCase().indexOf(q) !== -1)
    || null;
}

/**
 * Run a confirmed tool call. Returns a short sentence for the chat, or throws
 * with a readable reason if it cannot be done.
 */
export function runTool(actions, state, name, args) {
  const a = args || {};

  switch (name) {
    case 'create_task': {
      if (!a.name) throw new Error('No task name was given.');
      const mine = /^me$/i.test(a.owner || '') || (a.owner || '') === 'Abdul Ahad';
      actions.addTaskDirect({
        name: a.name,
        mine,
        owner: mine ? '' : (a.owner || 'Ahmed'),
        project: a.project || 'Unassigned',
        due: a.due || 'This week',
        pri: a.priority || 'Normal'
      });
      return 'Added “' + a.name + '” for ' + (mine ? 'you' : a.owner) + '.';
    }

    case 'complete_task': {
      const task = findTask(state, a.name);
      if (!task) throw new Error('No open task matches “' + (a.name || '') + '”.');
      actions.toggleTask(task.id);
      return 'Ticked off “' + task.name + '”.';
    }

    case 'book_call': {
      const client = findClient(state, a.client);
      if (!client) throw new Error('“' + (a.client || '') + '” is not a client on the books.');
      actions.bookCallDirect({
        client: client.name,
        slot: a.when || 'Tomorrow · 09:30',
        purpose: a.purpose || 'Monthly review'
      });
      return 'Booked ' + client.name + ' for ' + (a.when || 'tomorrow 09:30') + '.';
    }

    case 'create_client': {
      if (!a.name) throw new Error('No client name was given.');
      if (findClient(state, a.name)) throw new Error(a.name + ' is already a client.');
      actions.createEntityDirect({
        kind: 'client',
        name: a.name,
        contact: a.contact || '',
        services: (a.services || []).filter(s => SERVICE_OPTIONS.indexOf(s) !== -1),
        pkg: PKG_OPTIONS.indexOf(a.pkg) !== -1 ? a.pkg : '$400 / month',
        term: TERM_OPTIONS.indexOf(a.term) !== -1 ? a.term : '3 months upfront',
        owner: OWNER_OPTIONS.indexOf(a.manager) !== -1 ? a.manager : 'Hamza'
      });
      return 'Created ' + a.name + '.';
    }

    case 'create_lead': {
      if (!a.name) throw new Error('No lead name was given.');
      actions.createEntityDirect({
        kind: 'lead',
        name: a.name,
        contact: '',
        services: (a.services || []).filter(s => SERVICE_OPTIONS.indexOf(s) !== -1),
        pkg: '$400 / month',
        term: '3 months upfront',
        owner: 'Abdul Ahad'
      });
      return 'Added ' + a.name + ' to the lead inbox.';
    }

    case 'log_note': {
      if (!a.text) throw new Error('Nothing to log.');
      actions.logIt(a.text);
      return 'Logged it.';
    }

    default:
      throw new Error('The assistant asked for something this app cannot do (' + name + ').');
  }
}
