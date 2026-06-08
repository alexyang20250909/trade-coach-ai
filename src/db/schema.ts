// Database types mirroring the original Supabase schema.
// Used as the single source of truth for the local Dexie database.

export interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  created_at: string;
}

export interface TradeRow {
  id: string;
  user_id: string;
  symbol: string;
  name: string;
  direction: string;
  entry_price: number;
  quantity: number;
  exit_price: number | null;
  status: string;
  closed_at: string | null;
  opened_at: string;
  pnl: number | null;
  pnl_percent: number | null;
  r_multiple: number | null;
  commission: number | null;
  slippage: number | null;
  confidence_score: number | null;
  fomo_score: number | null;
  decision_logic: string | null;
  notes: string | null;
  plan_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface TradePlanRow {
  id: string;
  user_id: string;
  symbol: string;
  name: string;
  direction: string;
  planned_entry: number;
  stop_loss: number;
  take_profit: number | null;
  position_size: number | null;
  rationale: string | null;
  status: string;
  plan_date: string;
  created_at: string;
  updated_at: string;
}

export interface DisciplineLogRow {
  id: string;
  user_id: string;
  trade_id: string | null;
  violation_type: string;
  severity: string;
  penalty_points: number;
  description: string | null;
  created_at: string;
}

export interface ChecklistItemRow {
  id: string;
  user_id: string;
  label: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface ChecklistLogRow {
  id: string;
  user_id: string;
  trade_id: string | null;
  completed_items: string[];
  all_checked: boolean;
  created_at: string;
}

export interface MarketContextRow {
  id: string;
  user_id: string;
  context_date: string;
  market_trend: string | null;
  sentiment: string | null;
  key_news: string | null;
  sector_highlights: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface AISessionRow {
  id: string;
  user_id: string;
  session_type: string;
  messages: unknown;
  summary: string | null;
  trade_id: string | null;
  created_at: string;
  updated_at: string;
}
