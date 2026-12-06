// Creates the database from database/schema.sql and adds demo data.
// Run with: npm run db:init   (this DELETES the existing database file)
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');

const dbFile = path.resolve(process.env.DATABASE_PATH || path.join(__dirname, '../../database/splitmate.sqlite'));
fs.mkdirSync(path.dirname(dbFile), { recursive: true });
fs.rmSync(dbFile, { force: true });

const db = require('./index');
db.exec(fs.readFileSync(path.join(__dirname, '../../database/schema.sql'), 'utf8'));

const hash = bcrypt.hashSync('Demo1234!', 12);

db.transaction(() => {
  const addUser = db.prepare('INSERT INTO users (name, email, password_hash) VALUES (?,?,?)');
  const alex = addUser.run('Alex Demo', 'alex@example.com', hash).lastInsertRowid;
  const maria = addUser.run('Maria Demo', 'maria@example.com', hash).lastInsertRowid;
  const john = addUser.run('John Demo', 'john@example.com', hash).lastInsertRowid;

  const gid = db.prepare(
    "INSERT INTO groups (title, description, currency, created_by) VALUES ('FlatMates', 'Shared flat expenses', 'EUR', ?)"
  ).run(alex).lastInsertRowid;

  const addMember = db.prepare('INSERT INTO group_members (group_id, user_id, role) VALUES (?,?,?)');
  addMember.run(gid, alex, 'creator');
  addMember.run(gid, maria, 'member');
  addMember.run(gid, john, 'member');

  const addCat = db.prepare('INSERT INTO categories (group_id, name) VALUES (?,?)');
  const food = addCat.run(gid, 'Food').lastInsertRowid;
  const housing = addCat.run(gid, 'Housing').lastInsertRowid;
  addCat.run(gid, 'Transport');

  const addExp = db.prepare(
    'INSERT INTO expenses (group_id, category_id, paid_by, title, amount_cents, expense_date) VALUES (?,?,?,?,?,?)'
  );
  const addShare = db.prepare('INSERT INTO expense_shares (expense_id, user_id, share_cents) VALUES (?,?,?)');

  const e1 = addExp.run(gid, food, alex, 'Groceries', 4500, '2026-11-24').lastInsertRowid;
  [alex, maria, john].forEach((u) => addShare.run(e1, u, 1500));
  const e2 = addExp.run(gid, housing, maria, 'Internet', 3000, '2026-11-18').lastInsertRowid;
  [alex, maria, john].forEach((u) => addShare.run(e2, u, 1000));
})();

console.log('Database created: ' + dbFile);
console.log('Demo accounts: alex@example.com, maria@example.com, john@example.com (password: Demo1234!)');
