import { useState } from "react";
import { motion } from "framer-motion";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useAnalytics } from "@/hooks/use-analytics";
import { Loader2 } from "lucide-react";

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-glass rounded-lg px-3 py-2 border border-border text-xs">
      <p className="text-muted-foreground">{label}</p>
      <p className="font-mono font-bold text-foreground">
        ¥{payload[0].value.toLocaleString()}
      </p>
    </div>
  );
};

export default function EquityCurve() {
  const { data, isLoading } = useAnalytics();
  const [period, setPeriod] = useState<"all" | "1M" | "3M">("all");

  if (isLoading) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
        className="gradient-card rounded-xl border border-border p-5"
      >
        <h3 className="text-sm font-semibold text-foreground mb-4">净值曲线</h3>
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
        </div>
      </motion.div>
    );
  }

  const allPoints = data?.equityCurve || [];
  const chartData = period === "1M" ? allPoints.slice(-20) : period === "3M" ? allPoints.slice(-60) : allPoints;

  if (!allPoints.length) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
        className="gradient-card rounded-xl border border-border p-5"
      >
        <h3 className="text-sm font-semibold text-foreground mb-4">净值曲线</h3>
        <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
          暂无已平仓交易数据
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.2 }}
      className="gradient-card rounded-xl border border-border p-5"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-foreground">净值曲线</h3>
        <div className="flex gap-1">
          {[
            { key: "all", label: "全部" },
            { key: "3M", label: "3月" },
            { key: "1M", label: "1月" },
          ].map((p) => (
            <button
              key={p.key}
              onClick={() => setPeriod(p.key as typeof period)}
              className={`px-2.5 py-1 text-xs rounded-md transition-colors ${
                period === p.key
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
      <div className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="profitGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(145, 100%, 45%)" stopOpacity={0.3} />
                <stop offset="100%" stopColor="hsl(145, 100%, 45%)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 14%, 16%)" />
            <XAxis
              dataKey="date"
              tick={{ fill: "hsl(215, 12%, 50%)", fontSize: 11 }}
              axisLine={{ stroke: "hsl(220, 14%, 16%)" }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "hsl(215, 12%, 50%)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="equity"
              stroke="hsl(145, 100%, 45%)"
              strokeWidth={2}
              fill="url(#profitGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}
