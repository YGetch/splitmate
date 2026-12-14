const path = require('path');
const express = require('express');
const session = require('express-session');

const app = express();
app.disable('x-powered-by');
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: false }));
app.use((req, res, next) => {
  console.log('REQUEST RECEIVED:', req.method, req.originalUrl);
  next();
});
app.use(express.static(path.join(__dirname, '../public')));
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret-change-me',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 8 },
}));
app.use(require('./middleware/csrf'));
app.use((req, res, next) => {
  res.locals.user = res.locals.currentUser = req.session.user || null;
  next();
  app.use((req, res, next) => {
  console.log('INCOMING REQUEST:', req.method, req.originalUrl);
  next();
});
});

app.get('/', (req, res) => res.render('home'));
app.use(require('./middleware/theme'));
app.use(require('./routes/auth'));
app.use(require('./routes/groups'));
app.use(require('./routes/members'));
app.use(require('./routes/balance'));
app.use(require('./routes/preferences'));
app.use(require('./routes/expenses'));

app.use((req, res) => res.status(404).render('error', { status: 404, message: 'Page not found.' }));
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('error', { status: 500, message: 'Something went wrong.' });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`SplitMate running on http://localhost:${port}`));
