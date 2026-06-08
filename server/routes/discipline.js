const express = require("express");
const { requireAuth } = require("./auth");
const db = require("../db");
const { v4: uuidv4 } = require("uuid");

const router = express.Router();
router.use(requireAuth);

// GET /api/discipline
router.get("/", (req, res) => {
  try {
    const { limit = 50 } = req.query;
    const logs = db
      .prepare(
        "SELECT * FROM discipline_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT ?"
      )
      .all(req.userId, Number(limit));
    res.json({ data: logs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/discipline/score
router.get("/score", (req, res) => {
  try {
    const logs = db
      .prepare("SELECT penalty_points, violation_type, severity FROM discipline_logs WHERE user_id = ?")
      .all(req.userId);

    const totalPenalty = logs.reduce((s, l) => s + (l.penalty_points || 0), 0);
    const score = Math.max(0, 100 - totalPenalty);
    const violations = {};
    for (const l of logs) {
      violations[l.violation_type] = (violations[l.violation_type] || 0) + 1;
    }

    res.json({ data: { score, violations, totalLogs: logs.length } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/discipline
router.post("/", (req, res) => {
  try {
    const id = uuidv4();
    const now = new Date().toISOString();
    const { trade_id, violation_type, severity, penalty_points, description } = req.body;

    db.prepare(
      `INSERT INTO discipline_logs (id, user_id, trade_id, violation_type, severity,
       penalty_points, description, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, req.userId, trade_id || null, violation_type, severity, penalty_points || 0, description || null, now);

    const log = db.prepare("SELECT * FROM discipline_logs WHERE id = ?").get(id);
    res.json({ data: log });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
