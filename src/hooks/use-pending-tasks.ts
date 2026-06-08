import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export interface PendingTrade {
  id: string;
  symbol: string;
  name: string;
  closed_at: string | null;
  pnl: number | null;
  fomo_score: number | null;
}

export function usePendingReviews() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["pending-reviews", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("trades")
        .select("id, symbol, name, closed_at, pnl, fomo_score")
        .eq("user_id", user!.id)
        .eq("status", "closed")
        .is("reviewed_at", null)
        .order("closed_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data as PendingTrade[];
    },
  });
}

export function useMarkReviewed() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (tradeId: string) => {
      const { error } = await supabase
        .from("trades")
        .update({ reviewed_at: new Date().toISOString() })
        .eq("id", tradeId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pending-reviews"] });
      qc.invalidateQueries({ queryKey: ["streaks"] });
      qc.invalidateQueries({ queryKey: ["trades"] });
    },
  });
}
