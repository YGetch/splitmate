const db = require('../db');

exports.requireLogin = (req, res, next) => {
  if (!req.session.user) return res.redirect('/login');
  next();
};

// Use after requireLogin on routes with :id (group id). Sets req.group and req.membership.
exports.loadMembership = (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return next('route');
  const group = db.prepare('SELECT * FROM groups WHERE id = ?').get(id);
  if (!group) return res.status(404).render('error', { status: 404, message: 'Group not found.' });
  const membership = db
    .prepare('SELECT role FROM group_members WHERE group_id = ? AND user_id = ?')
    .get(id, req.session.user.id);
  if (!membership) return res.status(403).render('error', { status: 403, message: 'You are not a member of this group.' });
  req.group = group;
  req.membership = membership;
  next();
};

// Use after loadMembership.
exports.requireCreator = (req, res, next) => {
  if (req.membership.role !== 'creator') {
    return res.status(403).render('error', { status: 403, message: 'Only the group creator can do this.' });
  }
  next();
};
