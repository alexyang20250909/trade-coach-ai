import { motion } from "framer-motion";
import { ClipboardList, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { usePendingReviews, useMarkReviewed } from "@/hooks/use-pending-tasks";
import { toast } from "sonner";

export default function PendingTasksCard() {
  const { data: pending, isLoading } = usePendingReviews();
  const markReviewed = useMarkReviewed();

  const total = pending?.length || 0;
  const fomoCount = (pending || []).filter((t) => (t.fomo_score ?? 0) >= 70).length;

  return (
    <Card className="bg-card/60 backdrop-blur">
      <CardContent className="py-4 px-5">
        <div className="flex items-center justify-between mb-3">
          <div className="text-sm font-semibold text-foreground flex items-center gap-1.5">
            <ClipboardList className="w-4 h-4 text-primary" />
            待办闭环
          </div>
          <div className="flex items-center gap-1.5">
            <Badge variant={total > 0 ? "destructive" : "secondary"}>待复盘 {total}</Badge>
            {fomoCount > 0 && (
              <Badge variant="destructive" className="bg-orange-500/20 text-orange-400 border-orange-500/30">
                <AlertTriangle className="w-3 h-3 mr-0.5" />高FOMO {fomoCount}
              </Badge>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="text-xs text-muted-foreground py-4">加载中…</div>
        ) : total === 0 ? (
          <div className="text-xs text-muted-foreground py-4 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-green-500" />
            所有交易均已复盘，闭环完美 ✨
          </div>
        ) : (
          <div className="space-y-1.5 max-h-[240px] overflow-y-auto">
            {(pending || []).slice(0, 8).map((t, i) => {
              const isFomo = (t.fomo_score ?? 0) >= 70;
              const pnl = Number(t.pnl ?? 0);
              return (
                <motion.div
                  key={t.id}
                  initial={{ opacity: 0, x: -4 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="flex items-center justify-between gap-2 rounded-md border border-border bg-background/40 px-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-medium text-foreground">{t.symbol}</span>
                      <span className="text-xs text-muted-foreground truncate">{t.name}</span>
                      {isFomo && (
                        <Badge variant="destructive" className="h-4 px-1 text-[10px]">FOMO</Badge>
                      )}
                    </div>
                    <div className={`text-xs font-mono ${pnl >= 0 ? "text-green-400" : "text-red-400"}`}>
                      {pnl >= 0 ? "+" : ""}¥{pnl.toFixed(0)}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    disabled={markReviewed.isPending}
                    onClick={() =>
                      markReviewed.mutate(t.id, {
                        onSuccess: () => toast.success("已标记为已复盘"),
                        onError: (e: Error) => toast.error("操作失败", { description: e.message }),
                      })
                    }
                  >
                    标记已复盘
                  </Button>
                </motion.div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
