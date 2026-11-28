import { presets } from './presets.mjs';

export const el = id => document.getElementById(id);
export function tag(type, text, className) {
  const node = document.createElement(type);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
export function action(text, handler) {
  const button = tag('button', text, 'secondary');
  button.type = 'button';
  button.addEventListener('click', handler);
  return button;
}
export const money = value => new Intl.NumberFormat('en-CA', {style: 'currency', currency: 'CAD'}).format(value / 100);

export function localDraft(toolId, empty, valid) {
  const key = 'coolcode:' + toolId + ':draft:v1';
  let stored = null;
  let message = 'Your entries stay in this tab until you choose to save.';
  try {
    const encoded = localStorage.getItem(key);
    if (encoded !== null) {
      const draft = JSON.parse(encoded);
      if (!valid(draft)) throw new Error('Unknown format');
      stored = draft;
      message = 'Opened the copy saved in this browser.';
    }
  } catch {
    message = 'Could not load a saved copy. You can still use this tab.';
  }
  const slug = new URLSearchParams(location.search).get('example');
  const example = Object.hasOwn(presets, slug) ? presets[slug] : null;
  if (example) {
    el('example').textContent = 'Working example · ' + example.title;
    el('example').hidden = false;
  }
  el('storage-status').textContent = example ? 'Example loaded. Save explicitly to keep your changes.' : message;
  const state = structuredClone(example?.state ?? stored ?? empty);

  el('save').addEventListener('click', () => {
    try {
      const prior = localStorage.getItem(key);
      const encoded = JSON.stringify(state);
      if (prior && prior !== encoded && !confirm('Replace the saved copy in this browser with these entries?')) return;
      localStorage.setItem(key, encoded);
      el('storage-status').textContent = 'Saved in this browser. Save again after making changes.';
    } catch { el('storage-status').textContent = 'Browser storage is unavailable. Keep this tab open to continue.'; }
  });
  el('forget').addEventListener('click', () => {
    try {
      if (localStorage.getItem(key) !== null && !confirm('Delete the saved copy? This tab stays open with your current entries.')) return;
      localStorage.removeItem(key);
      el('storage-status').textContent = 'Saved copy deleted. Close or reload this tab to clear its entries.';
    } catch { el('storage-status').textContent = 'Could not remove the saved copy. Check browser storage settings.'; }
  });
  return state;
}
export function changed() {
  el('storage-status').textContent = 'Changes are in this tab. Choose Save to keep a copy on this device.';
}
