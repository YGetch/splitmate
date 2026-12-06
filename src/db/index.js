const path = require('path');
const Database = require('better-sqlite3');

const dbFile = path.resolve(process.env.DATABASE_PATH || path.join(__dirname, '../../database/splitmate.sqlite'));
const db = new Database(dbFile);
db.pragma('foreign_keys = ON');

module.exports = db;
