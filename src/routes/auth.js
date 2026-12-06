const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../db');

const router = express.Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DUMMY_HASH = bcrypt.hashSync('dummy-password', 12); // keeps login timing similar for unknown emails

router.get('/register', (req, res) => {
  res.render('register', { values: { name: '', email: '' }, errors: {} });
});

router.post('/register', (req, res) => {
  const name = (req.body.name || '').trim();
  const email = (req.body.email || '').trim().toLowerCase();
  const password = req.body.password || '';
  const confirm = req.body.confirm || '';
  const errors = {};

  if (!name || name.length > 100) errors.name = 'Enter your name (up to 100 characters).';
  if (!EMAIL_RE.test(email) || email.length > 254) errors.email = 'Enter a valid email address.';
  else if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) errors.email = 'This email is already registered.';
  if (password.length < 8 || password.length > 72) errors.password = 'Password must be 8-72 characters long.';
  if (confirm !== password) errors.confirm = 'Passwords do not match.';

  if (Object.keys(errors).length) {
    return res.status(400).render('register', { values: { name, email }, errors });
  }
  db.prepare('INSERT INTO users (name, email, password_hash) VALUES (?,?,?)').run(name, email, bcrypt.hashSync(password, 12));
  res.redirect('/login');
});

router.get('/login', (req, res) => {
  res.render('login', { error: null, email: '' });
});

router.post('/login', (req, res, next) => {
  const email = (req.body.email || '').trim().toLowerCase();
  const password = req.body.password || '';
  const user = db.prepare('SELECT id, name, password_hash FROM users WHERE email = ?').get(email);
  const ok = bcrypt.compareSync(password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !ok) {
    return res.status(401).render('login', { error: 'Invalid email or password.', email });
  }
  req.session.regenerate((err) => { // new session id after login (session fixation protection)
    if (err) return next(err);
    req.session.user = { id: user.id, name: user.name };
    req.session.save((err2) => (err2 ? next(err2) : res.redirect('/groups')));
  });
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    res.redirect('/');
  });
});

module.exports = router;
