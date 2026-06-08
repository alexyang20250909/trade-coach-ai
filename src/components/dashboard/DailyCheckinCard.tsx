import { useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Sparkles } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useTodayCheckin, useUpsertCheckin } from "@/hooks/use-daily-checkin";
import { MOODS, moodSuggestion, moodLabel, type Mood } from "@/lib/mood-suggestions";
import { toast } from "sonner";

export default function DailyCheckinCard() {
  const { data: checkin, isLoading } = useTodayCheckin();
  const upsert = useUpsertCheckin();

  const [hasPlan, setHasPlan] = useState<boolean | null>(null);
  const [mood, setMood] = useState<Mood | null>(null);
  const [suitable, setSuitable] = useState<boolean | null>(null);

  if (isLoading) {
    return <Card><CardContent className="py-6 text-sm text-muted-foreground">加载今日状态…</CardContent></Card>;
  }

  // Already checked in today
  if (checkin) {
    const suggestion = moodSuggestion(checkin.mood, checkin.suitable_to_trade);
    return (
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="bg-card/60 backdrop-blur border-primary/20">
          <CardContent className="py-4 px-5 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-green-500" />
              <div>
                <div className="text-sm font-medium text-foreground">今日状态已记录</div>
                <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-primary" />
                  {suggestion}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline">{moodLabel(checkin.mood)}</Badge>
              <Badge variant={checkin.has_plan ? "default" : "secondary"}>
                {checkin.has_plan ? "有计划" : "无计划"}
              </Badge>
              <Badge variant={checkin.suitable_to_trade ? "default" : "destructive"}>
                {checkin.suitable_to_trade ? "可交易" : "不交易"}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  const canSubmit = hasPlan !== null && mood !== null && suitable !== null;

  const submit = () => {
    if (!canSubmit) return;
    upsert.mutate(
      { has_plan: hasPlan!, mood: mood!, suitable_to_trade: suitable!, traded_today: false },
      {
        onSuccess: () => toast.success("今日打卡完成 ✅"),
        onError: (e: Error) => toast.error("打卡失败", { description: e.message }),
      }
    );
  };

  return (
    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="bg-card/60 backdrop-blur border-primary/30">
        <CardContent className="py-5 px-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold text-foreground">今日交易状态打卡</div>
              <div className="text-xs text-muted-foreground mt-0.5">3 个问题，30 秒完成</div>
            </div>
          </div>

          <div className="space-y-3">
            <Question label="今天是否有交易计划？">
              <Pill active={hasPlan === true} onClick={() => setHasPlan(true)}>有</Pill>
              <Pill active={hasPlan === false} onClick={() => setHasPlan(false)}>没有</Pill>
            </Question>

            <Question label="当前情绪状态？">
              {MOODS.map((m) => (
                <Pill key={m.value} active={mood === m.value} onClick={() => setMood(m.value)}>
                  {m.emoji} {m.label}
                </Pill>
              ))}
            </Question>

            <Question label="今天是否适合交易？">
              <Pill active={suitable === true} onClick={() => setSuitable(true)}>适合</Pill>
              <Pill active={suitable === false} onClick={() => setSuitable(false)}>不适合</Pill>
            </Question>
          </div>

          {mood && suitable !== null && (
            <div className="text-xs text-primary bg-primary/10 rounded-md px-3 py-2 flex items-start gap-1.5">
              <Sparkles className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>{moodSuggestion(mood, suitable)}</span>
            </div>
          )}

          <Button onClick={submit} disabled={!canSubmit || upsert.isPending} className="w-full" size="sm">
            {upsert.isPending ? "提交中…" : "完成打卡"}
          </Button>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function Question({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground mb-1.5">{label}</div>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function Pill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-1 text-xs rounded-full border transition-all ${
        active
          ? "bg-primary text-primary-foreground border-primary"
          : "bg-background/50 text-muted-foreground border-border hover:border-primary/50"
      }`}
    >
      {children}
    </button>
  );
}
