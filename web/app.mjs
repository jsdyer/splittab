import { cents, settle, validDraft } from './model.mjs';
import { action, changed, el, localDraft, money, tag } from './ui.mjs';

const draft = localDraft('splittab', {people:[], expenses:[]}, validDraft);
let editIndex = null;

function expenseFields(payer = draft.people[0], participants = draft.people) {
  el('payer').replaceChildren(...draft.people.map(p => new Option(p, p)));
  if (payer) el('payer').value = payer;
  el('participants').replaceChildren(...draft.people.map(name => {
    const label = tag('label'), check = tag('input');
    check.type = 'checkbox'; check.checked = participants.includes(name); check.value = name;
    check.addEventListener('change', () => {
      for (const input of el('participants').querySelectorAll('input')) input.setCustomValidity('');
    });
    label.append(check, ' ' + name);
    return label;
  }));
  el('expense-fields').disabled = draft.people.length < 2;
  el('instruction').textContent = draft.people.length < 2 ? 'Add at least two people to enter your first expense.' : 'Choose who paid and tick just the people sharing this cost.';
}
function clearForm() {
  editIndex = null;
  el('expense-form').reset();
  for (const id of ['name','amount']) el(id).setCustomValidity('');
  expenseFields();
  el('form-title').textContent = 'Add an expense';
  el('add').textContent = 'Add expense';
  el('cancel').hidden = true;
}
function edit(i) {
  const e = draft.expenses[i];
  clearForm();
  editIndex = i;
  el('name').value = e.name; el('amount').value = e.amount;
  expenseFields(e.payer, e.participants);
  el('form-title').textContent = 'Edit expense'; el('add').textContent = 'Update expense'; el('cancel').hidden = false;
  el('name').focus();
}
function render() {
  el('people').replaceChildren(...draft.people.map(person => {
    const li = tag('li', undefined, 'entry');
    li.append(tag('strong', person));
    if (!draft.expenses.some(e => e.payer === person || e.participants.includes(person))) {
      li.append(action('Remove', () => {
        draft.people.splice(draft.people.indexOf(person), 1);
        clearForm(); changed(); render();
      }));
    }
    return li;
  }));
  el('records').replaceChildren(...draft.expenses.map((e, i) => {
    const li = tag('li', undefined, 'entry'), text = tag('div'), buttons = tag('div', undefined, 'actions');
    text.append(tag('strong', e.name + ' · ' + money(cents(e.amount))),
      tag('span', e.payer + ' paid · Shared by ' + e.participants.join(', '), 'detail'));
    buttons.append(action('Edit', () => edit(i)), action('Remove', () => {
      draft.expenses.splice(i, 1); clearForm(); changed(); render();
    }));
    li.append(text, buttons);
    return li;
  }));
  const result = settle(draft);
  el('total').textContent = money(result.total);
  el('balances').replaceChildren(...result.balances.map(a => {
    const li = tag('li');
    const status = a.balance === 0 ? 'settled' : a.balance > 0 ? 'gets back ' + money(a.balance) : 'owes ' + money(-a.balance);
    li.append(tag('strong', a.name + ' · ' + status), tag('span', 'Paid ' + money(a.paid) + ' · Share ' + money(a.share), 'detail'));
    return li;
  }));
  el('transfers').replaceChildren(...result.transfers.map(t => tag('li', t.from + ' pays ' + t.to + ' ' + money(t.amount))));
  el('summary').textContent = !draft.expenses.length ? 'Transfers appear after you add an expense.'
    : result.transfers.length ? 'These transfers settle all recorded expenses.' : 'Everyone has paid their share.';
}
el('person-form').addEventListener('submit', event => {
  event.preventDefault();
  const input = el('person'), name = input.value.trim();
  if (!name || draft.people.some(p => p.toLowerCase() === name.toLowerCase())) {
    input.setCustomValidity(name ? 'Use a distinct name for each person.' : 'Enter a name.');
    input.reportValidity(); return;
  }
  const payer = el('payer').value;
  const priorParticipants = Array.from(el('participants').querySelectorAll('input:checked'), n => n.value);
  draft.people.push(name); input.value = '';
  expenseFields(payer || draft.people[0], editIndex === null ? [...priorParticipants, name] : priorParticipants);
  changed(); render(); input.focus();
});
el('expense-form').addEventListener('submit', event => {
  event.preventDefault();
  const amount = el('amount').value.trim(), name = el('name').value.trim();
  if (!name) { el('name').setCustomValidity('Enter an expense description.'); el('name').reportValidity(); return; }
  try { cents(amount); } catch (error) { el('amount').setCustomValidity(error.message); el('amount').reportValidity(); return; }
  const checks = Array.from(el('participants').querySelectorAll('input'));
  const participants = checks.filter(c => c.checked).map(c => c.value);
  if (!participants.length) { checks[0].setCustomValidity('Choose at least one participant.'); checks[0].reportValidity(); return; }
  const entry = {name, amount, payer:el('payer').value, participants};
  if (editIndex === null) draft.expenses.push(entry); else draft.expenses[editIndex] = entry;
  clearForm(); changed(); render(); el('name').focus();
});
for (const id of ['person','name','amount']) el(id).addEventListener('input', () => el(id).setCustomValidity(''));
el('cancel').addEventListener('click', clearForm);
expenseFields(); render();
