/* Log what you produced. This is the entry that reaches the client's activity
   sheet and the monthly report, so it is free text, not a status. */

import { html, Button, Chip, T } from '../ui.js';
import { Modal, Field, PillInput } from './Modal.js';

export function LogWork({ state, p, set, onSave }) {
  return html`
    <${Modal}
      title="Log the work you did"
      subtitle=${state.logTarget}
      width=${520}
      onClose=${() => set({ logOpen: false })}
      footer=${html`
        <div style=${{ ...T.note, flex: '1 1 240px' }}>
          This appears in the client's activity sheet and in the monthly report the office sends.
        </div>
        <${Button} variant="primary" size="md" disabled=${!state.logDraft.trim()} onClick=${onSave}>
          Save entry
        </${Button}>`}>

      <${Field} label="What did you produce">
        <${PillInput} big
          value=${state.logDraft}
          onChange=${v => set({ logDraft: v })}
          onKeyDown=${e => { if (e.key === 'Enter') onSave(); }}
          placeholder=${p.placeholder} />
      </${Field}>

      <${Field} label="Quick entries for your role" style=${{ padding: '12px 18px 4px' }}>
        <div style=${{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
          ${p.presets.map(label => html`
            <${Chip} key=${label} onClick=${() => set({ logDraft: label + ' — ' })}>${label}</${Chip}>`)}
        </div>
      </${Field}>
    </${Modal}>`;
}
