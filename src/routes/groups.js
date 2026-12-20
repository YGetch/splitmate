const express = require('express');
const db = require('../db');
const {
  requireLogin,
  loadMembership,
  requireCreator
} = require('../middleware/auth');

const router = express.Router();
const CURRENCIES = ['EUR', 'USD', 'GBP'];

function validate(body) {
  const values = {
    title: (body.title || '').trim(),
    description: (body.description || '').trim(),
    currency: body.currency || 'EUR',
  };

  const errors = {};

  if (!values.title) {
    errors.title = 'Title is required.';
  } else if (values.title.length > 100) {
    errors.title = 'Title must be at most 100 characters.';
  }

  if (values.description.length > 500) {
    errors.description = 'Description must be at most 500 characters.';
  }

  if (!CURRENCIES.includes(values.currency)) {
    errors.currency = 'Choose a valid currency.';
  }

  return { values, errors };
}

// READ: list of my groups
router.get('/groups', requireLogin, (req, res) => {
  const groups = db.prepare(`
    SELECT g.id, g.title, g.description, g.currency, gm.role,
           (SELECT COUNT(*) FROM group_members
            WHERE group_id = g.id) AS members
    FROM groups g
    JOIN group_members gm ON gm.group_id = g.id
    WHERE gm.user_id = ?
    ORDER BY g.created_at DESC, g.id DESC
  `).all(req.session.user.id);

  res.render('groups/list', { groups });
});

// CREATE: new group form
router.get('/groups/new', requireLogin, (req, res) => {
  res.render('groups/form', {
    mode: 'new',
    action: '/groups',
    errors: {},
    values: {
      title: '',
      description: '',
      currency: 'EUR'
    },
    currencies: CURRENCIES,
  });
});

// CREATE: save group
router.post('/groups', requireLogin, (req, res) => {
  const { values, errors } = validate(req.body);

  if (Object.keys(errors).length) {
    return res.status(400).render('groups/form', {
      mode: 'new',
      action: '/groups',
      errors,
      values,
      currencies: CURRENCIES
    });
  }

  const id = db.transaction(() => {
    const gid = db.prepare(`
      INSERT INTO groups (title, description, currency, created_by)
      VALUES (?, ?, ?, ?)
    `).run(
      values.title,
      values.description || null,
      values.currency,
      req.session.user.id
    ).lastInsertRowid;

    db.prepare(`
      INSERT INTO group_members (group_id, user_id, role)
      VALUES (?, ?, 'creator')
    `).run(gid, req.session.user.id);

    const addCat = db.prepare(
      'INSERT INTO categories (group_id, name) VALUES (?, ?)'
    );

    ['Housing', 'Food', 'Transport'].forEach(name => {
      addCat.run(gid, name);
    });

    return gid;
  })();

  res.redirect('/groups/' + id);
});

