const express = require("express");
const cors = require("cors");
const auth = require("./routes/auth");
const trades = require("./routes/trades");
const plans = require("./routes/plans");
const discipline = require("./routes/discipline");
const checklist = require("./routes/checklist");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Routes
app.use("/api/auth", auth.router);
app.use("/api/trades", trades);
app.use("/api/plans", plans);
app.use("/api/discipline", discipline);
app.use("/api/checklist", checklist);

// Health check
app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
  console.log(`Database: tradecoach.db`);
});
