import { motion } from "framer-motion";
import { Flame, Target, Shield, ClipboardCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useStreaks } from "@/hooks/use-streaks";

export default function StreaksCard() {
  const { data } = useStreaks();

  const items = [
    {
      icon: Flame,
      label: "无冲动交易",
      value: data ? `${data.noImpulseDays} 天` : "—",
      desc: "连续保持",
      color: "text-orange-400",
    },
    {
      icon: Target,
      label: "按计划执行",
      value: data ? `${data.planFollowedStreak} 笔` : "—",
      desc: "连续匹配计划",
      color: "text-primary",
    },
    {
      icon: Shield,
      label: "本周止损",
      value: data ? (data.weeklyStopLossClean ? "未违规" : "已违规") : "—",
      desc: "止损未扩大",
      color: data?.weeklyStopLossClean ? "text-green-400" : "text-red-400",
    },
    {
      icon: ClipboardCheck,
      label: "本月复盘率",
      value: data ? `${data.monthlyReviewRate.toFixed(0)}%` : "—",
      desc: "已完成复盘",
      color: "text-blue-400",
    },
  ];

  return (
    <Card className="bg-card/60 backdrop-blur">
      <CardContent className="py-4 px-5">
        <div className="text-sm font-semibold text-foreground mb-3">连续纪律成就</div>
        <div className="grid grid-cols-2 gap-3">
          {items.map((it, i) => (
            <motion.div
              key={it.label}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="rounded-lg border border-border bg-background/40 p-3"
            >
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <it.icon className={`w-3.5 h-3.5 ${it.color}`} />
                {it.label}
              </div>
              <div className="font-mono text-lg font-bold text-foreground mt-1">{it.value}</div>
              <div className="text-[10px] text-muted-foreground">{it.desc}</div>
            </motion.div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
