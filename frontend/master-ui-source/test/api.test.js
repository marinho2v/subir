import test from "node:test";
import assert from "node:assert/strict";
import { api, isMasterUser, setAccessToken, clearAccessToken, hasAccessToken, ApiError, request } from "../src/api.js";

test("Master role detection accepts super admin and assigned master role only", () => {
  assert.equal(isMasterUser({ global_role: "super_admin" }), true);
  assert.equal(isMasterUser({ global_role: "user", master_role_id: 4 }), true);
  assert.equal(isMasterUser({ global_role: "user" }), false);
  assert.equal(isMasterUser(null), false);
});

test("access token is scoped to the browser tab and can be cleared", (t) => {
  const originalStorage = globalThis.sessionStorage;
  const values = new Map();
  globalThis.sessionStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
  t.after(() => { globalThis.sessionStorage = originalStorage; clearAccessToken(); });
  clearAccessToken(); assert.equal(hasAccessToken(), false);
  setAccessToken("test-token"); assert.equal(hasAccessToken(), true);
  assert.equal(values.get("replymesh.master.access_token"), "test-token");
  clearAccessToken(); assert.equal(hasAccessToken(), false);
  assert.equal(values.has("replymesh.master.access_token"), false);
});

test("a token from the current tab is restored when the API module starts", async (t) => {
  const originalStorage = globalThis.sessionStorage;
  const values = new Map([["replymesh.master.access_token", "restored-test-token"]]);
  globalThis.sessionStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
  const freshApi = await import(`../src/api.js?session-start=${Date.now()}`);
  t.after(() => { freshApi.clearAccessToken(); globalThis.sessionStorage = originalStorage; });
  assert.equal(freshApi.hasAccessToken(), true);
});

test("API client rejects paths outside the versioned local API prefix", async () => {
  await assert.rejects(() => request("https://example.invalid"), /Caminho de API inválido/);
});

test("ApiError preserves HTTP status for UI handling", () => {
  const error = new ApiError("forbidden", 403);
  assert.equal(error.status, 403);
  assert.equal(error.message, "forbidden");
});

test("request sends only same-origin API paths and holds bearer token in memory", async (t) => {
  const originalFetch = globalThis.fetch;
  let seen;
  globalThis.fetch = async (path, options) => {
    seen = { path, options };
    return { ok: true, status: 200, json: async () => ({ success: true }) };
  };
  t.after(() => { globalThis.fetch = originalFetch; clearAccessToken(); });
  setAccessToken("temporary-test-token");
  await request("/api/v1/master/dashboard");
  assert.equal(seen.path, "/api/v1/master/dashboard");
  assert.equal(seen.options.credentials, "same-origin");
  assert.equal(seen.options.headers.Authorization, "Bearer temporary-test-token");
  assert.equal(seen.options.headers.Accept, "application/json");
});

test("request never constructs a cross-origin API destination", async () => {
  await assert.rejects(() => request("https://example.invalid/api/v1/master/dashboard"), /Caminho de API inválido/);
});

test("401 clears the in-memory token and signals session expiration", async (t) => {
  const originalFetch = globalThis.fetch;
  const originalWindow = globalThis.window;
  const events = [];
  globalThis.window = { dispatchEvent: (event) => events.push(event.type) };
  globalThis.fetch = async () => ({ ok: false, status: 401, json: async () => ({ error: "expired" }) });
  t.after(() => { globalThis.fetch = originalFetch; globalThis.window = originalWindow; clearAccessToken(); });
  setAccessToken("test-token");
  await assert.rejects(() => request("/api/v1/auth/me"), (error) => error.status === 401);
  assert.equal(hasAccessToken(), false);
  assert.deepEqual(events, ["replymesh:session-expired"]);
});

test("403 is surfaced without discarding the current token", async (t) => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: false, status: 403, json: async () => ({ error: "forbidden" }) });
  t.after(() => { globalThis.fetch = originalFetch; clearAccessToken(); });
  setAccessToken("test-token");
  await assert.rejects(() => request("/api/v1/master/companies"), (error) => error.status === 403 && error.message === "forbidden");
  assert.equal(hasAccessToken(), true);
});

test("company admin repair posts only the supplied account to the selected local company route", async (t) => {
  const originalFetch = globalThis.fetch;
  let seen;
  globalThis.fetch = async (path, options) => {
    seen = { path, options };
    return { ok: true, status: 201, json: async () => ({ success: true, admin: { email: "manager@example.test", role: "store_admin" } }) };
  };
  t.after(() => { globalThis.fetch = originalFetch; clearAccessToken(); });
  setAccessToken("local-master-test-token");
  const account = { name: "Store Admin", email: "manager@example.test", phone: "", password: "local-only-password" };
  const response = await api.createCompanyAdmin(156, account);
  assert.equal(seen.path, "/api/v1/master/companies/156/create_admin");
  assert.equal(seen.options.method, "POST");
  assert.deepEqual(JSON.parse(seen.options.body), { admin: account });
  assert.equal(response.admin.role, "store_admin");
});
