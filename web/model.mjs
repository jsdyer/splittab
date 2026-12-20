export function cents(amount) {
  if (typeof amount !== 'string' || !/^\d{1,7}(\.\d{1,2})?$/.test(amount)) throw Error('Enter an amount from $0.01 to $9,999,999.99 with up to two decimal places.');
  const [whole, fraction = ''] = amount.split('.');
  const value = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (value <= 0) throw Error('Enter an amount greater than zero.');
  return value;
}

export function validDraft(state) {
  if (!state || !Array.isArray(state.people) || !Array.isArray(state.expenses)) return false;
  const {people, expenses} = state;
  if (!people.every(p => typeof p === 'string' && p.trim() === p && p.length > 0 && p.length <= 60)
      || new Set(people.map(p => p.toLowerCase())).size !== people.length) return false;
  try {
    return expenses.every(e => e && typeof e.name === 'string' && e.name.trim() && e.name.length <= 100
      && cents(e.amount) > 0 && people.includes(e.payer) && Array.isArray(e.participants) && e.participants.length
      && new Set(e.participants).size === e.participants.length && e.participants.every(p => people.includes(p)));
  } catch { return false; }
}

// A payer can cover bills for others without taking a share personally.
export function settle({people, expenses}) {
  const accounts = new Map(people.map(name => [name, {name, paid:0, share:0, balance:0}]));
  let total = 0;
  for (const e of expenses) {
    const amount = cents(e.amount);
    total += amount;
    accounts.get(e.payer).paid += amount;
    const participants = people.filter(p => e.participants.includes(p));
    const base = Math.floor(amount / participants.length);
    const remainder = amount % participants.length;
    participants.forEach((name, i) => { accounts.get(name).share += base + Number(i < remainder); });
  }
  const balances = [...accounts.values()];
  for (const a of balances) a.balance = a.paid - a.share;
  const byAmount = (a, b) => b.remaining - a.remaining;
  const group = sign => balances.filter(a => a.balance * sign > 0)
    .map(a => ({name:a.name, remaining:a.balance * sign})).sort(byAmount);
  const debtors = group(-1), creditors = group(1), transfers = [];
  let d = 0, c = 0;
  while (d < debtors.length && c < creditors.length) {
    const from = debtors[d], to = creditors[c];
    const amount = Math.min(from.remaining, to.remaining);
    transfers.push({from:from.name, to:to.name, amount});
    from.remaining -= amount; to.remaining -= amount;
    if (!from.remaining) d++;
    if (!to.remaining) c++;
  }
  return {balances, transfers, total};
}

// Keep single-name entry literal, including commas. Validate a whole group before adding anyone.
export function namesToAdd(existing, input, multiple) {
  const names = (multiple ? input.split(/[,\r\n]/) : [input]).map(n => n.trim()).filter(Boolean);
  if (!names.length) throw Error('Enter a name.');
  const seen = new Set(existing.map(n => n.toLowerCase()));
  for (const name of names) {
    if (name.length > 60) throw Error('Use 60 characters or fewer per name.');
    if (seen.has(name.toLowerCase())) throw Error(name + ' appears twice. Use a distinct name for each person.');
    seen.add(name.toLowerCase());
  }
  return names;
}
