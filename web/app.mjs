import { cents, settle, validDraft, namesToAdd } from './model.mjs?v=diner';
import { action, changed, el, localDraft, money, tag } from './ui.mjs';

const draft = localDraft('splittab', {people:[], expenses:[]}, validDraft);
let editIndex = null;

function checkedNames() {
  return Array.from(el('participants').querySelectorAll('input:checked'), input => input.value);
}

// Use the same whole-cent allocation as the receipt, without touching any recorded expense.
function previewShares() {
  const amount = el('amount').value.trim();
  const participants = checkedNames();
  const shares = el('shares');
  el('preview').hidden = true;
  shares.replaceChildren();
  if (!participants.length || el('expense-fields').disabled) return;
  try { cents(amount); } catch { return; }
  const expense = {amount, payer:el('payer').value, participants};
  const result = settle({people:draft.people, expenses:[expense]});
  for (const account of result.balances) {
    if (!participants.includes(account.name)) continue;
    const li = tag('li');
    li.append(tag('span', account.name), tag('strong', money(account.share)));
    shares.append(li);
  }
  el('preview').hidden = false;
}
function expenseFields(payer = draft.people[0], participants = draft.people) {
  el('payer').replaceChildren(...draft.people.map(p => new Option(p, p)));
  if (payer) el('payer').value = payer;
  el('participants').replaceChildren(...draft.people.map(name => {
    const label = tag('label'), check = tag('input');
    check.type = 'checkbox'; check.checked = participants.includes(name); check.value = name;
    check.addEventListener('change', () => {
      for (const input of el('participants').querySelectorAll('input')) input.setCustomValidity('');
    });
    label.append(check, tag('span', name));
    return label;
  }));
  el('expense-fields').disabled = draft.people.length < 2;
  previewShares();
  el('instruction').textContent = draft.people.length < 2 ? 'Add at least two people to enter your first expense.' : 'Choose who paid and tick just the people sharing this cost.';
}
// A handoff is an unrecorded amount. Leave the active group and saved copy alone.
function prepareTotal() {
  const example = location.hash === '#bc-example';
  if (location.search || (!example && location.hash !== '#from-sales-tax')) return;
  const note = el('tax-note');
  note.hidden = false;
  try {
    let amount = '112.00';
    if (!example) {
      const key = 'coolcode:salestax:split';
      const item = JSON.parse(sessionStorage.getItem(key));
      sessionStorage.removeItem(key);
      if (!Number.isSafeInteger(item?.expires) || item.expires < Date.now()) throw Error();
      amount = item.amount;
    }
    const value = cents(amount);
    el('amount').value = amount;
    note.textContent = (example ? 'BC example · ' : 'From Sales Tax · ') + money(value) +
      ' including tax. Review Total paid and add any tip before you add the expense.';
  } catch {
    note.textContent = 'The total is unavailable. Enter it in Total paid or reopen the calculator.';
  }
}
function clearForm() {
  el('tax-note').hidden = true;
  editIndex = null;
  el('back').textContent = 'Add another expense';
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
  el('back').textContent = 'Return to expense';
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
      const remove = action('Remove', () => {
        draft.people.splice(draft.people.indexOf(person), 1);
        const payer = draft.people.includes(el('payer').value) ? el('payer').value : draft.people[0];
        expenseFields(payer, checkedNames());
        changed(); render();
        el('person').setCustomValidity('');
        el('many').setCustomValidity('');
      });
      remove.setAttribute('aria-label', 'Remove ' + person);
      li.append(remove);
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
  const count = draft.expenses.length;
  el('tally').textContent = draft.people.length + (draft.people.length === 1 ? ' person' : ' people') +
    ' · ' + count + (count === 1 ? ' expense' : ' expenses');
  el('balance-title').hidden = !count;
  el('balances').hidden = !count;
  el('review').hidden = el('back').hidden = !count;
  el('review').textContent = 'See tab · ' + money(result.total);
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
el('mode').addEventListener('click', () => {
  const multiple = el('many').disabled;
  el('single-label').hidden = el('person').disabled = multiple;
  el('many-label').hidden = el('many').disabled = !multiple;
  el('mode').textContent = multiple ? 'One at a time' : 'Add several';
  el('join').textContent = multiple ? 'Add group' : 'Add person';
  el(multiple ? 'many' : 'person').focus();
});
el('person-form').addEventListener('submit', event => {
  event.preventDefault();
  const multiple = el('person').disabled;
  const input = el(multiple ? 'many' : 'person');
  let names;
  try { names = namesToAdd(draft.people, input.value, multiple); }
  catch (error) { input.setCustomValidity(error.message); input.reportValidity(); return; }
  const payer = el('payer').value;
  const priorParticipants = checkedNames();
  draft.people = draft.people.concat(names);
  input.value = '';
  expenseFields(payer || draft.people[0], editIndex === null ? priorParticipants.concat(names) : priorParticipants);
  changed(); render();
  if (multiple && !el('expense-fields').disabled) el('name').focus();
  else input.focus();
});
el('expense-form').addEventListener('submit', event => {
  event.preventDefault();
  const amount = el('amount').value.trim(), name = el('name').value.trim();
  if (!name) { el('name').setCustomValidity('Enter an expense description.'); el('name').reportValidity(); return; }
  try { cents(amount); } catch (error) { el('amount').setCustomValidity(error.message); el('amount').reportValidity(); return; }
  const checks = Array.from(el('participants').querySelectorAll('input'));
  const participants = checkedNames();
  if (!participants.length) { checks[0].setCustomValidity('Choose at least one participant.'); checks[0].reportValidity(); return; }
  const entry = {name, amount, payer:el('payer').value, participants};
  if (editIndex === null) draft.expenses.push(entry); else draft.expenses[editIndex] = entry;
  clearForm(); changed(); render(); el('name').focus();
});
el('amount').addEventListener('input', () => {
  el('tax-note').hidden = true;
  previewShares();
});
el('participants').addEventListener('change', previewShares);
el('review').addEventListener('click', () => {
  el('receipt').focus({preventScroll:true});
  el('receipt').scrollIntoView({block:'start'});
});
el('back').addEventListener('click', () => el('name').focus());
for (const id of ['person','many','name','amount']) el(id).addEventListener('input', () => el(id).setCustomValidity(''));
el('cancel').addEventListener('click', clearForm);
prepareTotal();
expenseFields(); render();
