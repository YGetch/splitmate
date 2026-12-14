const express = require('express');
const db = require('../db');
const { requireLogin, loadMembership, requireCreator } = require('../middleware/auth');

const router = express.Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const guard = [requireLogin, loadMembership, requireCreator];

function renderPage(req, res, extra = {}) {
  const members = db.prepare(`
    SELECT u.id, u.name, u.email, gm.role
    FROM group_members gm JOIN users u ON u.id = gm.user_id
    WHERE gm.group_id = ? ORDER BY gm.role, u.name`).all(req.group.id);
  res.status(extra.error ? 400 : 200).render('groups/members', {
    group: req.group, members, error: extra.error || null, email: extra.email || '',
  });
}

router.get('/groups/:id/members', ...guard, (req, res) => renderPage(req, res));

// Add a registered user to the group by email
router.post('/groups/:id/members', ...guard, (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return renderPage(req, res, { error: 'Enter a valid email address.', email });
  const user = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (!user) return renderPage(req, res, { error: 'No registered user has this email. Ask the person to register first.', email });
  const already = db.prepare('SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?').get(req.group.id, user.id);
  if (already) return renderPage(req, res, { error: 'This user is already in the group.', email });
  db.prepare("INSERT INTO group_members (group_id, user_id, role) VALUES (?,?, 'member')").run(req.group.id, user.id);
  res.redirect(`/groups/${req.group.id}/members`); // Post/Redirect/Get
});

// Remove a member (not the creator, and not someone who already has expenses or shares)
router.post('/groups/:id/members/:userId/delete', ...guard, (req, res) => {
  const userId = Number(req.params.userId);
  if (!Number.isInteger(userId)) return renderPage(req, res, { error: 'Invalid member.' });
  const member = db.prepare('SELECT role FROM group_members WHERE group_id = ? AND user_id = ?').get(req.group.id, userId);
  if (!member) return renderPage(req, res, { error: 'This user is not a member of the group.' });
  if (member.role === 'creator') return renderPage(req, res, { error: 'The group creator cannot be removed.' });
  const used = db.prepare(`
    SELECT (SELECT COUNT(*) FROM expenses WHERE group_id = ? AND paid_by = ?)
         + (SELECT COUNT(*) FROM expense_shares es JOIN expenses e ON e.id = es.expense_id
            WHERE e.group_id = ? AND es.user_id = ?) AS n`).get(req.group.id, userId, req.group.id, userId);
  if (used.n > 0) return renderPage(req, res, { error: 'This member has expenses or shares in the group and cannot be removed.' });
  db.prepare('DELETE FROM group_members WHERE group_id = ? AND user_id = ?').run(req.group.id, userId);
  res.redirect(`/groups/${req.group.id}/members`);
});

module.exports = router;
