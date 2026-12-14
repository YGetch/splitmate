const express = require('express');
const { requireLogin, loadMembership } = require('../middleware/auth');
const { getBalances } = require('../services/balance');

const router = express.Router();

router.get('/groups/:id/balance', requireLogin, loadMembership, (req, res) => {
  const { members, transfers } = getBalances(req.group.id);
  res.render('groups/balance', { group: req.group, members, transfers });
});

module.exports = router;
