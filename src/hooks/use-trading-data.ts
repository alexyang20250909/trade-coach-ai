import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { localClient } from "@/lib/localClient";
import type { TradeRow, TradePlanRow, DisciplineLogRow } from "@/db/schema";

type Trade = TradeRow;
type TradeInsert = Omit<TradeRow, "id" | "created_at" | "updated_at"> & {
  id?: string; created_at?: string; updated_at?: string;
};
type TradePlan = TradePlanRow;
type TradePlanInsert = Omit<TradePlanRow, "id" | "created_at" | "updated_at"> & {
  id?: string; created_at?: string; updated_at?: string; plan_date?: string;
};
type DisciplineLog = DisciplineLogRow;
type MarketContext = Record<string, unknown>;

export type { Trade, TradeInsert, TradePlan, TradePlanInsert, DisciplineLog, MarketContext };

export function useTrades(limit = 20) {
  return useQuery({
    queryKey: ["trades", limit],
    queryFn: async () => {
      const { data, error } = await localClient
        .from("trades")
        .select("*")
        .order("opened_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return data as Trade[];
    },
  });
}

export function useTradeStats() {
  return useQuery({
    queryKey: ["trade-stats"],
    queryFn: async () => {
      const { data: trades, error } = await localClient
        .from("trades")
        .select("pnl, pnl_percent, r_multiple, status, opened_at")
        .eq("status", "closed");
      if (error) throw error;
      if (!trades?.length) return null;

      const totalPnl = trades.reduce((s, t) => s + (Number(t.pnl) || 0), 0);
      const wins = trades.filter((t) => (Number(t.pnl) || 0) > 0).length;
      const winRate = trades.length > 0 ? (wins / trades.length) * 100 : 0;
      const avgR = trades.reduce((s, t) => s + (Number(t.r_multiple) || 0), 0) / trades.length;

      return { totalPnl, winRate, avgR, totalTrades: trades.length, wins };
    },
  });
}

export function useCreateTrade() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (trade: TradeInsert) => {
      const { data, error } = await localClient.from("trades").insert(trade as Record<string, unknown>).select("*").single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trades"] });
      qc.invalidateQueries({ queryKey: ["trade-stats"] });
    },
  });
}

export function useUpdateTrade() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<TradeInsert>) => {
      const { data, error } = await localClient.from("trades").update(updates as Record<string, unknown>).eq("id", id).select("*").single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trades"] });
      qc.invalidateQueries({ queryKey: ["trade-stats"] });
    },
  });
}

export function useDeleteTrade() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await localClient.from("trades").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trades"] });
      qc.invalidateQueries({ queryKey: ["trade-stats"] });
    },
  });
}

export function useTradePlans() {
  return useQuery({
    queryKey: ["trade-plans"],
    queryFn: async () => {
      const { data, error } = await localClient
        .from("trade_plans")
        .select("*")
        .order("plan_date", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data as TradePlan[];
    },
  });
}

export function useCreateTradePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (plan: TradePlanInsert) => {
      const { data, error } = await localClient.from("trade_plans").insert(plan as Record<string, unknown>).select("*").single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["trade-plans"] }),
  });
}

export function useDeleteTradePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await localClient.from("trade_plans").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["trade-plans"] }),
  });
}

export function useDisciplineLogs() {
  return useQuery({
    queryKey: ["discipline-logs"],
    queryFn: async () => {
      const { data, error } = await localClient
        .from("discipline_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data as DisciplineLog[];
    },
  });
}

export function useCreateDisciplineLog() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (log: Record<string, unknown>) => {
      const { data, error } = await localClient.from("discipline_logs").insert(log).select("*").single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["discipline-logs"] });
      qc.invalidateQueries({ queryKey: ["discipline-score"] });
    },
  });
}

export function useDisciplineScore() {
  return useQuery({
    queryKey: ["discipline-score"],
    queryFn: async () => {
      const { data, error } = await localClient
        .from("discipline_logs")
        .select("penalty_points, violation_type, severity");
      if (error) throw error;
      const totalPenalty = (data || []).reduce((s, d) => s + (Number(d.penalty_points) || 0), 0);
      const score = Math.max(0, 100 - totalPenalty);
      const violations = (data || []).reduce((acc, d) => {
        const vt = String(d.violation_type || "");
        acc[vt] = (acc[vt] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      return { score, violations, totalLogs: data?.length || 0 };
    },
  });
}
