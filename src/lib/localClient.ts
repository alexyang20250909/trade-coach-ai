/**
 * API client that calls the local Express + SQLite backend.
 * Mimics the Supabase query builder API so hooks need minimal changes.
 */

const API_BASE = "/api";

function getToken(): string {
  try {
    const raw = localStorage.getItem("tradecoach-auth-session");
    if (raw) {
      const session = JSON.parse(raw);
      if (session.access_token) return session.access_token;
    }
  } catch { /* empty */ }
  return "";
}

async function apiFetch(url: string, options: RequestInit = {}) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> || {}),
  };
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const resp = await fetch(url, { ...options, headers });
  const json = await resp.json().catch(() => ({ error: "请求失败" }));
  return { data: json.data ?? json.user ?? null, error: json.error ? new Error(json.error) : null };
}

// ─── Table name → API route mapping ──────────────────
const TABLE_ROUTES: Record<string, string> = {
  trades: "/trades",
  trade_plans: "/plans",
  discipline_logs: "/discipline",
  checklist_items: "/checklist",
  checklist_logs: "/checklist/logs",
};

class LocalQueryBuilder {
  private tableName: string;
  private columns: string | null = null;
  private filters: Array<{ op: string; field: string; value: unknown }> = [];
  private orderSpec: { field: string; ascending: boolean } | null = null;
  private limitCount: number | null = null;
  private singleRow = false;
  private _action: "select" | "insert" | "update" | "delete" = "select";
  private _inserts: Record<string, unknown> | Record<string, unknown>[] = {};
  private _updates: Record<string, unknown> = {};

  constructor(tableName: string) {
    this.tableName = tableName;
  }

  select(columns?: string) {
    this.columns = columns || "*";
    // Keep existing write action; default is already "select"
    return this;
  }

  eq(field: string, value: unknown) { this.filters.push({ op: "eq", field, value }); return this; }
  gte(field: string, value: unknown) { this.filters.push({ op: "gte", field, value }); return this; }
  in(field: string, values: unknown[]) { this.filters.push({ op: "in", field, value: values }); return this; }

  order(field: string, opts: { ascending: boolean }) { this.orderSpec = { field, ascending: opts.ascending }; return this; }
  limit(n: number) { this.limitCount = n; return this; }
  single() { this.singleRow = true; return this; }

  insert(records: Record<string, unknown> | Record<string, unknown>[]) {
    this._action = "insert";
    this._inserts = records;
    return this;
  }

  update(updates: Record<string, unknown>) {
    this._action = "update";
    this._updates = updates;
    return this;
  }

  delete() {
    this._action = "delete";
    return this;
  }

  then<TResult1 = unknown, TResult2 = never>(
    resolve?: (value: { data: unknown; error: Error | null }) => TResult1,
    reject?: (reason: unknown) => TResult2
  ): Promise<TResult1 | TResult2> {
    if (this._action === "insert") return this.executeInsert().then(resolve, reject);
    if (this._action === "update") return this.executeUpdate().then(resolve, reject);
    if (this._action === "delete") return this.executeDelete().then(resolve, reject);
    return this.executeSelect().then(resolve, reject);
  }

  private route() {
    return TABLE_ROUTES[this.tableName] || `/${this.tableName}`;
  }

  private async executeSelect() {
    const params = new URLSearchParams();

    for (const f of this.filters) {
      if (f.op === "eq") params.set(f.field, String(f.value));
      else if (f.op === "gte") params.set(`gte_${f.field}`, String(f.value));
      else if (f.op === "in") params.set(f.field, (f.value as unknown[]).join(","));
    }

    if (this.orderSpec) {
      params.set("orderBy", this.orderSpec.field);
      params.set("order", this.orderSpec.ascending ? "ASC" : "DESC");
    }
    if (this.limitCount != null) params.set("limit", String(this.limitCount));
    if (this.columns && this.columns !== "*") params.set("fields", this.columns);

    const qs = params.toString();
    const url = `${API_BASE}${this.route()}${qs ? "?" + qs : ""}`;
    const result = await apiFetch(url);

    if (this.singleRow && Array.isArray(result.data)) {
      result.data = result.data[0] ?? null;
    }
    return result;
  }

  private async executeInsert() {
    const record = Array.isArray(this._inserts) ? this._inserts[0] : this._inserts;
    const result = await apiFetch(`${API_BASE}${this.route()}`, {
      method: "POST",
      body: JSON.stringify(record),
    });
    // Backend returns { data: singleObject } — already matches .single() expectation
    return result;
  }

  private async executeUpdate() {
    const eqFilter = this.filters.find((f) => f.op === "eq" && f.field === "id");
    const id = eqFilter?.value;
    if (!id) return { data: null, error: new Error("Update requires .eq('id', id)") };

    const result = await apiFetch(`${API_BASE}${this.route()}/${id}`, {
      method: "PUT",
      body: JSON.stringify(this._updates),
    });
    return result;
  }

  private async executeDelete() {
    const eqFilter = this.filters.find((f) => f.op === "eq" && f.field === "id");
    const id = eqFilter?.value;
    if (!id) return { data: null, error: new Error("Delete requires .eq('id', id)") };

    const result = await apiFetch(`${API_BASE}${this.route()}/${id}`, { method: "DELETE" });
    return result;
  }
}

function from(tableName: string) {
  const qb = new LocalQueryBuilder(tableName);
  const handler: ProxyHandler<LocalQueryBuilder> = {
    get(target, prop) {
      if (prop === "then") return target.then.bind(target);
      const val = (target as Record<string, unknown>)[prop as string];
      if (typeof val === "function") return (...args: unknown[]) => {
        const result = (val as Function).apply(target, args);
        return result === target ? new Proxy(target, handler) : result;
      };
      return val;
    },
  };
  return new Proxy(qb, handler) as unknown as LocalQueryBuilder;
}

export const localClient = { from };
