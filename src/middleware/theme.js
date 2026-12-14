// Reads the non-sensitive "theme" preference cookie (light | dark | auto) and exposes it to the views.
const THEMES = ['light', 'dark', 'auto'];

module.exports = function theme(req, res, next) {
  let value = 'auto';
  const match = /(?:^|;\s*)theme=([^;]*)/.exec(req.headers.cookie || '');
  if (match) {
    try { value = decodeURIComponent(match[1]); } catch (e) { value = 'auto'; }
  }
  res.locals.theme = THEMES.includes(value) ? value : 'auto'; // anything unexpected falls back to auto
  next();
};
