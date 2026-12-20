const express = require('express');
const path = require('path');
const db = require('../db');
const { requireLogin, loadMembership } = require('../middleware/auth');
const upload = require('../middleware/upload');
const validateCsrf = require('../middleware/csrf').validateToken;

const router = express.Router();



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
function renderForm(req, res, values, errors, status = 200, options = {}) {
  const { members, categories } = getFormData(req.group.id);

  return res.status(status).render('expenses/form', {
    group: req.group,
    members,
    categories,
    values,
    errors,
    action: options.action || `/groups/${req.group.id}/expenses`,
    formTitle: options.formTitle || 'Add Expense',
    submitLabel: options.submitLabel || 'Save Expense',
    csrfToken: res.locals.csrfToken,
  });
}

  // Handle receipt uploads and return validation errors with HTTP 400 instead of 500.
function handleReceiptUpload(mode) {
  return (req, res, next) => {
    upload.single('receipt')(req, res, (err) => {
      if (!err) return next();

      const isUploadValidationError =
        err.name === 'MulterError' ||
        err.message === 'Only JPG, PNG and WebP files are allowed.';

      if (!isUploadValidationError) {
        return next(err);
      }

      const message =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Receipt file must be 5 MB or smaller.'
          : err.message || 'Invalid receipt file.';

      const body = req.body || {};

      if (mode === 'edit') {
        const expenseId = Number(req.params.expenseId);

        if (!Number.isSafeInteger(expenseId) || expenseId <= 0) {
          return res.status(404).render('error', {
            status: 404,
            message: 'Expense not found.',
          });
        }

        const expense = db.prepare(`
          SELECT *
          FROM expenses
          WHERE id = ? AND group_id = ?
        `).get(expenseId, req.group.id);

        if (!expense) {
          return res.status(404).render('error', {
            status: 404,
            message: 'Expense not found.',
          });
        }

        const shares = db.prepare(`
          SELECT user_id
          FROM expense_shares
          WHERE expense_id = ?
        `).all(expenseId);

        const values = {
          title: body.title !== undefined ? String(body.title).trim() : expense.title,
          amount: body.amount !== undefined
            ? String(body.amount).trim()
            : (expense.amount_cents / 100).toFixed(2),
          expense_date: body.expense_date !== undefined
            ? String(body.expense_date).trim()
            : expense.expense_date,
          category_id: body.category_id !== undefined
            ? String(body.category_id).trim()
            : String(expense.category_id),
          paid_by: body.paid_by !== undefined
            ? String(body.paid_by).trim()
            : String(expense.paid_by),
          participants: body.participants !== undefined
            ? (Array.isArray(body.participants)
              ? body.participants.map(String)
              : [String(body.participants)])
            : shares.map((share) => String(share.user_id)),
          notes: body.notes !== undefined
            ? String(body.notes).trim()
            : (expense.notes || ''),
          receipt_path: expense.receipt_path || '',
        };

        return renderForm(req, res, values, { receipt: message }, 400, {
          action: `/groups/${req.group.id}/expenses/${expenseId}/edit`,
          formTitle: 'Edit Expense',
          submitLabel: 'Save Changes',
        });
      }

      const values = {
        title: String(body.title || '').trim(),
        amount: String(body.amount || '').trim(),
        expense_date:
          String(body.expense_date || '').trim() ||
          new Date().toISOString().slice(0, 10),
        category_id: String(body.category_id || '').trim(),
        paid_by: String(body.paid_by || '').trim(),
        participants: Array.isArray(body.participants)
          ? body.participants.map(String)
          : body.participants
            ? [String(body.participants)]
            : [],
        notes: String(body.notes || '').trim(),
        receipt_path: '',
      };

      return renderForm(req, res, values, { receipt: message }, 400);
    });
  };
}

// GET: show the new expense form.
router.get(
  '/groups/:id/expenses/new',
  requireLogin,
  loadMembership,
  (req, res) => {
    const { members } = getFormData(req.group.id);

    return renderForm(req, res, {
      title: '',
      amount: '',
      expense_date: new Date().toISOString().slice(0, 10),
      category_id: '',
      paid_by: '',
      participants: members.map((member) => String(member.user_id)),
      notes: '',
      receipt_path: '',
    }, {});
  }
);
// GET: display an expense receipt securely.
router.get(
  '/groups/:id/expenses/:expenseId/receipt',
  requireLogin,
  loadMembership,
  (req, res) => {
    const expenseId = Number(req.params.expenseId);

    if (!Number.isSafeInteger(expenseId) || expenseId <= 0) {
      return res.status(404).render('error', {
        status: 404,
        message: 'Receipt not found.'
      });
    }

    const expense = db.prepare(`
      SELECT receipt_path
      FROM expenses
      WHERE id = ? AND group_id = ?
    `).get(expenseId, req.group.id);

    if (!expense || !expense.receipt_path) {
      return res.status(404).render('error', {
        status: 404,
        message: 'Receipt not found.'
      });
    }

    const filename = path.basename(expense.receipt_path);
    const receiptFile = path.join(__dirname, '../../uploads', filename);

    return res.sendFile(receiptFile, (error) => {
      if (error && !res.headersSent) {
        return res.status(404).render('error', {
          status: 404,
          message: 'Receipt file not found.'
        });
      }
    });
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

    return res.render('expenses/show', {
      group: req.group,
      expense,
      shares,
      csrfToken: res.locals.csrfToken,
    });
  }
);

