const LIMIT = 50;
let listeners = new Set();
let entries = [];
let lastKey = "";
let lastAt = 0;

function scrubText(value) {
  return String(value || "")
    .replace(/Bearer\s+\S+/gi, "Bearer [REDACTED]")
    .replace(/\b(password|passwd|secret|token|api[_-]?key|authorization|credential)\b\s*[:=]\s*[^\s,;]+/gi, "$1=[REDACTED]")
    .replace(/([?&](?:token|key|secret|password|signature)=)[^&#\s]*/gi, "$1[REDACTED]")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[EMAIL]")
    .replace(/\b\+?\d[\d\s().-]{7,}\b/g, "[PHONE]")
    .slice(0, 500);
}

export function reportError(error, category = "render") {
  const name = scrubText(error?.name || "Error");
  const message = scrubText(error?.message || "Falha sem mensagem");
  const route = location.pathname;
  const key = `${category}:${name}:${message}:${route}`;
  const now = Date.now();
  if (key === lastKey && now - lastAt < 3000) {
    const existing = entries.find((entry) => entry.key === key);
    if (existing) {
      entries = entries.map((entry) => entry.key === key ? { ...entry, count: entry.count + 1, at: new Date(now).toISOString() } : entry);
      listeners.forEach((fn) => fn(entries));
    }
    return;
  }
  lastKey = key;
  lastAt = now;
  const ua = globalThis.navigator?.userAgent || "";
  const browser = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Outro";
  const platform = /Android/i.test(ua) ? "Android" : /iPhone|iPad|iPod/i.test(ua) ? "iOS" : /Windows/i.test(ua) ? "Windows" : /Macintosh|Mac OS/i.test(ua) ? "macOS" : /Linux/i.test(ua) ? "Linux" : "Outro";
  entries = [{ id: globalThis.crypto?.randomUUID?.() || String(now), key, category, name, message, route, version: __APP_VERSION__, browser, platform, count: 1, at: new Date(now).toISOString() }, ...entries].slice(0, LIMIT);
  listeners.forEach((fn) => fn(entries));
  // Deliberately no payload, headers, tokens, customer data, or stack traces.
  console.error("[Master local diagnostic]", { category, name, message, route, version: __APP_VERSION__ });
}

export const getErrors = () => entries;
export function subscribeErrors(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function clearErrors() { entries = []; listeners.forEach((fn) => fn(entries)); }

export function installGlobalDiagnostics() {
  const onError = (event) => reportError(event.error || new Error(event.message), "window");
  const onReject = (event) => reportError(event.reason, "unhandled-rejection");
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onReject);
  return () => {
    window.removeEventListener("error", onError);
    window.removeEventListener("unhandledrejection", onReject);
  };
}
