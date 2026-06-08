import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export interface Streaks {
  noImpulseDays: number;
  planFollowedStreak: number;
  weeklyStopLossClean: boolean;
  monthlyReviewRate: number;
}

export function useStreaks() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["streaks", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Streaks> => {
      const now = new Date();

      // 1. Days since last impulsive log
      const { data: impulse } = await supabase
        .from("discipline_logs")
        .select("created_at, violation_type")
        .eq("user_id", user!.id)
        .ilike("violation_type", "%冲动%")
        .order("created_at", { ascending: false })
        .limit(1);
      const lastImpulse = impulse?.[0]?.created_at
        ? new Date(impulse[0].created_at)
        : null;
      const noImpulseDays = lastImpulse
        ? Math.floor((now.getTime() - lastImpulse.getTime()) / 86400000)
        : 30;

      // 2. Consecutive trades with plan_id (most recent first)
      const { data: trades } = await supabase
        .from("trades")
        .select("plan_id, opened_at")
        .eq("user_id", user!.id)
        .order("opened_at", { ascending: false })
        .limit(50);
      let planFollowedStreak = 0;
      for (const t of trades || []) {
        if (t.plan_id) planFollowedStreak++;
        else break;
      }

      // 3. This week stop loss clean
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - 7);
      const { data: stopLogs } = await supabase
        .from("discipline_logs")
        .select("id, violation_type")
        .eq("user_id", user!.id)
        .gte("created_at", weekStart.toISOString())
        .or("violation_type.ilike.%止损%,violation_type.ilike.%偏离%");
      const weeklyStopLossClean = !stopLogs || stopLogs.length === 0;

      // 4. Monthly review rate
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const { data: monthClosed } = await supabase
        .from("trades")
        .select("id, reviewed_at")
        .eq("user_id", user!.id)
        .eq("status", "closed")
        .gte("closed_at", monthStart.toISOString());
      const total = monthClosed?.length || 0;
      const reviewed = (monthClosed || []).filter((t) => t.reviewed_at).length;
      const monthlyReviewRate = total > 0 ? (reviewed / total) * 100 : 0;

      return { noImpulseDays, planFollowedStreak, weeklyStopLossClean, monthlyReviewRate };
    },
  });
}
