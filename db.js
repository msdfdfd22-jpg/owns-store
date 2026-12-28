const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

const dbPath = path.resolve(process.env.DATABASE_PATH || './data/owns.sqlite');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL COLLATE NOCASE UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  discord_id TEXT NOT NULL,
  discord_username TEXT NOT NULL,
  full_name TEXT NOT NULL,
  plan_name TEXT NOT NULL,
  duration_days INTEGER NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  amount REAL NOT NULL,
  receipt_path TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  license_key TEXT,
  download_url TEXT,
  youtube_url TEXT,
  created_at TEXT NOT NULL,
  expires_at TEXT
);
CREATE TABLE IF NOT EXISTS product_updates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_name TEXT NOT NULL,
  description TEXT NOT NULL,
  mention_everyone INTEGER NOT NULL DEFAULT 0,
  webhook_sent INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL
);
`);

// Add columns used by the current version when opening an older OWNS database.
const existing = new Set(db.prepare('PRAGMA table_info(orders)').all().map(c => c.name));
const additions = {
  discord_id: "TEXT NOT NULL DEFAULT 'legacy'",
  discord_username: "TEXT NOT NULL DEFAULT 'legacy'",
  full_name: "TEXT NOT NULL DEFAULT 'Customer'",
  plan_name: "TEXT NOT NULL DEFAULT 'Unknown'",
  duration_days: 'INTEGER NOT NULL DEFAULT 1',
  quantity: 'INTEGER NOT NULL DEFAULT 1',
  amount: 'REAL NOT NULL DEFAULT 0',
  receipt_path: 'TEXT',
  status: "TEXT NOT NULL DEFAULT 'pending'",
  license_key: 'TEXT',
  download_url: 'TEXT',
  youtube_url: 'TEXT',
  created_at: "TEXT NOT NULL DEFAULT ''",
  expires_at: 'TEXT'
};
for (const [name, definition] of Object.entries(additions)) {
  if (!existing.has(name)) db.exec(`ALTER TABLE orders ADD COLUMN ${name} ${definition}`);
}

module.exports = db;
