const db = require('../db');
const { settle } = require('./settle');

// paid = sum of expenses the member paid; owed = sum of the member's shares; net = paid - owed (all in cents)
function getBalances(groupId) {
  const members = db.prepare(`
    SELECT u.id, u.name,
      COALESCE((SELECT SUM(e.amount_cents) FROM expenses e
                WHERE e.group_id = ? AND e.paid_by = u.id), 0) AS paid_cents,
      COALESCE((SELECT SUM(es.share_cents) FROM expense_shares es
                JOIN expenses e ON e.id = es.expense_id
                WHERE e.group_id = ? AND es.user_id = u.id), 0) AS owed_cents
    FROM group_members gm JOIN users u ON u.id = gm.user_id
    WHERE gm.group_id = ?
    ORDER BY u.name`).all(groupId, groupId, groupId);

  members.forEach((m) => { m.net_cents = m.paid_cents - m.owed_cents; });
  return { members, transfers: settle(members) };
}

module.exports = { getBalances };