// READ: one group with members, categories and filtered expenses
router.get('/groups/:id', requireLogin, loadMembership, (req, res) => {

  const members = db.prepare(`
    SELECT u.id, u.name, gm.role
    FROM group_members gm
    JOIN users u ON u.id = gm.user_id
    WHERE gm.group_id = ?
    ORDER BY gm.role, u.name
  `).all(req.group.id);

  const categories = db.prepare(`
    SELECT id, name
    FROM categories
    WHERE group_id = ?
    ORDER BY name
  `).all(req.group.id);

  const filters = {
    categoryId: req.query.categoryId || '',
    payerId: req.query.payerId || '',
    dateFrom: req.query.dateFrom || '',
    dateTo: req.query.dateTo || ''
  };

  let sql = `
    SELECT e.id, e.title, e.amount_cents, e.expense_date,
           c.name AS category, u.name AS payer
    FROM expenses e
    JOIN categories c ON c.id = e.category_id
    JOIN users u ON u.id = e.paid_by
    WHERE e.group_id = ?
  `;

  const params = [req.group.id];

  if (/^\d+$/.test(filters.categoryId)) {
    sql += ' AND e.category_id = ?';
    params.push(Number(filters.categoryId));
  }

  if (/^\d+$/.test(filters.payerId)) {
    sql += ' AND e.paid_by = ?';
    params.push(Number(filters.payerId));
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(filters.dateFrom)) {
    sql += ' AND e.expense_date >= ?';
    params.push(filters.dateFrom);
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(filters.dateTo)) {
    sql += ' AND e.expense_date <= ?';
    params.push(filters.dateTo);
  }

  sql += ' ORDER BY e.expense_date DESC, e.id DESC';

  const expenses = db.prepare(sql).all(...params);
    // GROUP STATISTICS
  const stats = db.prepare(`
    SELECT
      COUNT(*) AS expense_count,
      COALESCE(SUM(amount_cents), 0) AS total_cents,
      COALESCE(AVG(amount_cents), 0) AS average_cents
    FROM expenses
    WHERE group_id = ?
  `).get(req.group.id);

  // TOTALS BY CATEGORY
  const categoryStats = db.prepare(`
    SELECT
      c.name,
      COUNT(e.id) AS expense_count,
      COALESCE(SUM(e.amount_cents), 0) AS total_cents
    FROM categories c
    LEFT JOIN expenses e
      ON e.category_id = c.id AND e.group_id = c.group_id
    WHERE c.group_id = ?
    GROUP BY c.id, c.name
    ORDER BY total_cents DESC
  `).all(req.group.id);

res.render('groups/show', {
  group: req.group,
  role: req.membership.role,
  members,
  expenses,
  categories,
  filters,
  stats,
  categoryStats
});
});
// PRINTABLE REPORT
router.get(
  '/groups/:id/report',
  requireLogin,
  loadMembership,
  (req, res) => {

    // All expenses in the group
    const expenses = db.prepare(`
      SELECT
        e.id,
        e.title,
        e.amount_cents,
        e.expense_date,
        c.name AS category,
        u.name AS payer
      FROM expenses e
      JOIN categories c ON c.id = e.category_id
      JOIN users u ON u.id = e.paid_by
      WHERE e.group_id = ?
      ORDER BY e.expense_date DESC, e.id DESC
    `).all(req.group.id);

    // General statistics
    const stats = db.prepare(`
      SELECT
        COUNT(*) AS expense_count,
        COALESCE(SUM(amount_cents), 0) AS total_cents,
        COALESCE(AVG(amount_cents), 0) AS average_cents
      FROM expenses
      WHERE group_id = ?
    `).get(req.group.id);

    // Statistics by category
    const categoryStats = db.prepare(`
      SELECT
        c.name,
        COUNT(e.id) AS expense_count,
        COALESCE(SUM(e.amount_cents), 0) AS total_cents,
        COALESCE(AVG(e.amount_cents), 0) AS average_cents
      FROM categories c
      LEFT JOIN expenses e
        ON e.category_id = c.id
        AND e.group_id = c.group_id
      WHERE c.group_id = ?
      GROUP BY c.id, c.name
      ORDER BY total_cents DESC
    `).all(req.group.id);

    res.render('groups/report', {
      group: req.group,
      expenses,
      stats,
      categoryStats
    });
  }
);
// PRINTABLE REPORT
router.get(
  '/groups/:id/report',
  requireLogin,
  loadMembership,
  (req, res) => {

    const expenses = db.prepare(`
      SELECT
        e.id,
        e.title,
        e.amount_cents,
        e.expense_date,
        c.name AS category,
        u.name AS payer
      FROM expenses e
      JOIN categories c ON c.id = e.category_id
      JOIN users u ON u.id = e.paid_by
      WHERE e.group_id = ?
      ORDER BY e.expense_date DESC, e.id DESC
    `).all(req.group.id);

    const stats = db.prepare(`
      SELECT
        COUNT(*) AS expense_count,
        COALESCE(SUM(amount_cents), 0) AS total_cents,
        COALESCE(AVG(amount_cents), 0) AS average_cents
      FROM expenses
      WHERE group_id = ?
    `).get(req.group.id);

    const categoryStats = db.prepare(`
      SELECT
        c.name,
        COUNT(e.id) AS expense_count,
        COALESCE(SUM(e.amount_cents), 0) AS total_cents,
        COALESCE(AVG(e.amount_cents), 0) AS average_cents
      FROM categories c
      LEFT JOIN expenses e
        ON e.category_id = c.id
        AND e.group_id = c.group_id
      WHERE c.group_id = ?
      GROUP BY c.id, c.name
      ORDER BY total_cents DESC
    `).all(req.group.id);

    res.render('groups/report', {
      group: req.group,
      expenses,
      stats,
      categoryStats
    });
  }
);
// CATEGORY MANAGEMENT (creator only)

