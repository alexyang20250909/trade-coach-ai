const express = require("express");
const { requireAuth } = require("./auth");
const db = require("../db");

const router = express.Router();
router.use(requireAuth);

// GET /api/trades — list trades
router.get("/", (req, res) => {
  try {
    const { limit = 20, status, orderBy = "opened_at", order = "DESC", gte_opened } = req.query;

    let sql = "SELECT * FROM trades WHERE user_id = ?";
    const params = [req.userId];

    if (status) {
      sql += " AND status = ?";
      params.push(status);
    }
    if (gte_opened) {
      sql += " AND opened_at >= ?";
      params.push(gte_opened);
    }

    const allowedOrderBy = ["opened_at", "closed_at", "created_at"];
    const col = allowedOrderBy.includes(orderBy) ? orderBy : "opened_at";
    const dir = order.toUpperCase() === "ASC" ? "ASC" : "DESC";
    sql += ` ORDER BY ${col} ${dir} LIMIT ?`;
    params.push(Number(limit));

    const trades = db.prepare(sql).all(...params);
    res.json({ data: trades });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/trades/stats — aggregate stats
router.get("/stats", (req, res) => {
  try {
    const trades = db
      .prepare(
        `SELECT pnl, pnl_percent, r_multiple, opened_at FROM trades
         WHERE user_id = ? AND status = 'closed'`
      )
      .all(req.userId);

    if (!trades.length) return res.json({ data: null });

    const totalPnl = trades.reduce((s, t) => s + (t.pnl || 0), 0);
    const wins = trades.filter((t) => (t.pnl || 0) > 0).length;
    const winRate = (wins / trades.length) * 100;
    const avgR = trades.reduce((s, t) => s + (t.r_multiple || 0), 0) / trades.length;

    res.json({ data: { totalPnl, winRate, avgR, totalTrades: trades.length, wins } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/trades/analytics — full analytics
router.get("/analytics", (req, res) => {
  try {
    const trades = db
      .prepare(
        `SELECT * FROM trades WHERE user_id = ? AND status = 'closed'
         ORDER BY closed_at ASC`
      )
      .all(req.userId);

    res.json({ data: trades });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/trades
router.post("/", (req, res) => {
  try {
    const { v4: uuidv4 } = require("uuid");
    const id = uuidv4();
    const now = new Date().toISOString();
    const { user_id, ...rest } = req.body;

    db.prepare(
      `INSERT INTO trades (id, user_id, symbol, name, direction, entry_price, quantity,
       exit_price, status, closed_at, opened_at, pnl, pnl_percent, r_multiple,
       commission, slippage, confidence_score, fomo_score, decision_logic, notes,
       plan_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id, req.userId,
      rest.symbol, rest.name, rest.direction, rest.entry_price, rest.quantity,
      rest.exit_price || null, rest.status || "open", rest.closed_at || null,
      rest.opened_at || now, rest.pnl || null, rest.pnl_percent || null,
      rest.r_multiple || null, rest.commission || null, rest.slippage || null,
      rest.confidence_score || null, rest.fomo_score || null,
      rest.decision_logic || null, rest.notes || null, rest.plan_id || null,
      now, now
    );

    const trade = db.prepare("SELECT * FROM trades WHERE id = ?").get(id);
    res.json({ data: trade });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/trades/:id
router.put("/:id", (req, res) => {
  try {
    const now = new Date().toISOString();
    const trade = db.prepare("SELECT * FROM trades WHERE id = ? AND user_id = ?").get(
      req.params.id, req.userId
    );
    if (!trade) return res.status(404).json({ error: "交易不存在" });

    const updates = req.body;
    const fields = [];
    const params = [];

    const allowed = [
      "symbol", "name", "direction", "entry_price", "quantity", "exit_price",
      "status", "closed_at", "pnl", "pnl_percent", "r_multiple",
      "commission", "slippage", "confidence_score", "fomo_score",
      "decision_logic", "notes", "plan_id",
    ];
    for (const key of allowed) {
      if (key in updates) {
        fields.push(`${key} = ?`);
        params.push(updates[key]);
      }
    }
    fields.push("updated_at = ?");
    params.push(now);
    params.push(req.params.id, req.userId);

    db.prepare(`UPDATE trades SET ${fields.join(", ")} WHERE id = ? AND user_id = ?`).run(...params);

    const updated = db.prepare("SELECT * FROM trades WHERE id = ?").get(req.params.id);
    res.json({ data: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/trades/:id
router.delete("/:id", (req, res) => {
  try {
    db.prepare("DELETE FROM trades WHERE id = ? AND user_id = ?").run(req.params.id, req.userId);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
