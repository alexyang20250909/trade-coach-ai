const express = require("express");
const crypto = require("crypto");
const db = require("../db");

const router = express.Router();

// ─── Helpers ─────────────────────────────────────────
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 32, "sha256").toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const computed = crypto.pbkdf2Sync(password, salt, 100000, 32, "sha256").toString("hex");
  return computed === hash;
}

function generateId() {
  return crypto.randomUUID();
}

function generateToken() {
  return crypto.randomBytes(48).toString("hex");
}

// Token store backed by SQLite — survives server restarts
const SESSION_DAYS = 7;

function createSession(user) {
  const token = generateToken();
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_DAYS * 24 * 60 * 60;
  const now = new Date().toISOString();
  db.prepare("INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)").run(
    token, user.id, expiresAt, now
  );
  return {
    access_token: token,
    refresh_token: generateToken(),
    expires_at: expiresAt,
    user: { id: user.id, email: user.email, created_at: user.created_at },
  };
}

// Auth middleware
function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "未登录" });
  }
  const token = authHeader.slice(7);
  const now = Math.floor(Date.now() / 1000);
  const row = db.prepare("SELECT user_id FROM sessions WHERE token = ? AND expires_at > ?").get(token, now);
  if (!row) {
    return res.status(401).json({ error: "登录已过期" });
  }
  req.userId = row.user_id;
  req.token = token;
  next();
}

// ─── Routes ──────────────────────────────────────────

// POST /api/auth/signup
router.post("/signup", (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "邮箱和密码不能为空" });
    if (password.length < 6) return res.status(400).json({ error: "密码至少6位" });

    const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
    if (existing) return res.status(400).json({ error: "该邮箱已注册" });

    const id = generateId();
    const now = new Date().toISOString();
    db.prepare("INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)").run(
      id, email, hashPassword(password), now
    );

    const user = { id, email, created_at: now };
    const session = createSession(user);
    res.json({ user, session });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/signin
router.post("/signin", (req, res) => {
  try {
    const { email, password } = req.body;
    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: "邮箱或密码错误" });
    }
    const session = createSession(user);
    res.json({ user: { id: user.id, email: user.email, created_at: user.created_at }, session });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/signout
router.post("/signout", requireAuth, (req, res) => {
  db.prepare("DELETE FROM sessions WHERE token = ?").run(req.token);
  res.json({ success: true });
});

// GET /api/auth/me
router.get("/me", requireAuth, (req, res) => {
  const user = db.prepare("SELECT id, email, created_at FROM users WHERE id = ?").get(req.userId);
  if (!user) return res.status(404).json({ error: "用户不存在" });
  res.json({ user });
});

// PUT /api/auth/password
router.put("/password", requireAuth, (req, res) => {
  try {
    const { password } = req.body;
    if (!password || password.length < 6) return res.status(400).json({ error: "密码至少6位" });
    db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hashPassword(password), req.userId);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/reset-password (local: just checks user exists, no email)
router.post("/reset-password", (req, res) => {
  const { email } = req.body;
  const user = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  // Always return success to not reveal whether email exists
  res.json({ success: true });
});

module.exports = { router, requireAuth };
