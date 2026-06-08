import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type { Mood } from "@/lib/mood-suggestions";

export interface DailyCheckin {
  id: string;
  user_id: string;
  checkin_date: string;
  has_plan: boolean;
  mood: Mood;
  suitable_to_trade: boolean;
  traded_today: boolean;
  notes: string | null;
}

function todayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function useTodayCheckin() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["daily-checkin", "today", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("daily_checkins")
        .select("*")
        .eq("user_id", user!.id)
        .eq("checkin_date", todayStr())
        .maybeSingle();
      if (error) throw error;
      return (data as DailyCheckin | null) ?? null;
    },
  });
}

export function useUpsertCheckin() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (input: {
      has_plan: boolean;
      mood: Mood;
      suitable_to_trade: boolean;
      traded_today?: boolean;
      notes?: string | null;
    }) => {
      if (!user) throw new Error("未登录");
      const payload = {
        user_id: user.id,
        checkin_date: todayStr(),
        has_plan: input.has_plan,
        mood: input.mood,
        suitable_to_trade: input.suitable_to_trade,
        traded_today: input.traded_today ?? false,
        notes: input.notes ?? null,
      };
      const { data, error } = await supabase
        .from("daily_checkins")
        .upsert(payload, { onConflict: "user_id,checkin_date" })
        .select()
        .single();
      if (error) throw error;

      // Reward: if user has a plan but did NOT trade, credit discipline.
      if (input.has_plan && input.traded_today === false) {
        await supabase.from("discipline_logs").insert({
          user_id: user.id,
          violation_type: "空仓守纪律",
          severity: "low",
          penalty_points: -2,
          description: "今日空仓但遵守了计划，奖励 +2 分",
        });
      }
      return data as DailyCheckin;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["daily-checkin"] });
      qc.invalidateQueries({ queryKey: ["discipline-score"] });
      qc.invalidateQueries({ queryKey: ["discipline-logs"] });
    },
  });
}
