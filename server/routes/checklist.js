const express = require("express");
const { requireAuth } = require("./auth");
const db = require("../db");
const { v4: uuidv4 } = require("uuid");

const router = express.Router();
router.use(requireAuth);

// GET /api/checklist — active items only by default
router.get("/", (req, res) => {
  try {
    // ?is_active=true → filter active only; no param → all items
    const filterActive = req.query.is_active === "true";
    let sql = "SELECT * FROM checklist_items WHERE user_id = ?";
    const params = [req.userId];
    if (filterActive) {
      sql += " AND is_active = 1";
    }
    sql += " ORDER BY sort_order ASC";
    const items = db.prepare(sql).all(...params);
    res.json({ data: items });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/checklist
router.post("/", (req, res) => {
  try {
    const id = uuidv4();
    const now = new Date().toISOString();
    const { label, sort_order } = req.body;
    db.prepare(
      "INSERT INTO checklist_items (id, user_id, label, sort_order, created_at) VALUES (?, ?, ?, ?, ?)"
    ).run(id, req.userId, label, sort_order || 0, now);
    const item = db.prepare("SELECT * FROM checklist_items WHERE id = ?").get(id);
    res.json({ data: item });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/checklist/:id
router.put("/:id", (req, res) => {
  try {
    const { label, sort_order, is_active } = req.body;
    const fields = [];
    const params = [];
    if (label !== undefined) { fields.push("label = ?"); params.push(label); }
    if (sort_order !== undefined) { fields.push("sort_order = ?"); params.push(sort_order); }
    if (is_active !== undefined) { fields.push("is_active = ?"); params.push(is_active ? 1 : 0); }
    if (!fields.length) return res.json({ success: true });

    params.push(req.params.id, req.userId);
    db.prepare(`UPDATE checklist_items SET ${fields.join(", ")} WHERE id = ? AND user_id = ?`).run(...params);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/checklist/:id
router.delete("/:id", (req, res) => {
  try {
    db.prepare("DELETE FROM checklist_items WHERE id = ? AND user_id = ?").run(req.params.id, req.userId);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/checklist/logs
router.post("/logs", (req, res) => {
  try {
    const id = uuidv4();
    const now = new Date().toISOString();
    const { trade_id, completed_items, all_checked } = req.body;
    db.prepare(
      `INSERT INTO checklist_logs (id, user_id, trade_id, completed_items, all_checked, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(id, req.userId, trade_id || null, JSON.stringify(completed_items || []), all_checked ? 1 : 0, now);
    const log = db.prepare("SELECT * FROM checklist_logs WHERE id = ?").get(id);
    res.json({ data: log });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
