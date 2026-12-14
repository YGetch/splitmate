// Pure function: turns net balances (in cents) into the shortest simple list of payments.
// net_cents > 0: the member should receive money; net_cents < 0: the member owes money.
function settle(members) {
  const byAmountThenName = (a, b) => b.left - a.left || a.name.localeCompare(b.name);
  const creditors = members.filter((m) => m.net_cents > 0).map((m) => ({ name: m.name, left: m.net_cents })).sort(byAmountThenName);
  const debtors = members.filter((m) => m.net_cents < 0).map((m) => ({ name: m.name, left: -m.net_cents })).sort(byAmountThenName);

  const transfers = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(debtors[i].left, creditors[j].left);
    transfers.push({ from: debtors[i].name, to: creditors[j].name, amount_cents: amount });
    debtors[i].left -= amount;
    creditors[j].left -= amount;
    if (debtors[i].left === 0) i++;
    if (creditors[j].left === 0) j++;
  }
  return transfers;
}

module.exports = { settle };
