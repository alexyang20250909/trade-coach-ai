/**
 * Auth client that calls the local Express + SQLite backend.
 * Mimics the Supabase Auth API so existing code needs minimal changes.
 */

const API_BASE = "/api";
const SESSION_KEY = "tradecoach-auth-session";

// ─── Types ────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  created_at: string;
}

export interface Session {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: User;
}

// ─── Session helpers ──────────────────────────────────

function saveSession(session: Session): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function loadSession(): Session | null {
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    const session = JSON.parse(raw) as Session;
    if (session.expires_at && Date.now() / 1000 > session.expires_at) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return session;
  } catch {
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

// ─── Callback subscribers ─────────────────────────────

type AuthCallback = (event: string, session: Session | null) => void;
const subscribers = new Set<AuthCallback>();

function notify(event: string, session: Session | null) {
  for (const cb of subscribers) cb(event, session);
}

// ─── API helpers ──────────────────────────────────────

async function post(path: string, body: Record<string, unknown>) {
  const resp = await fetch(`${API_BASE}/auth${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok) return { data: null, error: new Error(json.error || "请求失败") };
  return { data: json, error: null };
}

async function getAuth(path: string) {
  const session = loadSession();
  const resp = await fetch(`${API_BASE}/auth${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
    },
  });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok) return { data: null, error: new Error(json.error || "请求失败") };
  return { data: json, error: null };
}

async function putAuth(path: string, body: Record<string, unknown>) {
  const session = loadSession();
  const resp = await fetch(`${API_BASE}/auth${path}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok) return { data: null, error: new Error(json.error || "请求失败") };
  return { data: json, error: null };
}

// ─── Public API ───────────────────────────────────────

export const localAuth = {
  auth: {
    async signInWithPassword({ email, password }: { email: string; password: string }) {
      const { data, error } = await post("/signin", { email, password });
      if (error) return { data: { user: null, session: null }, error };
      const session = data.session as Session;
      saveSession(session);
      notify("SIGNED_IN", session);
      return { data: { user: session.user, session }, error: null };
    },

    async signUp({ email, password }: { email: string; password: string; options?: { emailRedirectTo?: string } }) {
      const { data, error } = await post("/signup", { email, password });
      if (error) return { data: { user: null, session: null }, error };
      const session = data.session as Session;
      saveSession(session);
      notify("SIGNED_IN", session);
      return { data: { user: session.user, session }, error: null };
    },

    async signOut() {
      const session = loadSession();
      if (session) {
        await post("/signout", {});
      }
      clearSession();
      notify("SIGNED_OUT", null);
      return { error: null };
    },

    async getUser() {
      const { data, error } = await getAuth("/me");
      if (error || !data || !data.user) return { data: { user: null } };
      return { data: { user: data.user as User } };
    },

    async getSession() {
      const session = loadSession();
      return { data: { session } };
    },

    onAuthStateChange(callback: AuthCallback) {
      subscribers.add(callback);
      // Immediately call with current state
      const session = loadSession();
      if (session) callback("INITIAL_SESSION", session);

      return {
        data: {
          subscription: {
            unsubscribe: () => { subscribers.delete(callback); },
          },
        },
      };
    },

    async updateUser(attrs: { password: string }) {
      const { data, error } = await putAuth("/password", { password: attrs.password });
      if (error) return { data: { user: null }, error };
      return { data: { user: data.user || null }, error: null };
    },

    async resetPasswordForEmail(email: string) {
      await post("/reset-password", { email });
      return { data: {}, error: null };
    },
  },
};