// GET: show the edit expense form.
router.get(
  '/groups/:id/expenses/:expenseId/edit',
  requireLogin,
  loadMembership,
  (req, res) => {
    const expenseId = Number(req.params.expenseId);

    const expense = db.prepare(`
      SELECT *
      FROM expenses
      WHERE id = ? AND group_id = ?
    `).get(expenseId, req.group.id);

    if (!expense) {
      return res.status(404).render('error', {
        status: 404,
        message: 'Expense not found.',
      });
    }

    const shares = db.prepare(`
      SELECT user_id
      FROM expense_shares
      WHERE expense_id = ?
    `).all(expenseId);

    const values = {
      title: expense.title,
      amount: (expense.amount_cents / 100).toFixed(2),
      expense_date: expense.expense_date,
      category_id: String(expense.category_id),
      paid_by: String(expense.paid_by),
      participants: shares.map((share) => String(share.user_id)),
      notes: expense.notes || '',
      receipt_path: expense.receipt_path || '',
    };

    return renderForm(req, res, values, {}, 200, {
      action: `/groups/${req.group.id}/expenses/${expenseId}/edit`,
      formTitle: 'Edit Expense',
      submitLabel: 'Save Changes',
    });
  }
);

// POST: validate and update an existing expense.
router.post(
  '/groups/:id/expenses/:expenseId/edit',
  requireLogin,
  loadMembership,
  handleReceiptUpload('edit'),
  validateCsrf,
  (req, res) => {
    const expenseId = Number(req.params.expenseId);

    const expense = db.prepare(`
      SELECT *
      FROM expenses
      WHERE id = ? AND group_id = ?
    `).get(expenseId, req.group.id);

    if (!expense) {
      return res.status(404).render('error', {
        status: 404,
        message: 'Expense not found.',
      });
    }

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
      receipt_path: expense.receipt_path || '',
    };

    // Keep the old receipt if no new file was uploaded.
    const receiptPath = req.file
      ? req.file.filename
      : expense.receipt_path;

    const errors = {};

    if (!values.title) {
      errors.title = 'Title is required.';
    } else if (values.title.length > 100) {
      errors.title = 'Title must be at most 100 characters.';
    }

    const amountCents = toCents(values.amount);

    if (amountCents === null || amountCents <= 0) {
      errors.amount = 'Enter a valid amount greater than zero.';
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
      errors.participants = 'Only group members can share the expense.';
    } else if (
      new Set(values.participants).size !== values.participants.length
    ) {
      errors.participants = 'A participant cannot be selected more than once.';
    }

    if (values.notes.length > 500) {
      errors.notes = 'Note must be at most 500 characters.';
    }

    if (Object.keys(errors).length) {
      return renderForm(req, res, values, errors, 400, {
        action: `/groups/${req.group.id}/expenses/${expenseId}/edit`,
        formTitle: 'Edit Expense',
        submitLabel: 'Save Changes',
      });
    }

    // Split cents evenly between participants.
    const shares = values.participants.map(() =>
      Math.floor(amountCents / values.participants.length)
    );

    const remainder = amountCents % values.participants.length;

    for (let i = 0; i < remainder; i += 1) {
      shares[i] += 1;
    }

    // Update expense and shares in one transaction.
    const updateExpense = db.transaction(() => {
      db.prepare(`
        UPDATE expenses
        SET category_id = ?,
            paid_by = ?,
            title = ?,
            amount_cents = ?,
            expense_date = ?,
            notes = ?,
            receipt_path = ?
        WHERE id = ? AND group_id = ?
      `).run(
        Number(values.category_id),
        Number(values.paid_by),
        values.title,
        amountCents,
        values.expense_date,
        values.notes || null,
        receiptPath,
        expenseId,
        req.group.id
      );

      db.prepare(`
        DELETE FROM expense_shares
        WHERE expense_id = ?
      `).run(expenseId);

      const addShare = db.prepare(`
        INSERT INTO expense_shares (expense_id, user_id, share_cents)
        VALUES (?, ?, ?)
      `);

      values.participants.forEach((userId, index) => {
        addShare.run(
          expenseId,
          Number(userId),
          shares[index]
        );
      });
    });

    updateExpense();

    return res.redirect(
      `/groups/${req.group.id}/expenses/${expenseId}`
    );
  }
);

// POST: delete an expense.
router.post(
  '/groups/:id/expenses/:expenseId/delete',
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

    const result = db.prepare(`
      DELETE FROM expenses
      WHERE id = ? AND group_id = ?
    `).run(expenseId, req.group.id);

    if (result.changes === 0) {
      return res.status(404).render('error', {
        status: 404,
        message: 'Expense not found.',
      });
    }

    return res.redirect(`/groups/${req.group.id}`);
  }
);

// POST: validate and create an expense.
router.post(
  '/groups/:id/expenses',
  requireLogin,
  loadMembership,
  handleReceiptUpload('create'),
  validateCsrf,
  (req, res) => {
    const { members, categories } = getFormData(req.group.id);

    const memberIds = new Set(
      members.map((member) => String(member.user_id))
    );

    const values = {
      receipt_path: '',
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

    // Save the uploaded receipt filename (if any).
    const receiptPath = req.file ? req.file.filename : null;

    // Save expense and shares in one transaction.
    const createExpense = db.transaction(() => {
      const result = db.prepare(`
        INSERT INTO expenses
          (group_id, category_id, paid_by, title, amount_cents,
           expense_date, notes, receipt_path)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        req.group.id,
        Number(values.category_id),
        Number(values.paid_by),
        values.title,
        amountCents,
        values.expense_date,
        values.notes || null,
        receiptPath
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

    return res.redirect(`/groups/${req.group.id}`);
  }
);



module.exports = router;
