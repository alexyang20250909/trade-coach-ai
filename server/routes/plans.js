const express = require("express");
const { requireAuth } = require("./auth");
const db = require("../db");
const { v4: uuidv4 } = require("uuid");

const router = express.Router();
router.use(requireAuth);

// GET /api/plans
router.get("/", (req, res) => {
  try {
    const { limit = 20, symbol, direction, status } = req.query;
    let sql = "SELECT * FROM trade_plans WHERE user_id = ?";
    const params = [req.userId];

    if (symbol) { sql += " AND symbol = ?"; params.push(symbol); }
    if (direction) { sql += " AND direction = ?"; params.push(direction); }
    if (status) {
      const statuses = status.split(",");
      sql += ` AND status IN (${statuses.map(() => "?").join(",")})`;
      params.push(...statuses);
    }

    sql += " ORDER BY plan_date DESC LIMIT ?";
    params.push(Number(limit));

    const plans = db.prepare(sql).all(...params);
    res.json({ data: plans });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/plans
router.post("/", (req, res) => {
  try {
    const id = uuidv4();
    const now = new Date().toISOString();
    const { symbol, name, direction, planned_entry, stop_loss, take_profit, position_size, rationale } = req.body;

    db.prepare(
      `INSERT INTO trade_plans (id, user_id, symbol, name, direction, planned_entry, stop_loss,
       take_profit, position_size, rationale, plan_date, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, date('now'), ?, ?)`
    ).run(id, req.userId, symbol, name, direction, planned_entry, stop_loss,
      take_profit || null, position_size || null, rationale || null, now, now);

    const plan = db.prepare("SELECT * FROM trade_plans WHERE id = ?").get(id);
    res.json({ data: plan });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/plans/:id
router.put("/:id", (req, res) => {
  try {
    const now = new Date().toISOString();
    const plan = db.prepare("SELECT * FROM trade_plans WHERE id = ? AND user_id = ?").get(
      req.params.id, req.userId
    );
    if (!plan) return res.status(404).json({ error: "计划不存在" });

    const updates = req.body;
    const fields = [];
    const params = [];
    const allowed = ["status"];
    for (const key of allowed) {
      if (key in updates) { fields.push(`${key} = ?`); params.push(updates[key]); }
    }
    if (!fields.length) return res.json({ data: plan });

    fields.push("updated_at = ?");
    params.push(now);
    params.push(req.params.id, req.userId);

    db.prepare(`UPDATE trade_plans SET ${fields.join(", ")} WHERE id = ? AND user_id = ?`).run(...params);
    const updated = db.prepare("SELECT * FROM trade_plans WHERE id = ?").get(req.params.id);
    res.json({ data: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/plans/:id
router.delete("/:id", (req, res) => {
  try {
    db.prepare("DELETE FROM trade_plans WHERE id = ? AND user_id = ?").run(req.params.id, req.userId);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
