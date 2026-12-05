import { r as React, j as jsxRuntime } from "./ui-build-20260617-status-hotfix-DWzSzNm5.js";
const jsx = (...args) => jsxRuntime.jsx(...args);
const money = (value) => Number(value || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const entryTypeLabel = (type) => ({ meal: "Vale-refei\xE7\xE3o", snack: "Lanche da equipe", advance: "Adiantamento", salary: "Pagamento de sal\xE1rio", bonus: "B\xF4nus", discount: "Desconto", adjustment: "Ajuste" })[type] || type || "Lan\xE7amento";
const entryDirectionLabel = (direction) => direction === "debit" ? "D\xE9bito" : "Cr\xE9dito";
const auth = () => {
  let slug = localStorage.getItem("replymesh_store_company_slug") || "", token = localStorage.getItem("replymesh_store_token");
  for (const store of [localStorage, sessionStorage]) {
    if (token) break;
    for (let i = 0; i < store.length; i++) {
      const key = store.key(i);
      if (key && key.startsWith("replymesh:store:") && key.endsWith(":auth:token")) {
        token = store.getItem(key);
        slug = key.split(":")[2] || slug;
        break;
      }
    }
  }
  return { slug, token };
};
const api = async (path, options = {}) => {
  const { slug, token } = auth(), headers = { Accept: "application/json", "Content-Type": "application/json", ...options.headers || {} };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (slug) headers["X-Company-Slug"] = slug;
  const response = await fetch(`/api/v1${path}`, { ...options, headers }), data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) throw Error(data.message || data.error || "Nao foi possivel concluir a operacao");
  return data;
};
const emptyEntry = { type: "meal", direction: "debit", amount: "", entry_date: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10), payment: "Pix", description: "" };
const employeeStyles = `.employees-page{display:flex;flex-direction:column;gap:20px;color:#fff}.employees-page .employees-header{display:flex;align-items:flex-end;justify-content:space-between;gap:20px;border-bottom:1px solid #2d2d2d;padding-bottom:18px}.employees-page .employees-form,.employees-page .employees-entry{border:1px solid #2d2d2d;background:#181818;border-radius:14px;padding:22px;box-shadow:0 12px 30px rgba(0,0,0,.14)}.employees-page .employees-form form>div:first-child{display:grid;grid-template-columns:1.35fr 1.15fr 1fr .9fr auto;gap:12px;align-items:end}.employees-page .employees-form input,.employees-page .employees-form textarea,.employees-page .employees-entry input,.employees-page .employees-entry textarea,.employees-page .employees-entry select{background:#111;border:1px solid #343434;color:#fff;border-radius:10px}.employees-page .employees-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}.employees-page .employee-card{border:1px solid #2d2d2d;background:#181818;border-radius:14px;overflow:hidden;box-shadow:0 12px 30px rgba(0,0,0,.12)}@media(max-width:1050px){.employees-page .employees-form form>div:first-child{grid-template-columns:repeat(2,minmax(0,1fr))}.employees-page .employees-form form>div:first-child>button{grid-column:1/-1}.employees-page .employees-cards{grid-template-columns:1fr}}@media(max-width:640px){.employees-page .employees-header{align-items:flex-start;flex-direction:column}.employees-page .employees-form,.employees-page .employees-entry{padding:16px}}`;
const employeeResponsive = "@media(max-width:1400px){.employees-page .employees-form form>div:first-child{grid-template-columns:repeat(2,minmax(0,1fr))}.employees-page .employees-form form>div:first-child>button{grid-column:1/-1}.employees-page .employees-cards{grid-template-columns:1fr}}";
const employeeCompact = ".employees-page .employee-card>div:first-child{padding:14px 16px!important}.employees-page .employee-card>div:nth-child(2){padding:10px 16px!important}.employees-page .employee-card>div:nth-child(2)>div{padding:9px 8px!important;border-radius:8px!important}.employees-page .employee-card>div:last-child{padding:12px 16px!important}.employees-page .employee-card button{border:0!important;border-radius:7px!important;background:transparent!important;padding:6px 8px!important;color:#cbd5e1!important;font-size:12px!important}.employees-page .employee-card button:hover{background:#252525!important;color:#facc15!important}.employees-page .employee-card button:nth-child(3){color:#fca5a5!important}.employees-page .employee-card button:nth-child(3):hover{background:#3f2020!important;color:#fecaca!important}.employees-page .employee-card>div:last-child>div:last-child{display:flex;flex-direction:column;gap:5px}.employees-page .employee-card>div:last-child>div:last-child>div{border-top:1px solid #292929!important;padding-top:5px!important;font-size:11px!important}";
const employeeOverrides = ".employees-page .employee-card{border-color:#2d2d2d!important}.employees-page .employee-card>div:first-child{padding-top:11px!important;padding-bottom:11px!important}.employees-page .employee-card>div:nth-child(2){padding-top:8px!important;padding-bottom:8px!important}";
const employeeCardFinal = ".employees-page .employee-card{border:1px solid #292929!important;border-radius:10px!important;background:#171717!important}.employees-page .employee-card>div:first-child{padding:10px 14px!important}.employees-page .employee-card>div:first-child h3{font-size:15px!important}.employees-page .employee-card>div:first-child p{font-size:11px!important}.employees-page .employee-card>div:nth-child(2){padding:6px 12px!important;background:#111!important}.employees-page .employee-card>div:nth-child(2)>div{background:transparent!important;padding:4px!important;border-radius:0!important;border-right:1px solid #292929}.employees-page .employee-card>div:nth-child(2)>div:last-child{border-right:0}.employees-page .employee-card>div:nth-child(2) strong{font-size:13px!important}.employees-page .employee-card>div:last-child{padding:8px 12px!important}.employees-page .employee-card>div:last-child>div:first-child{display:flex;align-items:center;gap:2px;margin-bottom:4px}.employees-page .employee-card>div:last-child>div:not(:first-child){border-top:0!important;padding:3px 0!important;color:#fca5a5!important;font-size:10px!important}.employees-page .employee-card button{font-size:11px!important;padding:4px 7px!important}";
const employeeForms = ".employees-page .employees-form,.employees-page .employees-entry{padding:14px 18px!important;border-radius:12px!important}.employees-page .employees-form>div:first-child,.employees-page .employees-entry>div:first-child{margin-bottom:10px!important}.employees-page .employees-form h2,.employees-page .employees-entry h2{font-size:14px!important}.employees-page .employees-form p,.employees-page .employees-entry p{font-size:11px!important}.employees-page .employees-form input,.employees-page .employees-form textarea,.employees-page .employees-entry input,.employees-page .employees-entry textarea,.employees-page .employees-entry select{padding:8px 10px!important;font-size:12px!important}.employees-page .employees-form textarea,.employees-page .employees-entry textarea{min-height:48px!important}.employees-page .employees-form button,.employees-page .employees-entry button{height:38px!important;padding:8px 14px!important;font-size:12px!important}.employees-page .employees-entry form>div:first-child{gap:8px!important}.employees-page .employees-entry form>label{margin-top:10px!important}.employees-page .employees-entry form>div:last-child{margin-top:10px!important}";
const employeePolish = "main.employees-page{max-width:1280px!important;margin:0 auto!important;padding-bottom:40px!important}main.employees-page .employees-header{padding:0 0 16px!important;border-color:#262626!important}main.employees-page .employees-header h1{font-size:26px!important;letter-spacing:-.01em!important}main.employees-page .employees-form,main.employees-page .employees-entry{border:1px solid #292929!important;border-radius:12px!important;background:#171717!important;box-shadow:0 8px 24px rgba(0,0,0,.12)!important}main.employees-page .employees-cards{gap:14px!important}main.employees-page article{border:1px solid #292929!important;border-radius:12px!important;background:#171717!important}main.employees-page article>div:first-child{padding:14px 16px!important}main.employees-page article>div:first-child h3{font-size:15px!important}main.employees-page article>div:first-child p{font-size:11px!important}main.employees-page article>div:nth-child(2){padding:8px 12px!important;background:#111!important}main.employees-page article>div:nth-child(2)>div{padding:8px 6px!important;background:#171717!important;border:0!important;border-radius:8px!important}main.employees-page article>div:nth-child(2)>div div:first-child{font-size:10px!important;color:#718096!important}main.employees-page article>div:nth-child(2)>div strong{font-size:13px!important}main.employees-page article>div:last-child{padding:10px 12px!important}main.employees-page article>div:last-child>div:first-child{gap:4px!important;margin-bottom:6px!important}main.employees-page article button{min-height:30px!important;border:1px solid #343434!important;border-radius:7px!important;background:transparent!important;padding:5px 8px!important;font-size:11px!important}main.employees-page article button:hover{border-color:#facc15!important;background:#211f12!important;color:#facc15!important}main.employees-page article button:nth-child(3){border-color:transparent!important;color:#fca5a5!important}main.employees-page article>div:last-child>div:not(:first-child){padding:5px 0!important;border-top:1px solid #252525!important;font-size:10px!important}main.employees-page .employees-entry{border-color:#8a6500!important}main.employees-page .employees-entry form>div:first-child{gap:8px!important}";
const employeeSurface = "main.employees-page{gap:16px!important}main.employees-page .employees-header{align-items:center!important;padding-bottom:14px!important}main.employees-page .employees-header h1{font-size:24px!important}main.employees-page .employees-form{padding:16px 18px!important;border-radius:10px!important;background:#151515!important}main.employees-page .employees-form>div:first-child{margin-bottom:12px!important}main.employees-page .employees-form form>div:first-child{gap:10px!important}main.employees-page .employees-form input,main.employees-page .employees-form textarea,main.employees-page .employees-entry input,main.employees-page .employees-entry textarea,main.employees-page .employees-entry select{border-radius:7px!important;background:#0f0f0f!important;border-color:#2b2b2b!important}main.employees-page .employees-form button,main.employees-page .employees-entry button{border-radius:7px!important;box-shadow:none!important}main.employees-page .employees-cards{gap:12px!important}main.employees-page article{border-radius:10px!important;background:#151515!important}main.employees-page article>div:first-child{padding:13px 15px!important;background:#171717!important}main.employees-page article>div:nth-child(2){display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:0!important;padding:0!important;background:#111!important}main.employees-page article>div:nth-child(2)>div{padding:11px 8px!important;background:transparent!important;border-right:1px solid #252525!important;border-radius:0!important}main.employees-page article>div:nth-child(2)>div:last-child{border-right:0!important}main.employees-page article>div:nth-child(2)>div div:first-child{font-size:9px!important;text-transform:uppercase!important;letter-spacing:.04em!important}main.employees-page article>div:nth-child(2)>div strong{font-size:12px!important}main.employees-page article>div:last-child{padding:10px 15px 12px!important;background:#151515!important}main.employees-page article>div:last-child>div:first-child{margin-bottom:8px!important}main.employees-page article button{min-height:28px!important;border-color:#303030!important;padding:4px 8px!important;font-size:10px!important}main.employees-page article>div:last-child>div:not(:first-child){margin:0 -2px!important;padding:6px 2px!important;border-top:1px solid #242424!important;color:#a9b3c2!important;font-size:10px!important}main.employees-page article>div:last-child>div:not(:first-child)::first-letter{color:#fca5a5!important}main.employees-page .employees-entry{padding:16px 18px!important;border-radius:10px!important;background:#171717!important}main.employees-page .employees-entry>div:first-child{margin-bottom:12px!important}main.employees-page .employees-entry form>div:first-child{gap:9px!important}";
const employeeGlobal = "main.employees-page article{border:1px solid #2b2b2b!important;border-radius:10px!important;background:#171717!important;box-shadow:none!important}main.employees-page article>div:first-child{padding:10px 14px!important;border-color:#2b2b2b!important}main.employees-page article>div:nth-child(2){padding:7px 12px!important;background:#111!important;border-color:#2b2b2b!important}main.employees-page article>div:nth-child(2)>div{background:transparent!important;border-right:1px solid #292929!important;padding:4px!important}main.employees-page article>div:nth-child(2)>div:last-child{border-right:0!important}main.employees-page article>div:last-child{padding:8px 12px!important;border-color:#2b2b2b!important}main.employees-page article button{border:0!important;background:transparent!important;border-radius:6px!important;padding:4px 7px!important;font-size:11px!important;color:#cbd5e1!important}main.employees-page article button:hover{background:#252525!important;color:#facc15!important}main.employees-page article>div:last-child>div:not(:first-child){border-top:1px solid #292929!important;padding:3px 0!important;color:#fca5a5!important;font-size:10px!important}";
const employeeCardRefine = "main.employees-page .employee-card{border:1px solid #292929!important;border-radius:12px!important;background:#141414!important;overflow:hidden!important}main.employees-page .employee-card>div:first-child{padding:15px 16px!important;background:#171717!important}main.employees-page .employee-card>div:first-child h3{font-size:15px!important;font-weight:700!important}main.employees-page .employee-card>div:first-child p{margin-top:3px!important;color:#94a3b8!important}main.employees-page .employee-card>div:nth-child(2){padding:0!important;background:#101010!important;border-top:1px solid #242424!important;border-bottom:1px solid #242424!important}main.employees-page .employee-card>div:nth-child(2)>div{padding:12px 8px!important}main.employees-page .employee-card>div:nth-child(2)>div div:first-child{color:#74839a!important}main.employees-page .employee-card>div:nth-child(2)>div strong{font-size:13px!important;font-weight:700!important}main.employees-page .employee-card>div:last-child{padding:12px 16px 14px!important;background:#141414!important}main.employees-page .employee-card>div:last-child>div:first-child{gap:6px!important;margin:0 0 10px!important}main.employees-page .employee-card>div:last-child>div:first-child button{min-height:30px!important;padding:5px 10px!important;border:1px solid #343434!important;border-radius:7px!important;background:#191919!important;color:#dbe4ee!important;font-size:11px!important;font-weight:600!important}main.employees-page .employee-card>div:last-child>div:first-child button:nth-child(2){border-color:#6d5500!important;background:#2a230d!important;color:#facc15!important}main.employees-page .employee-card>div:last-child>div:first-child button:nth-child(3){border-color:transparent!important;background:transparent!important;color:#fda4af!important}main.employees-page .employee-card>div:last-child>div:first-child button:hover{filter:brightness(1.18)!important}main.employees-page .employee-card>div:last-child>div:not(:first-child){margin:0!important;padding:8px 10px!important;border:1px solid #262626!important;border-radius:7px!important;background:#101010!important;color:#cbd5e1!important;font-size:10px!important}main.employees-page .employees-entry{border:1px solid #735700!important;border-radius:12px!important;background:#151515!important;box-shadow:0 8px 24px rgba(0,0,0,.14)!important}main.employees-page .employees-entry>div:first-child{padding-bottom:2px!important}main.employees-page .employees-entry form>div:first-child{grid-template-columns:1.15fr 1.15fr .85fr .95fr 1fr!important;gap:10px!important}main.employees-page .employees-entry form>div:last-child{display:flex!important;justify-content:flex-end!important;gap:8px!important}main.employees-page .employees-entry form>div:last-child button{min-width:132px!important}main.employees-page .employees-entry form>div:last-child button:last-child{border:1px solid #343434!important;background:#191919!important;color:#dbe4ee!important}main.employees-page .employees-entry form>div:last-child button:first-child{box-shadow:0 4px 12px rgba(250,204,21,.12)!important}@media(max-width:1050px){main.employees-page .employees-entry form>div:first-child{grid-template-columns:repeat(2,minmax(0,1fr))!important}}@media(max-width:640px){main.employees-page .employees-entry form>div:first-child{grid-template-columns:1fr!important}main.employees-page .employees-entry form>div:last-child{justify-content:stretch!important}main.employees-page .employees-entry form>div:last-child button{flex:1!important;min-width:0!important}}";
const employeeInlineEntry = "main.employees-page .employee-entry-inline{margin:0!important;border:0!important;border-top:1px solid #735700!important;border-bottom:1px solid #735700!important;border-radius:0!important;background:#191919!important;box-shadow:none!important;padding:14px 16px!important}main.employees-page .employee-entry-inline>div:first-child{margin-bottom:12px!important}main.employees-page .employee-entry-inline h2{font-size:14px!important}main.employees-page .employee-entry-inline p{font-size:11px!important}main.employees-page .employee-entry-inline form>div:first-child{grid-template-columns:repeat(5,minmax(0,1fr))!important;gap:8px!important}main.employees-page .employee-entry-inline form>label{margin-top:10px!important}main.employees-page .employee-entry-inline form>div:last-child{display:flex!important;justify-content:flex-end!important;gap:7px!important;margin-top:10px!important}main.employees-page .employee-entry-inline form>div:last-child button{min-height:30px!important;border-radius:7px!important;padding:6px 10px!important;font-size:11px!important}@media(max-width:1050px){main.employees-page .employee-entry-inline form>div:first-child{grid-template-columns:repeat(2,minmax(0,1fr))!important}}@media(max-width:640px){main.employees-page .employee-entry-inline form>div:first-child{grid-template-columns:1fr!important}main.employees-page .employee-entry-inline form>div:last-child{justify-content:stretch!important}main.employees-page .employee-entry-inline form>div:last-child button{flex:1!important}}";
const employeeDesignFinal = "main.employees-page .employee-card{background:#151515!important;border-color:#303030!important}main.employees-page .employee-card>div:first-child{background:#181818!important}main.employees-page .employee-card>div:nth-child(2){background:#101010!important}main.employees-page .employee-card>div:nth-child(2)>div{min-height:58px!important;display:flex!important;flex-direction:column!important;justify-content:center!important}main.employees-page .employee-card .employee-entry-inline{background:#181818!important;border-top-color:#8a6800!important;border-bottom-color:#8a6800!important}main.employees-page .employee-entry-inline>div:first-child{align-items:center!important}main.employees-page .employee-entry-inline>div:first-child button{border:1px solid #3a3a3a!important;border-radius:7px!important;background:#202020!important;color:#cbd5e1!important}main.employees-page .employee-entry-inline form input,main.employees-page .employee-entry-inline form select,main.employees-page .employee-entry-inline form textarea{background:#101010!important;border-color:#303030!important}main.employees-page .employee-entry-inline form>div:last-child button[type=submit]{border:1px solid #facc15!important;background:#facc15!important;color:#111!important;box-shadow:0 5px 14px rgba(250,204,21,.16)!important;font-weight:700!important}main.employees-page .employee-entry-inline form>div:last-child button[type=button]{border:1px solid #383838!important;background:#202020!important;color:#d5dbe5!important}main.employees-page .employee-card>div:last-child>div:first-child button:nth-child(2){background:#2b250d!important;border-color:#806400!important}main.employees-page .employee-card>div:last-child>div:not(:first-child){background:#121212!important;border-color:#292929!important;color:#d5dbe5!important}main.employees-page .employee-card>div:last-child>div:not(:first-child)::first-line{color:#fca5a5!important}";
function Employees() {
  React.useEffect(() => {
    if (!document.getElementById("employees-module-styles")) {
      const style = document.createElement("style");
      style.id = "employees-module-styles";
      style.textContent = employeeStyles + employeeResponsive + employeeCompact + employeeOverrides + employeeCardFinal + employeeForms + employeeGlobal + employeePolish + employeeSurface + employeeCardRefine + employeeInlineEntry + employeeDesignFinal;
      document.head.appendChild(style);
    }
    const page = document.querySelector("main");
    page?.classList.add("employees-page");
    const root = document.querySelector("main > div.space-y-5");
    if (root) {
      root.classList.add("employees-page");
      root.firstElementChild?.classList.add("employees-header");
      const sections = [...root.querySelectorAll(":scope > section")];
      sections[0]?.classList.add("employees-form");
      const cards2 = [...root.querySelectorAll("article")];
      if (cards2.length) {
        cards2[0].parentElement?.classList.add("employees-cards");
        cards2.forEach((card) => card.classList.add("employee-card"));
      }
    }
  }, []);
  const [employees, setEmployees] = React.useState([]), [loading, setLoading] = React.useState(true), [error, setError] = React.useState(""), [editing, setEditing] = React.useState(null), [entryEmployee, setEntryEmployee] = React.useState(null), [form, setForm] = React.useState({ name: "", phone: "", role: "", salary: "", notes: "" }), [entryDraft, setEntryDraft] = React.useState(emptyEntry);
  React.useEffect(() => {
    const styleId = "employees-final-alignment";
    if (!document.getElementById(styleId)) {
      const style = document.createElement("style");
      style.id = styleId;
      style.textContent = "main.employees-page .employee-card>div:first-child{position:relative!important;justify-content:center!important;text-align:center!important;padding:18px 70px 18px 22px!important}main.employees-page .employee-card>div:first-child>div:first-child{margin:0 auto!important;text-align:center!important}main.employees-page .employee-card>div:first-child>span{position:absolute!important;right:22px!important;top:18px!important}main.employees-page .employee-card>div:last-child>div:not(:first-child){padding:9px 12px!important;border-left:3px solid #3b3b3b!important;border-radius:7px!important}";
      document.head.appendChild(style);
    }
    const rows = [...document.querySelectorAll("main.employees-page article>div:last-child>div:not(:first-child)")];
    rows.forEach((row) => {
      const text = row.textContent || "", isCredit = text.startsWith("Cr\xE9dito"), isDebit = text.startsWith("D\xE9bito");
      row.style.setProperty("color", isCredit ? "#86efac" : isDebit ? "#fca5a5" : "#cbd5e1", "important");
      row.style.setProperty("background", isCredit ? "rgba(34,197,94,.10)" : isDebit ? "rgba(239,68,68,.10)" : "rgba(148,163,184,.07)", "important");
      row.style.setProperty("border-left-color", isCredit ? "#22c55e" : isDebit ? "#ef4444" : "#64748b", "important");
    });
  }, [employees, editing, entryEmployee]);
  React.useEffect(() => {
    if (!document.getElementById("employees-alignment-final")) {
      const style = document.createElement("style");
      style.id = "employees-alignment-final";
      style.textContent = "main.employees-page .employee-card>div:first-child{padding:18px 22px!important}main.employees-page .employee-card>div:first-child h3,main.employees-page .employee-card>div:first-child p{margin-left:2px!important}main.employees-page .employee-card .employee-edit-inline{padding:18px 22px!important}main.employees-page .employee-card>div:last-child{padding-left:22px!important;padding-right:22px!important}main.employees-page .employee-card>div:last-child>div:not(:first-child){color:#d5dbe5!important}";
      document.head.appendChild(style);
    }
    const rows = [...document.querySelectorAll("main.employees-page article>div:last-child>div:not(:first-child)")];
    rows.forEach((row) => {
      const raw = row.textContent || "", match = raw.match(/^(Debito|Credito)\s+(R\$\s*[^|]+)\s*\|\s*([^|]+)\s*\|\s*(\d{4})-(\d{2})-(\d{2})/);
      if (match) row.style.setProperty("color", match[1] === "Debito" ? "#fca5a5" : "#86efac", "important");
    });
  }, [employees, editing, entryEmployee]);
  const load = React.useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const result = await api("/store/employees");
      setEmployees(result.employees || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);
  React.useEffect(() => {
    load();
  }, [load]);
  React.useEffect(() => {
    const rows = [...document.querySelectorAll("main.employees-page article>div:last-child>div:not(:first-child)")];
    rows.forEach((row) => {
      const raw = row.textContent || "", match = raw.match(/^(Debito|Credito)\s+(R\$\s*[^|]+)\s*\|\s*([^|]+)\s*\|\s*(\d{4})-(\d{2})-(\d{2})/);
      if (!match) return;
      const direction = match[1] === "Debito" ? "D\xE9bito" : "Cr\xE9dito", type = entryTypeLabel(match[3].trim()), date = `${match[6]}/${match[5]}/${match[4]}`;
      row.textContent = `${direction} \xB7 ${type} \xB7 ${match[2].trim()} \xB7 ${date}`;
      row.style.color = match[1] === "Debito" ? "#fca5a5" : "#86efac";
      row.style.fontWeight = "600";
    });
    document.querySelectorAll("button").forEach((button) => {
      if (button.textContent === "Salvar alteracoes") button.textContent = "Salvar altera\xE7\xF5es";
    });
  }, [employees, editing, entryEmployee]);
  React.useEffect(() => {
    document.querySelectorAll("main.employees-page article>div:first-child").forEach((header2) => {
      header2.style.setProperty("justify-content", "center", "important");
      header2.style.setProperty("text-align", "center", "important");
      const identity = header2.firstElementChild;
      if (identity) {
        identity.style.setProperty("margin", "0 auto", "important");
        identity.style.setProperty("text-align", "center", "important");
      }
    });
    document.querySelectorAll("main.employees-page article>div:last-child>div:not(:first-child)").forEach((row) => {
      const text = (row.textContent || "").trim(), isCredit = text.startsWith("Cr\xE9dito"), isDebit = text.startsWith("D\xE9bito");
      row.style.setProperty("color", isCredit ? "#86efac" : isDebit ? "#fca5a5" : "#cbd5e1", "important");
      row.style.setProperty("background", isCredit ? "rgba(34,197,94,.14)" : isDebit ? "rgba(239,68,68,.14)" : "rgba(148,163,184,.07)", "important");
      row.style.setProperty("border-left-color", isCredit ? "#22c55e" : isDebit ? "#ef4444" : "#64748b", "important");
    });
  }, [employees, editing, entryEmployee]);
  const change = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  React.useEffect(() => {
    document.querySelectorAll("main.employees-page article>div:last-child>div:not(:first-child)").forEach((row) => {
      const text = (row.textContent || "").trim(), isCredit = text.startsWith("Cr\xE9dito"), isDebit = text.startsWith("D\xE9bito");
      row.style.setProperty("background", "transparent", "important");
      row.style.setProperty("border-left", `2px solid ${isCredit ? "#22c55e" : isDebit ? "#ef4444" : "#64748b"}`, "important");
      row.style.setProperty("border-radius", "4px", "important");
      row.style.setProperty("margin-bottom", "4px", "important");
    });
  }, [employees, editing, entryEmployee]);
  const changeEntry = (key, value) => setEntryDraft((current) => ({ ...current, [key]: value }));
  const submit = async (event) => {
    event.preventDefault();
    try {
      const body = { employee: { name: form.name, phone: form.phone, role: form.role, salary: form.salary, notes: form.notes } };
      await api(editing ? `/store/employees/${editing}` : "/store/employees", { method: editing ? "PATCH" : "POST", body: JSON.stringify(body) });
      setForm({ name: "", phone: "", role: "", salary: "", notes: "" });
      setEditing(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };
  const edit = (employee) => {
    setEntryEmployee(null);
    setEditing(employee.id);
    setForm({ name: employee.name || "", phone: employee.phone || "", role: employee.role || "", salary: employee.salary || "", notes: employee.notes || "" });
  };
  const toggle = async (employee) => {
    if (!window.confirm(`${employee.active ? "Desativar" : "Ativar"} ${employee.name}?`)) return;
    try {
      await api(`/store/employees/${employee.id}`, { method: "PATCH", body: JSON.stringify({ employee: { active: !employee.active } }) });
      await load();
    } catch (err) {
      setError(err.message);
    }
  };
  const openEntry = (employee) => {
    setEditing(null);
    setForm({ name: "", phone: "", role: "", salary: "", notes: "" });
    setEntryEmployee(employee);
    setEntryDraft({ ...emptyEntry, entry_date: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10) });
  };
  const saveEntry = async (event) => {
    event.preventDefault();
    if (!entryEmployee) return;
    try {
      const type = entryDraft.type === "snack" ? "meal" : entryDraft.type;
      const label = entryDraft.type === "snack" ? "Lanche da equipe" : entryDraft.type;
      const description = [`Tipo: ${label}`, `Forma: ${entryDraft.payment}`, entryDraft.description].filter(Boolean).join(" | ");
      await api(`/store/employees/${entryEmployee.id}/entries`, { method: "POST", body: JSON.stringify({ entry: { type, direction: entryDraft.direction, amount: entryDraft.amount, entry_date: entryDraft.entry_date, description } }) });
      setEntryEmployee(null);
      setEntryDraft(emptyEntry);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };
  const inputClass = "rounded-xl border border-dark-600 bg-dark-800 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20";
  const textInput = (label, key, type = "text", placeholder = "") => jsx("label", { className: "flex flex-col gap-1.5 text-xs font-medium text-gray-400", children: [label, jsx("input", { className: inputClass, type, placeholder, value: form[key], onChange: (event) => change(key, event.target.value), required: key === "name" || key === "salary" })] });
  const entryInput = (label, key, type = "text") => jsx("label", { className: "flex flex-col gap-1.5 text-xs font-medium text-gray-400", children: [label, jsx("input", { className: inputClass, type, value: entryDraft[key], onChange: (event) => changeEntry(key, event.target.value), required: true })] });
  const header = jsx("div", { className: "flex flex-col gap-4 border-b border-dark-700/80 pb-6 sm:flex-row sm:items-end sm:justify-between", children: [jsx("div", { children: [jsx("p", { className: "mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-yellow-400", children: "Administracao" }), jsx("h1", { className: "text-3xl font-bold tracking-tight text-white", children: "Funcionarios" }), jsx("p", { className: "mt-1 text-sm text-gray-400", children: "Equipe, salarios, beneficios e lancamentos financeiros." })] }), jsx("button", { className: "rounded-xl border border-dark-500 bg-dark-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:border-yellow-500 hover:bg-dark-800", onClick: load, children: "Atualizar" })] });
  const formSection = jsx("section", { className: "employee-edit-inline rounded-2xl border border-dark-700/80 bg-dark-900/90 p-5 shadow-xl shadow-black/10 sm:p-6", children: [jsx("div", { className: "mb-5 flex items-center gap-3", children: [jsx("span", { className: "flex h-9 w-9 items-center justify-center rounded-xl bg-yellow-400 text-lg font-black text-black", children: "+" }), jsx("div", { children: [jsx("h2", { className: "text-base font-semibold text-white", children: editing ? "Editar funcionario" : "Cadastrar funcionario" }), jsx("p", { className: "mt-0.5 text-xs text-gray-500", children: "Mantenha os dados da equipe atualizados." })] })] }), jsx("form", { onSubmit: submit, children: [jsx("div", { className: "grid grid-cols-1 gap-3 lg:grid-cols-[1.2fr_1.2fr_1.2fr_1fr_auto]", children: [textInput("Nome", "name"), textInput("WhatsApp", "phone"), textInput("Cargo", "role", "text", "Ex.: atendente"), textInput("Salario mensal", "salary", "number"), jsx("button", { className: "h-11 rounded-xl bg-yellow-400 px-5 py-2.5 text-sm font-bold text-black shadow-lg shadow-yellow-400/10 transition hover:bg-yellow-300", type: "submit", children: editing ? "Salvar alteracoes" : "+ Cadastrar" })] }), jsx("label", { className: "mt-4 flex flex-col gap-1.5 text-xs font-medium text-gray-400", children: ["Observacoes", jsx("textarea", { className: `${inputClass} min-h-20 resize-y`, value: form.notes, onChange: (event) => change("notes", event.target.value) })] })] })] });
  const entrySection = entryEmployee && jsx("section", { className: "employee-entry-inline employees-entry rounded-2xl border border-yellow-700/60 bg-dark-900/95 p-5 shadow-xl shadow-black/10 sm:p-6", children: [jsx("div", { className: "mb-5 flex items-start justify-between gap-4", children: [jsx("div", { children: [jsx("p", { className: "mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-yellow-400", children: "Financeiro" }), jsx("h2", { className: "text-lg font-semibold text-white", children: `Lan\xE7amento para ${entryEmployee.name}` }), jsx("p", { className: "mt-1 text-sm text-gray-400", children: "Registre vale-refei\xE7\xE3o, lanche, Pix, adiantamento ou pagamento." })] }), jsx("button", { className: "rounded-lg border border-dark-600 px-3 py-1.5 text-xs text-gray-300 transition hover:border-white", type: "button", onClick: () => setEntryEmployee(null), children: "Fechar" })] }), jsx("form", { onSubmit: saveEntry, children: [jsx("div", { className: "grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5", children: [jsx("label", { className: "flex flex-col gap-1.5 text-xs font-medium text-gray-400", children: ["Tipo", jsx("select", { className: inputClass, value: entryDraft.type, onChange: (event) => changeEntry("type", event.target.value), children: [jsx("option", { value: "meal", children: "Vale-refei\xE7\xE3o" }), jsx("option", { value: "snack", children: "Lanche da equipe" }), jsx("option", { value: "advance", children: "Adiantamento" }), jsx("option", { value: "salary", children: "Pagamento de sal\xE1rio" }), jsx("option", { value: "bonus", children: "B\xF4nus" }), jsx("option", { value: "discount", children: "Desconto" }), jsx("option", { value: "adjustment", children: "Ajuste" })] })] }), jsx("label", { className: "flex flex-col gap-1.5 text-xs font-medium text-gray-400", children: ["Movimento", jsx("select", { className: inputClass, value: entryDraft.direction, onChange: (event) => changeEntry("direction", event.target.value), children: [jsx("option", { value: "debit", children: "D\xE9bito do saldo" }), jsx("option", { value: "credit", children: "Cr\xE9dito no saldo" })] })] }), entryInput("Valor", "amount", "number"), entryInput("Data", "entry_date", "date"), jsx("label", { className: "flex flex-col gap-1.5 text-xs font-medium text-gray-400", children: ["Forma de pagamento", jsx("select", { className: inputClass, value: entryDraft.payment, onChange: (event) => changeEntry("payment", event.target.value), children: [jsx("option", { children: "Pix" }), jsx("option", { children: "Dinheiro" }), jsx("option", { children: "Vale-refei\xE7\xE3o" }), jsx("option", { children: "Outra" })] })] })] }), jsx("label", { className: "mt-4 flex flex-col gap-1.5 text-xs font-medium text-gray-400", children: ["Observa\xE7\xE3o", jsx("textarea", { className: `${inputClass} min-h-20 resize-y`, value: entryDraft.description, onChange: (event) => changeEntry("description", event.target.value), placeholder: "Ex.: vale da semana" })] }), jsx("div", { className: "mt-4 flex flex-wrap gap-2", children: [jsx("button", { className: "rounded-xl bg-yellow-400 px-5 py-2.5 text-sm font-bold text-black transition hover:bg-yellow-300", type: "submit", children: "Registrar lan\xE7amento" }), jsx("button", { className: "rounded-xl border border-dark-600 px-4 py-2.5 text-sm text-gray-300 transition hover:border-white", type: "button", onClick: () => setEntryEmployee(null), children: "Cancelar" })] })] })] });
  const cards = jsx("div", { className: "grid grid-cols-1 gap-5 xl:grid-cols-2", children: employees.map((employee) => jsx("article", { className: `overflow-hidden rounded-2xl border border-dark-700/80 bg-dark-900/90 shadow-xl shadow-black/10 ${employee.active ? "" : "opacity-60"}`, children: [jsx("div", { className: "flex items-start justify-between border-b border-dark-700/80 px-5 py-5", children: [jsx("div", { children: [jsx("h3", { className: "text-lg font-semibold tracking-tight text-white", children: employee.name }), jsx("p", { className: "mt-1 text-sm text-gray-400", children: `${employee.role || "Cargo nao informado"}${employee.phone ? ` | ${employee.phone}` : ""}` })] }), jsx("span", { className: `rounded-full px-3 py-1 text-xs font-semibold ${employee.active ? "bg-green-500/15 text-green-300" : "bg-gray-500/15 text-gray-400"}`, children: employee.active ? "Ativo" : "Inativo" })] }), editing === employee.id && formSection, jsx("div", { className: "grid grid-cols-1 gap-3 border-b border-dark-700/80 bg-dark-950/70 px-5 py-4 sm:grid-cols-3", children: [jsx("div", { className: "rounded-xl bg-dark-900/70 p-3 text-center", children: [jsx("div", { className: "text-xs text-gray-500", children: "Salario" }), jsx("strong", { className: "mt-1 block text-white", children: money(employee.salary) })] }), jsx("div", { className: "rounded-xl bg-dark-900/70 p-3 text-center", children: [jsx("div", { className: "text-xs text-gray-500", children: "Vales e descontos" }), jsx("strong", { className: "mt-1 block text-yellow-400", children: money(employee.total_debits) })] }), jsx("div", { className: "rounded-xl bg-dark-900/70 p-3 text-center", children: [jsx("div", { className: "text-xs text-gray-500", children: "Saldo a pagar" }), jsx("strong", { className: "mt-1 block text-green-300", children: money(employee.balance_due) })] })] }), entryEmployee?.id === employee.id && entrySection, jsx("div", { className: "space-y-3 p-5", children: [jsx("div", { className: "flex flex-wrap gap-2", children: [jsx("button", { className: "rounded-xl border border-dark-500 px-3.5 py-2 text-sm text-white transition hover:border-yellow-500", onClick: () => edit(employee), children: "Editar" }), jsx("button", { className: "rounded-xl border border-dark-500 px-3.5 py-2 text-sm text-white transition hover:border-yellow-500", onClick: () => openEntry(employee), children: "Novo lancamento" }), jsx("button", { className: "rounded-xl bg-red-900/70 px-3.5 py-2 text-sm font-semibold text-red-100 transition hover:bg-red-800", onClick: () => toggle(employee), children: employee.active ? "Desativar" : "Ativar" })] }), (employee.entries || []).slice(0, 8).map((item) => jsx("div", { className: "rounded-lg border-t border-dark-700/80 pt-2 text-sm text-red-300", children: `${item.direction === "debit" ? "Debito" : "Credito"} ${money(item.amount)} | ${item.type || ""} | ${item.entry_date || ""}${item.description ? ` | ${item.description}` : ""}` }, item.id))] })] }, employee.id)) });
  return jsx("div", { className: "space-y-5", children: [header, error && jsx("div", { className: "rounded-md border border-red-900 bg-red-950 px-4 py-3 text-sm text-red-200", children: error }), !editing && formSection, loading ? jsx("div", { className: "py-8 text-center text-gray-400", children: "Carregando funcionarios..." }) : cards] });
}
var Employees_build_20260922_fixed_default = Employees;
export {
  Employees_build_20260922_fixed_default as default
};
