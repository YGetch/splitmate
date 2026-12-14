const express = require('express');

const router = express.Router();
const THEMES = ['light', 'dark', 'auto'];

router.post('/preferences/theme', (req, res) => {
  const theme = THEMES.includes(req.body.theme) ? req.body.theme : 'auto';
  res.cookie('theme', theme, { maxAge: 365 * 24 * 60 * 60 * 1000, httpOnly: true, sameSite: 'lax', path: '/' });

  // go back to the page the user came from (only the path, so it can never redirect to another site)
  let target = '/';
  try {
    const u = new URL(req.get('referer') || '');
    target = u.pathname + u.search;
  } catch (e) { /* no referer */ }
  if (!target.startsWith('/') || target.startsWith('//')) target = '/';
  res.redirect(target);
});

module.exports = router;
