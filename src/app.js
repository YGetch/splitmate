const path = require('path');
const express = require('express');
const session = require('express-session');

const app = express();

app.disable('x-powered-by');
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Parse form data
app.use(express.urlencoded({ extended: false }));

// Log incoming requests
app.use((req, res, next) => {
  console.log('REQUEST RECEIVED:', req.method, req.originalUrl);
  next();
});

// Serve static files
app.use(express.static(path.join(__dirname, '../public')));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret-change-me',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 8
  },
}));

// CSRF protection
app.use(require('./middleware/csrf'));

// Make current user available in EJS views
app.use((req, res, next) => {
  res.locals.user = res.locals.currentUser = req.session.user || null;
  next();
});

// Theme middleware
app.use(require('./middleware/theme'));

// Routes
app.get('/', (req, res) => res.render('home'));

app.use(require('./routes/auth'));
app.use(require('./routes/groups'));
app.use(require('./routes/members'));
app.use(require('./routes/balance'));
app.use(require('./routes/preferences'));
app.use(require('./routes/expenses'));

// 404 handler
app.use((req, res) => {
  res.status(404).render('error', {
    status: 404,
    message: 'Page not found.'
  });
});

// Error handler
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('error', {
    status: 500,
    message: 'Something went wrong.'
  });
});

// Start server
const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log(`SplitMate running on http://localhost:${port}`);
});
