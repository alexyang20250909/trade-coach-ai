import Dexie, { type Table } from "dexie";
import type {
  UserRow,
  TradeRow,
  TradePlanRow,
  DisciplineLogRow,
  ChecklistItemRow,
  ChecklistLogRow,
  MarketContextRow,
  AISessionRow,
} from "./schema";

class TradeCoachDB extends Dexie {
  users!: Table<UserRow, string>;
  trades!: Table<TradeRow, string>;
  trade_plans!: Table<TradePlanRow, string>;
  discipline_logs!: Table<DisciplineLogRow, string>;
  checklist_items!: Table<ChecklistItemRow, string>;
  checklist_logs!: Table<ChecklistLogRow, string>;
  market_context!: Table<MarketContextRow, string>;
  ai_sessions!: Table<AISessionRow, string>;

  constructor() {
    super("TradeCoachDB");
    this.version(1).stores({
      users: "id, email",
      trades: "id, user_id, status, opened_at, closed_at, symbol, plan_id",
      trade_plans: "id, user_id, status, plan_date, symbol, direction",
      discipline_logs: "id, user_id, trade_id, created_at, violation_type",
      checklist_items: "id, user_id, is_active, sort_order",
      checklist_logs: "id, user_id, trade_id, created_at",
      market_context: "id, user_id, context_date",
      ai_sessions: "id, user_id, trade_id, created_at",
    });
  }
}

export const db = new TradeCoachDB();
