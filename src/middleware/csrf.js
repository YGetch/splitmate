const crypto = require('crypto');

// Session-based CSRF token. Every POST form must contain <input type="hidden" name="_csrf" value="<%= csrfToken %>">
module.exports = function csrf(req, res, next) {
  if (!req.session.csrfToken) req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  res.locals.csrfToken = req.session.csrfToken;

  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const sent = Buffer.from(String((req.body && req.body._csrf) || ''));
    const expected = Buffer.from(req.session.csrfToken);
    if (sent.length !== expected.length || !crypto.timingSafeEqual(sent, expected)) {
      return res.status(403).render('error', { status: 403, message: 'Invalid or missing CSRF token.' });
    }
  }
  next();
};
