const Database = require("better-sqlite3");
const path = require("path");

const DB_PATH = path.join(__dirname, "..", "tradecoach.db");
const db = new Database(DB_PATH);

// Enable WAL mode for better concurrent performance
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// ─── Schema ─────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS trades (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    symbol TEXT NOT NULL,
    name TEXT NOT NULL,
    direction TEXT NOT NULL CHECK(direction IN ('long','short')),
    entry_price REAL NOT NULL,
    quantity REAL NOT NULL DEFAULT 1,
    exit_price REAL,
    status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','closed')),
    closed_at TEXT,
    opened_at TEXT NOT NULL DEFAULT (datetime('now')),
    pnl REAL,
    pnl_percent REAL,
    r_multiple REAL,
    commission REAL,
    slippage REAL,
    confidence_score INTEGER,
    fomo_score INTEGER,
    decision_logic TEXT,
    notes TEXT,
    plan_id TEXT REFERENCES trade_plans(id),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS trade_plans (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    symbol TEXT NOT NULL,
    name TEXT NOT NULL,
    direction TEXT NOT NULL CHECK(direction IN ('long','short')),
    planned_entry REAL NOT NULL,
    stop_loss REAL NOT NULL,
    take_profit REAL,
    position_size REAL,
    rationale TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','executed','skipped','expired')),
    plan_date TEXT NOT NULL DEFAULT (date('now')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS discipline_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    trade_id TEXT REFERENCES trades(id),
    violation_type TEXT NOT NULL,
    severity TEXT NOT NULL CHECK(severity IN ('low','medium','high')),
    penalty_points INTEGER NOT NULL DEFAULT 0,
    description TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS checklist_items (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    label TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS checklist_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    trade_id TEXT REFERENCES trades(id),
    completed_items TEXT NOT NULL DEFAULT '[]',
    all_checked INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
  CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

  CREATE INDEX IF NOT EXISTS idx_trades_user ON trades(user_id);
  CREATE INDEX IF NOT EXISTS idx_trades_status ON trades(status);
  CREATE INDEX IF NOT EXISTS idx_trades_opened ON trades(opened_at);
  CREATE INDEX IF NOT EXISTS idx_trades_closed ON trades(closed_at);
  CREATE INDEX IF NOT EXISTS idx_plans_user ON trade_plans(user_id);
  CREATE INDEX IF NOT EXISTS idx_plans_symbol_dir ON trade_plans(user_id, symbol, direction);
  CREATE INDEX IF NOT EXISTS idx_discipline_user ON discipline_logs(user_id);
  CREATE INDEX IF NOT EXISTS idx_checklist_user ON checklist_items(user_id);
`);

// Clean up expired sessions every hour
function cleanupExpiredSessions() {
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(Math.floor(Date.now() / 1000));
}
setInterval(cleanupExpiredSessions, 60 * 60 * 1000);
cleanupExpiredSessions();

module.exports = db;
