
const crypto = require('crypto');

function validateToken(req, res, next) {
  const sent = Buffer.from(String((req.body && req.body._csrf) || ''));
  const expected = Buffer.from(req.session.csrfToken || '');

  if (
    sent.length !== expected.length ||
    !crypto.timingSafeEqual(sent, expected)
  ) {
    return res.status(403).render('error', {
      status: 403,
      message: 'Invalid or missing CSRF token.'
    });
  }

  next();
}

function csrf(req, res, next) {
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  }

  res.locals.csrfToken = req.session.csrfToken;

  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    // Multipart forms are checked after Multer parses their fields.
    if (req.is('multipart/form-data')) {
      return next();
    }

    return validateToken(req, res, next);
  }

  next();
}

csrf.validateToken = validateToken;

module.exports = csrf;

