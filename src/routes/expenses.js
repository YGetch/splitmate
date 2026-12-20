const express = require('express');
const db = require('../db');
const { requireLogin, loadMembership } = require('../middleware/auth');

const router = express.Router();

console.log('EXPENSES ROUTES FILE LOADED');

// Convert money to integer cents.
function toCents(value) {
  const match = String(value || '').trim().match(/^(\d+)(?:\.(\d{1,2}))?$/);
  if (!match) return null;

  const euros = Number(match[1]);
  const cents = Number((match[2] || '').padEnd(2, '0'));

  if (!Number.isSafeInteger(euros)) return null;

  const total = euros * 100 + cents;
  return Number.isSafeInteger(total) ? total : null;
}

// Get members and categories belonging to a group.
function getFormData(groupId) {
  const members = db.prepare(`
    SELECT u.id AS user_id, u.name
    FROM group_members gm
    JOIN users u ON u.id = gm.user_id
    WHERE gm.group_id = ?
    ORDER BY u.name
  `).all(groupId);

  const categories = db.prepare(`
    SELECT id, name
    FROM categories
    WHERE group_id = ?
    ORDER BY name
  `).all(groupId);

  return { members, categories };
}

// Render the expense form.
function renderForm(req, res, values, errors, status = 200) {
  const { members, categories } = getFormData(req.group.id);

  return res.status(status).render('expenses/form', {
    group: req.group,
    members,
    categories,
    values,
    errors,
    action: `/groups/${req.group.id}/expenses`,
    csrfToken: res.locals.csrfToken,
  });
}

// GET: show the new expense form.
router.get(
  '/groups/:id/expenses/new',
  (req, res, next) => {
    console.log('ROUTE MATCHED:', req.method, req.originalUrl);
    next();
  },
  requireLogin,
  loadMembership,
  (req, res) => {
    console.log('ADD EXPENSE GET ROUTE HIT');

    const { members } = getFormData(req.group.id);

    renderForm(req, res, {
      title: '',
      amount: '',
      expense_date: new Date().toISOString().slice(0, 10),
      category_id: '',
      paid_by: '',
      participants: members.map((member) => String(member.user_id)),
      notes: '',
    }, {});
  }
);

// GET: show details of one expense.
router.get(
  '/groups/:id/expenses/:expenseId',
  requireLogin,
  loadMembership,
  (req, res) => {
    const expenseId = Number(req.params.expenseId);

    if (!Number.isSafeInteger(expenseId) || expenseId <= 0) {
      return res.status(404).render('error', {
        status: 404,
        message: 'Expense not found.',
      });
    }

    // Find an expense belonging to this group.
    const expense = db.prepare(`
      SELECT
        e.*,
        c.name AS category,
        u.name AS payer
      FROM expenses e
      JOIN categories c ON c.id = e.category_id
      JOIN users u ON u.id = e.paid_by
      WHERE e.id = ? AND e.group_id = ?
    `).get(expenseId, req.group.id);

    if (!expense) {
      return res.status(404).render('error', {
        status: 404,
        message: 'Expense not found.',
      });
    }

    // Get participants and their shares.
    const shares = db.prepare(`
      SELECT
        u.id AS user_id,
        u.name,
        es.share_cents
      FROM expense_shares es
      JOIN users u ON u.id = es.user_id
      WHERE es.expense_id = ?
      ORDER BY u.name
    `).all(expenseId);

    res.render('expenses/show', {
      group: req.group,
      expense,
      shares,
    });
  }
);

// POST: validate and create an expense.
router.post(
  '/groups/:id/expenses',
  requireLogin,
  loadMembership,
  (req, res) => {
    const { members, categories } = getFormData(req.group.id);
    const memberIds = new Set(
      members.map((member) => String(member.user_id))
    );

    const values = {
      title: (req.body.title || '').trim(),
      amount: (req.body.amount || '').trim(),
      expense_date: (req.body.expense_date || '').trim(),
      category_id: (req.body.category_id || '').trim(),
      paid_by: (req.body.paid_by || '').trim(),
      participants: Array.isArray(req.body.participants)
        ? req.body.participants.map(String)
        : req.body.participants
          ? [String(req.body.participants)]
          : [],
      notes: (req.body.notes || '').trim(),
    };

    const errors = {};

    if (!values.title) {
      errors.title = 'Title is required.';
    } else if (values.title.length > 100) {
      errors.title = 'Title must be at most 100 characters.';
    }

    const amountCents = toCents(values.amount);

    if (amountCents === null || amountCents <= 0) {
      errors.amount =
        'Enter an amount greater than zero with up to two decimal places.';
    }

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(values.expense_date) ||
      Number.isNaN(Date.parse(`${values.expense_date}T00:00:00Z`)) ||
      new Date(`${values.expense_date}T00:00:00Z`)
        .toISOString()
        .slice(0, 10) !== values.expense_date
    ) {
      errors.expense_date = 'Enter a valid date.';
    }

    if (
      !categories.some(
        (category) => String(category.id) === values.category_id
      )
    ) {
      errors.category_id = 'Choose a category from this group.';
    }

    if (!memberIds.has(values.paid_by)) {
      errors.paid_by = 'Choose a payer who belongs to this group.';
    }

    if (!values.participants.length) {
      errors.participants = 'Select at least one participant.';
    } else if (
      values.participants.some((id) => !memberIds.has(id))
    ) {
      errors.participants =
        'Only members of this group can share the expense.';
    } else if (
      new Set(values.participants).size !== values.participants.length
    ) {
      errors.participants =
        'A participant cannot be selected more than once.';
    }

    if (values.notes.length > 500) {
      errors.notes = 'Note must be at most 500 characters.';
    }

    if (Object.keys(errors).length) {
      return renderForm(req, res, values, errors, 400);
    }

    // Split cents evenly between participants.
    const shares = values.participants.map(() =>
      Math.floor(amountCents / values.participants.length)
    );

    const remainder = amountCents % values.participants.length;

    for (let i = 0; i < remainder; i += 1) {
      shares[i] += 1;
    }

    // Save expense and shares in one transaction.
    const createExpense = db.transaction(() => {
      const result = db.prepare(`
        INSERT INTO expenses
          (group_id, category_id, paid_by, title, amount_cents, expense_date, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        req.group.id,
        Number(values.category_id),
        Number(values.paid_by),
        values.title,
        amountCents,
        values.expense_date,
        values.notes || null
      );

      const addShare = db.prepare(`
        INSERT INTO expense_shares (expense_id, user_id, share_cents)
        VALUES (?, ?, ?)
      `);

      values.participants.forEach((userId, index) => {
        addShare.run(
          Number(result.lastInsertRowid),
          Number(userId),
          shares[index]
        );
      });
    });

    createExpense();

    res.redirect(`/groups/${req.group.id}`);
  }
);

console.log(
  'REGISTERED EXPENSE ROUTES:',
  router.stack.map((layer) => layer.route && layer.route.path)
);

module.exports = router;

