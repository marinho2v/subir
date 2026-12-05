// API relative by design: Vite proxies only to the local Rails service.
const SESSION_TOKEN_KEY = "replymesh.master.access_token";

function sessionStorageOrNull() {
  try { return globalThis.sessionStorage || null; } catch { return null; }
}

let accessToken = sessionStorageOrNull()?.getItem(SESSION_TOKEN_KEY) || null;

export class ApiError extends Error {
  constructor(message, status = 0, payload = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

export const setAccessToken = (token) => {
  accessToken = token || null;
  const storage = sessionStorageOrNull();
  if (!storage) return;
  try {
    if (accessToken) storage.setItem(SESSION_TOKEN_KEY, accessToken);
    else storage.removeItem(SESSION_TOKEN_KEY);
  } catch { /* autenticação em memória continua disponível se o navegador bloquear storage */ }
};
export const clearAccessToken = () => {
  accessToken = null;
  try { sessionStorageOrNull()?.removeItem(SESSION_TOKEN_KEY); } catch { /* limpeza em memória permanece efetiva */ }
};
export const hasAccessToken = () => Boolean(accessToken);

export async function request(path, { method = "GET", body, signal } = {}) {
  if (!path.startsWith("/api/v1/")) throw new Error("Caminho de API inválido.");
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  let response;
  try {
    response = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "same-origin",
      signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    throw new ApiError("Não foi possível conectar à API Rails local.", 0);
  }
  const payload = await response.json().catch(() => null);
  if (response.status === 401) {
    clearAccessToken();
    window.dispatchEvent(new Event("replymesh:session-expired"));
  }
  if (!response.ok) {
    const msg = payload?.error || payload?.errors?.join?.("; ") || `Falha HTTP ${response.status}`;
    throw new ApiError(msg, response.status, payload);
  }
  return payload ?? {};
}

export const api = {
  login: (email, password) => request("/api/v1/auth/login", { method: "POST", body: { auth: { email, password } } }),
  me: () => request("/api/v1/auth/me"),
  logout: () => request("/api/v1/auth/logout", { method: "DELETE" }),
  dashboard: (period = "30d") => request(`/api/v1/master/dashboard?period=${encodeURIComponent(period)}`),
  companies: () => request("/api/v1/master/companies"),
  company: (id) => request(`/api/v1/master/companies/${encodeURIComponent(id)}`),
  impersonateCompany: (id) => request(`/api/v1/master/companies/${encodeURIComponent(id)}/impersonate`, { method: "POST" }),
  createCompany: (payload) => request("/api/v1/master/companies", { method: "POST", body: payload }),
  createCompanyAdmin: (id, admin) => request(`/api/v1/master/companies/${encodeURIComponent(id)}/create_admin`, { method: "POST", body: { admin } }),
  updateCompany: (id, payload) => request(`/api/v1/master/companies/${encodeURIComponent(id)}`, { method: "PATCH", body: payload }),
  activateCompany: (id) => request(`/api/v1/master/companies/${encodeURIComponent(id)}/activate`, { method: "PATCH" }),
  deactivateCompany: (id) => request(`/api/v1/master/companies/${encodeURIComponent(id)}/deactivate`, { method: "PATCH" }),
  domains: () => request("/api/v1/master/domains"),
  users: () => request("/api/v1/master/users"),
  roles: () => request("/api/v1/master/roles"),
  invites: () => request("/api/v1/master/invites"),
  plans: () => request("/api/v1/master/plans"),
  subscriptions: () => request("/api/v1/master/subscriptions"),
  finance: () => request("/api/v1/master/financeiro"),
  financeCharges: () => request("/api/v1/master/financeiro/cobrancas"),
  financeOverdue: () => request("/api/v1/master/financeiro/inadimplencia"),
  auditLogs: () => request("/api/v1/master/audit_logs"),
  tickets: () => request("/api/v1/master/tickets"),
  notifications: () => request("/api/v1/master/notifications"),
  performance: () => request("/api/v1/master/performance"),
  systemAlerts: () => request("/api/v1/master/system_alerts"),
};

export function companyImpersonationUrl(data) {
  const slug = data?.company_slug || "";
  const payload = new URLSearchParams({
    token: data?.token || "",
    session_token: data?.session_token || "",
    company_id: String(data?.company_id || ""),
    company_slug: slug,
    company_name: data?.company?.name || "",
    master_name: data?.user?.name || "Suporte Replymesh",
    user: JSON.stringify(data?.user || {}),
    expires_at: data?.expires_at || "",
  });
  const parsedLoginUrl = data?.login_url ? new URL(data.login_url) : null;
  const localHosts = ["127.0.0.1", "localhost"];
  const responseUrl = parsedLoginUrl && !localHosts.includes(parsedLoginUrl.hostname)
    ? parsedLoginUrl
    : new URL(`https://${slug}.replymesh.cloud`);
  return `${responseUrl.origin}/admin/impersonate#${payload.toString()}`;
}

export function isMasterUser(user) {
  return user?.global_role === "super_admin" || Boolean(user?.master_role || user?.master_role_id);
}