// READ: show categories
router.get(
  '/groups/:id/categories',
  requireLogin,
  loadMembership,
  requireCreator,
  (req, res) => {
    const categories = db.prepare(`
      SELECT c.id, c.name, COUNT(e.id) AS expense_count
      FROM categories c
      LEFT JOIN expenses e ON e.category_id = c.id
      WHERE c.group_id = ?
      GROUP BY c.id, c.name
      ORDER BY c.name
    `).all(req.group.id);

    res.render('groups/categories', {
      group: req.group,
      categories,
      error: null
    });
  }
);

// CREATE: add category
router.post(
  '/groups/:id/categories',
  requireLogin,
  loadMembership,
  requireCreator,
  (req, res) => {
    const name = (req.body.name || '').trim();

    const getCategories = () => db.prepare(`
      SELECT c.id, c.name, COUNT(e.id) AS expense_count
      FROM categories c
      LEFT JOIN expenses e ON e.category_id = c.id
      WHERE c.group_id = ?
      GROUP BY c.id, c.name
      ORDER BY c.name
    `).all(req.group.id);

    if (!name || name.length > 50) {
      return res.status(400).render('groups/categories', {
        group: req.group,
        categories: getCategories(),
        error: 'Category name must contain 1–50 characters.'
      });
    }

    try {
      db.prepare(`
        INSERT INTO categories (group_id, name)
        VALUES (?, ?)
      `).run(req.group.id, name);
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        return res.status(400).render('groups/categories', {
          group: req.group,
          categories: getCategories(),
          error: 'A category with this name already exists.'
        });
      }

      throw error;
    }

    res.redirect(`/groups/${req.group.id}/categories`);
  }
);

// DELETE: category
router.post(
  '/groups/:id/categories/:categoryId/delete',
  requireLogin,
  loadMembership,
  requireCreator,
  (req, res) => {
    const categoryId = Number(req.params.categoryId);

    if (!Number.isSafeInteger(categoryId) || categoryId <= 0) {
      return res.status(404).render('error', {
        status: 404,
        message: 'Category not found.'
      });
    }

    try {
      const result = db.prepare(`
        DELETE FROM categories
        WHERE id = ? AND group_id = ?
      `).run(categoryId, req.group.id);

      if (result.changes === 0) {
        return res.status(404).render('error', {
          status: 404,
          message: 'Category not found.'
        });
      }
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
        const categories = db.prepare(`
          SELECT c.id, c.name, COUNT(e.id) AS expense_count
          FROM categories c
          LEFT JOIN expenses e ON e.category_id = c.id
          WHERE c.group_id = ?
          GROUP BY c.id, c.name
          ORDER BY c.name
        `).all(req.group.id);

        return res.status(400).render('groups/categories', {
          group: req.group,
          categories,
          error: 'This category cannot be deleted because it is used by existing expenses.'
        });
      }

      throw error;
    }

    res.redirect(`/groups/${req.group.id}/categories`);
  }
);

// UPDATE: edit group (creator only)
router.get(
  '/groups/:id/edit',
  requireLogin,
  loadMembership,
  requireCreator,
  (req, res) => {
    res.render('groups/form', {
      mode: 'edit',
      action: `/groups/${req.group.id}/edit`,
      errors: {},
      currencies: CURRENCIES,
      values: {
        title: req.group.title,
        description: req.group.description || '',
        currency: req.group.currency
      },
    });
  }
);

router.post(
  '/groups/:id/edit',
  requireLogin,
  loadMembership,
  requireCreator,
  (req, res) => {
    const { values, errors } = validate(req.body);

    if (Object.keys(errors).length) {
      return res.status(400).render('groups/form', {
        mode: 'edit',
        action: `/groups/${req.group.id}/edit`,
        errors,
        values,
        currencies: CURRENCIES,
      });
    }

    db.prepare(`
      UPDATE groups
      SET title = ?, description = ?, currency = ?
      WHERE id = ?
    `).run(
      values.title,
      values.description || null,
      values.currency,
      req.group.id
    );

    res.redirect('/groups/' + req.group.id);
  }
);

// DELETE: group confirmation page
router.get(
  '/groups/:id/delete',
  requireLogin,
  loadMembership,
  requireCreator,
  (req, res) => {
    res.render('groups/delete', { group: req.group });
  }
);

// DELETE: group
router.post(
  '/groups/:id/delete',
  requireLogin,
  loadMembership,
  requireCreator,
  (req, res) => {
    db.prepare('DELETE FROM groups WHERE id = ?').run(req.group.id);
    res.redirect('/groups');
  }
);

module.exports = router;
