import { useState, useRef, useEffect } from "react";
import { Search, LogOut } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { localClient } from "@/lib/localClient";
import NotificationPopover from "./NotificationPopover";

interface SearchResult {
  id: string;
  type: "trade" | "plan";
  title: string;
  subtitle: string;
  route: string;
}

export default function TopBar() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowResults(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // Debounced search
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      const q = query.trim().toLowerCase();
      const results: SearchResult[] = [];

      // Search trades
      const { data: trades } = await localClient
        .from("trades")
        .select("*")
        .order("opened_at", { ascending: false })
        .limit(20);
      if (trades && Array.isArray(trades)) {
        for (const t of trades) {
          const tRecord = t as Record<string, unknown>;
          if (
            String(tRecord.symbol || "").toLowerCase().includes(q) ||
            String(tRecord.name || "").toLowerCase().includes(q) ||
            String(tRecord.notes || "").toLowerCase().includes(q) ||
            String(tRecord.decision_logic || "").toLowerCase().includes(q)
          ) {
            results.push({
              id: String(tRecord.id),
              type: "trade",
              title: `${tRecord.symbol} ${tRecord.name}`,
              subtitle: `${tRecord.direction === "long" ? "做多" : "做空"} · ${tRecord.status === "closed" ? "已平仓" : "持仓中"}`,
              route: "/trades",
            });
          }
        }
      }

      // Search plans
      const { data: plans } = await localClient
        .from("trade_plans")
        .select("*")
        .order("plan_date", { ascending: false })
        .limit(20);
      if (plans && Array.isArray(plans)) {
        for (const p of plans) {
          const pRecord = p as Record<string, unknown>;
          if (
            String(pRecord.symbol || "").toLowerCase().includes(q) ||
            String(pRecord.name || "").toLowerCase().includes(q) ||
            String(pRecord.rationale || "").toLowerCase().includes(q)
          ) {
            results.push({
              id: String(pRecord.id),
              type: "plan",
              title: `${pRecord.symbol} ${pRecord.name}`,
              subtitle: `盘前推演 · ${pRecord.direction === "long" ? "做多" : "做空"}`,
              route: "/plans",
            });
          }
        }
      }

      setResults(results.slice(0, 8));
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth");
  };

  return (
    <header className="h-14 border-b border-border flex items-center justify-between px-6 bg-card/50 backdrop-blur-sm">
      <div className="flex items-center gap-3">
        <div className="relative" ref={searchRef}>
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            placeholder="搜索交易记录、标的..."
            className="bg-muted border-none rounded-lg pl-9 pr-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary w-72"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setShowResults(true); }}
            onFocus={() => results.length > 0 && setShowResults(true)}
          />
          {showResults && results.length > 0 && (
            <div className="absolute top-full mt-1 left-0 right-0 bg-card border border-border rounded-lg shadow-lg z-50 max-h-80 overflow-y-auto">
              {results.map((r) => (
                <button
                  key={r.id}
                  className="w-full text-left px-4 py-2.5 hover:bg-accent transition-colors border-b border-border last:border-0"
                  onClick={() => { navigate(r.route); setShowResults(false); setQuery(""); }}
                >
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                      r.type === "trade" ? "bg-primary/10 text-primary" : "bg-warning/10 text-warning"
                    }`}>
                      {r.type === "trade" ? "交易" : "计划"}
                    </span>
                    <span className="text-sm font-medium text-foreground">{r.title}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 ml-1">{r.subtitle}</p>
                </button>
              ))}
            </div>
          )}
          {showResults && query.trim() && results.length === 0 && (
            <div className="absolute top-full mt-1 left-0 right-0 bg-card border border-border rounded-lg shadow-lg z-50 p-4 text-center">
              <p className="text-sm text-muted-foreground">未找到匹配结果</p>
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-4">
        <span className="text-xs font-mono text-muted-foreground">
          {new Date().toLocaleDateString("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit", weekday: "short" })}
        </span>
        <NotificationPopover />
        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold">
          {user?.email?.charAt(0).toUpperCase() || "T"}
        </div>
        <button
          onClick={handleSignOut}
          className="p-2 rounded-lg hover:bg-accent transition-colors"
          title="退出登录"
        >
          <LogOut className="w-4 h-4 text-muted-foreground" />
        </button>
      </div>
    </header>
  );
}
