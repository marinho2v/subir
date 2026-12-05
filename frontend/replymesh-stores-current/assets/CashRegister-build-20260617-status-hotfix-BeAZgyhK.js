// hotfix-performance/CashRegister-ui-redesign.jsx
import { r as React, u as toast, j as runtime, Q as Spinner, ag as Wallet, av as Banknote, aw as CreditCard, ax as ArrowDown, ay as ArrowUp, as as Plus, az as Lock, aA as Download, o as TableIcon } from "./ui-build-20260617-status-hotfix-DWzSzNm5.js";
import { B as Button } from "./Button-build-20260617-status-hotfix-Cgk8BIZk.js";
import { C as Card, b as CardHeader, a as CardBody } from "./Card-build-20260617-status-hotfix-CRs2yEPD.js";
import { I as Input } from "./Input-build-20260617-status-hotfix-DjYIhjs1.js";
import { S as Select } from "./Select-build-20260617-status-hotfix-CUHJkecH.js";
import { B as Badge } from "./Badge-build-20260617-status-hotfix-hGB-m8NF.js";
import { g as getCurrent, a as getSessions, b as getMovements, c as getSummary, d as closeSession, e as addMovement, o as openSession } from "./cashRegister-build-20260617-status-hotfix-x6LBeFl0.js";
import { j as useAuth, R as api } from "./index-build-20260617-status-hotfix-Cmk8j6gh.js";
import { f as money } from "./currency-build-20260617-status-hotfix-D6w2HscO.js";
import { e as exportCsv, a as exportXlsx } from "./exportCsv-build-20260617-status-hotfix-I4UoFZVw.js";

// hotfix-performance/cashClosingPrint.mjs
var escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
})[character]);
function initializeCashClosingPrint() {
  const receipt = document.getElementById("cash-closing-receipt");
  const printButton = document.getElementById("cash-closing-print");
  const closeButton = document.getElementById("cash-closing-close");
  const errorMessage = document.getElementById("cash-closing-print-error");
  let printing = false;
  let lastPrintAt = 0;
  function validateReceipt() {
    const heightMm = Math.ceil(receipt.getBoundingClientRect().height * 25.4 / 96) + 2;
    if (!Number.isFinite(heightMm) || heightMm < 20 || heightMm > 600) {
      throw new Error("Tamanho do fechamento invalido. Feche esta janela e tente novamente.");
    }
    receipt.dataset.contentHeightMm = String(heightMm);
  }
  function showError(error) {
    errorMessage.textContent = error.message || "Nao foi possivel abrir a impressao.";
    errorMessage.hidden = false;
  }
  function releasePrint() {
    printing = false;
    printButton.disabled = false;
  }
  window.addEventListener("beforeprint", validateReceipt);
  window.addEventListener("afterprint", releasePrint);
  closeButton.addEventListener("click", () => window.close());
  printButton.addEventListener("click", async () => {
    if (printing || Date.now() - lastPrintAt < 1500) return;
    printing = true;
    printButton.disabled = true;
    errorMessage.hidden = true;
    try {
      if (document.fonts) await document.fonts.ready;
      validateReceipt();
      lastPrintAt = Date.now();
      window.focus();
      window.print();
    } catch (error) {
      releasePrint();
      showError(error);
    }
  });
  Promise.resolve(document.fonts && document.fonts.ready).then(() => {
    validateReceipt();
    printButton.disabled = false;
  }).catch(showError);
}
function buildCashClosingPrintDocument({ item, sessionSummary, sessionMovements, money: money2 }) {
  const row = (label, value, bold = false) => `<tr${bold ? ' class="total"' : ""}><th scope="row">${escapeHtml(label)}</th><td>${escapeHtml(value)}</td></tr>`;
  const section = (title, rows, note = "") => `<section><h2>${escapeHtml(title)}</h2>${rows ? `<table><tbody>${rows}</tbody></table>` : ""}${note ? `<p>${escapeHtml(note)}</p>` : ""}</section>`;
  const sumBy = (origin) => sessionMovements.filter((movement) => movement.origin === origin && ["sale_cash", "sale_pix", "sale_card"].includes(movement.type)).reduce((total, movement) => total + Number(movement.amount || 0), 0);
  const cashIn = Number(sessionSummary.total_cash_sales || 0) + Number(sessionSummary.total_reinforcement || 0) + Number(sessionSummary.total_adjustment || 0);
  const cashOut = Number(sessionSummary.total_sangria || 0) + Number(sessionSummary.total_withdrawal || 0) + Number(sessionSummary.total_refunds || 0);
  const totalSales = money2(sessionSummary.total_sales || 0);
  const date = (value) => new Date(value).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="cash-closing-print-version" content="pos58-driver-20261027"><title>Fechamento de caixa POS 58</title>
<style id="cash-closing-page-size">@page { size: auto; margin: 0; }</style>
<style>
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; min-height: 0; height: auto; color: #000; background: #fff; }
body { width: 50mm; font: 12px/1.3 Arial, Helvetica, sans-serif; }
.receipt { display: block; width: 48mm; max-width: 48mm; margin: 0; padding: 0; overflow-wrap: anywhere; }
h1 { margin: 0 0 2mm; font-size: 15px; line-height: 1.2; text-align: center; }
h2 { margin: 0 0 1mm; font-size: 12px; font-weight: 700; }
section { border-top: 1px dashed #000; padding-top: 1.5mm; margin-top: 1.5mm; }
table { border-collapse: collapse; table-layout: auto; width: 100%; }
th, td { padding: .4mm 0; vertical-align: top; }
th { font-weight: 400; text-align: left; overflow-wrap: anywhere; padding-right: 1mm; }
td { width: 1%; font-weight: 700; text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
.metadata th { width: 37%; font-size: 11px; overflow-wrap: normal; }
.metadata td { width: 63%; white-space: normal; overflow-wrap: anywhere; font-size: 11px; }
.total th, .total td { font-weight: 700; }
p { margin: 1mm 0 0; overflow-wrap: anywhere; }
.note { font-size: 10px; text-align: center; }
tr, h1, h2 { break-inside: avoid; page-break-inside: avoid; }
h2 { break-after: avoid; page-break-after: avoid; }
.actions { width: 48mm; padding: 3mm 0; display: flex; gap: 2mm; }
button { font: 12px Arial, sans-serif; padding: 2mm; border: 1px solid #000; border-radius: 3px; background: #fff; color: #000; cursor: pointer; }
button:disabled { opacity: .5; cursor: wait; }
#cash-closing-print { flex: 1; }
#cash-closing-print-error { color: #a00; }
@media screen { body { margin: 12px auto; } }
@media print { html, body { width: 50mm; margin: 0; padding: 0; } .actions, #cash-closing-print-error { display: none !important; } }
</style></head><body class="pos58">
<main id="cash-closing-receipt" class="receipt">
<h1>FECHAMENTO DE FRENTE DE CAIXA</h1>
<table class="metadata"><tbody>${row("Usu\xE1rio", "Administrador")}${row("Abertura", date(item.opened_at))}${row("Fechamento", item.closed_at ? date(item.closed_at) : "N\xE3o informado")}</tbody></table>
${section("Dinheiro", row("Esperado", money2(item.closing_expected_amount || item.opening_amount || 0)) + row("Em caixa", item.closing_counted_amount == null ? "N\xE3o informado" : money2(item.closing_counted_amount)))}
${section("Confer\xEAncia", "", Number(item.difference_amount || 0) === 0 ? "N\xE3o existe nenhuma diferen\xE7a por forma de pagamento." : `Diferen\xE7a conferida: ${money2(item.difference_amount || 0)}`)}
${section("Faturamento", row("Dinheiro", money2(sessionSummary.total_cash_sales || 0)) + row("M\xE1quina de cart\xE3o", money2(sessionSummary.total_card_sales || 0)) + row("Pag. online / Pix", money2(sessionSummary.total_pix_sales || 0)) + row("Total faturado", totalSales, true))}
${section("Faturamento por tipo de venda", row("Delivery", money2(sumBy("delivery"))) + row("Balc\xE3o", money2(sumBy("pos") + sumBy("pickup"))) + row("Mesa", money2(sumBy("table"))))}
${section("Motoboys", row("Entregas", sessionSummary.total_delivery_count || 0) + row("Taxas de entrega", money2(sessionSummary.total_delivery_fees || 0), true) + row("Total a repassar", money2(sessionSummary.total_motoboy_payable || 0)))}
${section("Caixa", row("Abertura (+)", money2(item.opening_amount || 0)) + row("Vendas (+)", money2(sessionSummary.total_cash_sales || 0)) + row("Retiradas (-)", money2(cashOut)) + row("Suprimento (+)", money2(sessionSummary.total_reinforcement || 0)) + row("Dinheiro em caixa", money2(cashIn - cashOut + Number(item.opening_amount || 0)), true))}
${section("Resumo geral", row("Total faturado (inclui taxas)", totalSales, true) + row("Taxas de entrega (inclusas)", money2(sessionSummary.total_delivery_fees || 0)))}
<p class="note">As taxas de entrega j\xE1 est\xE3o inclu\xEDdas no total faturado e n\xE3o devem ser somadas novamente.</p>
<p class="note">Confiro que as informa\xE7\xF5es acima foram conferidas conforme o movimento do caixa.</p>
</main>
<div class="actions"><button id="cash-closing-print" type="button" disabled>Imprimir / salvar PDF</button><button id="cash-closing-close" type="button">Fechar</button></div>
<p id="cash-closing-print-error" role="alert" hidden></p>
<script>(${initializeCashClosingPrint.toString()})();<\/script>
</body></html>`;
}

// hotfix-performance/CashRegister-ui-redesign.jsx
var jsx = (type, props) => runtime.jsx(type, props);
var movementLabels = {
  sale_cash: "Venda em dinheiro",
  sale_pix: "Venda em Pix",
  sale_card: "Venda em cart\xE3o",
  sale_ifood: "Venda iFood",
  sale_99food: "Venda 99",
  change_given: "Troco registrado",
  sangria: "Sangria",
  reinforcement: "Refor\xE7o de caixa",
  withdrawal: "Retirada manual",
  adjustment: "Ajuste manual",
  refund: "Estorno",
  employee_voucher: "Vale ou adiantamento",
  expense_purchase: "Despesa"
};
var typeOptions = [
  { value: "reinforcement", label: "Refor\xE7o de caixa" },
  { value: "sangria", label: "Sangria" },
  { value: "withdrawal", label: "Retirada manual" },
  { value: "adjustment", label: "Ajuste manual" },
  { value: "sale_ifood", label: "Venda iFood" },
  { value: "sale_99food", label: "Venda 99" }
];
var typeHelp = {
  reinforcement: "Coloca dinheiro na gaveta e aumenta o esperado.",
  sangria: "Retira dinheiro para dep\xF3sito ou guarda e reduz o esperado.",
  withdrawal: "Outra sa\xEDda autorizada e documentada; reduz o esperado.",
  adjustment: "Corre\xE7\xE3o excepcional; exige motivo e fica registrada no hist\xF3rico.",
  sale_ifood: "Registra o faturamento informado do iFood; soma na receita, mas n\xE3o entra na gaveta.",
  sale_99food: "Registra o faturamento informado da 99; soma na receita, mas n\xE3o entra na gaveta."
};
var originLabel = (value) => ({ delivery: "Delivery", pos: "PDV", pickup: "Retirada", table: "Mesa", ifood: "iFood", "99food": "99" })[value] || "Manual";
var movementKind = (movement) => movementLabels[movement.type] || movement.type;
var expenseCategories = [{ value: "purchase", label: "Compras" }, { value: "employee", label: "Funcion\xE1rios" }, { value: "ads", label: "Marketing" }, { value: "other", label: "Outros" }];
var expensePaymentOptions = [{ value: "money", label: "Dinheiro da gaveta" }, { value: "pix", label: "Pix" }, { value: "card", label: "Cart\xE3o" }, { value: "transfer", label: "Transfer\xEAncia" }, { value: "other", label: "Outro dinheiro" }];
function Metric({ label, value, detail, tone = "text-white" }) {
  return jsx("div", { className: "rounded-xl border border-dark-700 bg-dark-950/60 px-4 py-3", children: [
    jsx("p", { className: "text-xs text-gray-500", children: label }),
    jsx("p", { className: `mt-1 text-xl font-bold ${tone}`, children: value }),
    detail && jsx("p", { className: "mt-1 text-[11px] text-gray-500", children: detail })
  ] });
}
function CashRegister() {
  const { user } = useAuth();
  const printWindow = React.useRef(null);
  const printLoading = React.useRef(false);
  const [session, setSession] = React.useState(null);
  const [sessions, setSessions] = React.useState([]);
  const [movements, setMovements] = React.useState([]);
  const [summary, setSummary] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState(null);
  const [panel, setPanel] = React.useState(null);
  const [showAll, setShowAll] = React.useState(false);
  const [filter, setFilter] = React.useState("all");
  const [originFilter, setOriginFilter] = React.useState("all");
  const [view, setView] = React.useState("cash");
  const [expenses, setExpenses] = React.useState([]);
  const [expenseTotal, setExpenseTotal] = React.useState(0);
  const [expenseDescription, setExpenseDescription] = React.useState("");
  const [expenseCategory, setExpenseCategory] = React.useState("purchase");
  const [expenseAmount, setExpenseAmount] = React.useState("");
  const [expenseDate, setExpenseDate] = React.useState((/* @__PURE__ */ new Date()).toISOString().slice(0, 10));
  const [expensePayment, setExpensePayment] = React.useState("money");
  const [expenseResponsible, setExpenseResponsible] = React.useState("");
  const [expenseNotes, setExpenseNotes] = React.useState("");
  const [expenseListCategory, setExpenseListCategory] = React.useState("all");
  const [expenseListPayment, setExpenseListPayment] = React.useState("all");
  const [opening, setOpening] = React.useState("");
  const [openingNote, setOpeningNote] = React.useState("");
  const [movementType, setMovementType] = React.useState("reinforcement");
  const [movementAmount, setMovementAmount] = React.useState("");
  const [movementNote, setMovementNote] = React.useState("");
  const [counted, setCounted] = React.useState("");
  const [closingNote, setClosingNote] = React.useState("");
  const reload = React.useCallback(async () => {
    try {
      setLoading(true);
      const current = await getCurrent();
      const monthStart = /* @__PURE__ */ new Date();
      monthStart.setDate(1);
      const [history, rows, totals, expenseResult] = await Promise.all([
        getSessions({ limit: 30 }),
        getMovements({ sessionId: current?.id, limit: 200 }),
        getSummary(current?.id),
        api(`/store/expenses?date_from=${monthStart.toISOString().slice(0, 10)}&date_to=${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}&limit=200`)
      ]);
      setSession(current);
      setSessions(history);
      setMovements(rows);
      setSummary(totals);
      setExpenses(expenseResult.expenses || []);
      setExpenseTotal(Number(expenseResult.total_cents || 0) / 100);
      setError(null);
    } catch (exception) {
      setError(exception.message || "N\xE3o foi poss\xEDvel carregar o caixa.");
    } finally {
      setLoading(false);
    }
  }, []);
  React.useEffect(() => {
    reload();
  }, [reload]);
  React.useEffect(() => {
    if (user?.id && !expenseResponsible) setExpenseResponsible(user.id);
  }, [user?.id, expenseResponsible]);
  const expected = Number(summary?.expected_cash_balance || session?.opening_amount || 0);
  const countedValue = Number(counted || 0);
  const difference = counted === "" ? null : countedValue - expected;
  const visibleMovements = movements.filter((row) => (filter === "all" || row.type === filter) && (originFilter === "all" || row.origin === originFilter)).slice(0, showAll ? 200 : 8);
  const movementOptions = [{ value: "all", label: "Todos os tipos" }, ...Object.entries(movementLabels).map(([value, label]) => ({ value, label }))];
  const originOptions = [{ value: "all", label: "Todas as origens" }, { value: "pos", label: "PDV / Balc\xE3o" }, { value: "table", label: "Mesa" }, { value: "delivery", label: "Delivery" }, { value: "pickup", label: "Retirada" }, { value: "ifood", label: "iFood" }, { value: "99food", label: "99" }, { value: "other", label: "Manual" }];
  const salesByOrigin = ["pos", "table", "delivery"].map((origin) => [origin, movements.filter((row) => row.origin === origin && ["sale_cash", "sale_pix", "sale_card"].includes(row.type)).reduce((total, row) => total + Number(row.amount || 0), 0)]);
  const visibleExpenses = expenses.filter((expense) => (expenseListCategory === "all" || expense.category === expenseListCategory) && (expenseListPayment === "all" || expense.payment_method === expenseListPayment));
  const visibleExpenseTotal = visibleExpenses.reduce((total, expense) => total + Number(expense.amount_brl || 0), 0);
  const amountFor = (row) => {
    const outgoing = ["sangria", "withdrawal", "refund", "employee_voucher", "expense_purchase", "expense_employee", "expense_ads", "expense_other"].includes(row.type);
    return `${outgoing ? "\u2212" : "+"} ${money(row.amount || 0)}`;
  };
  const run = async (action, successMessage) => {
    try {
      setBusy(true);
      const result = await action();
      if (result?.success === false) return;
      toast.success(successMessage);
      await reload();
      setPanel(null);
    } catch (exception) {
      toast.error(exception.message || "N\xE3o foi poss\xEDvel concluir a opera\xE7\xE3o.");
    } finally {
      setBusy(false);
    }
  };
  const createSession = () => run(() => openSession({ openingAmount: opening, notes: openingNote, userId: user?.id }), "Caixa aberto com sucesso");
  const createMovement = () => {
    if (!movementAmount || !movementNote.trim()) return toast.error("Informe o valor e o motivo da movimenta\xE7\xE3o.");
    const platformSale = ["sale_ifood", "sale_99food"].includes(movementType);
    return run(() => addMovement({ cashSessionId: session.id, type: movementType, amount: movementAmount, affectsPhysicalCash: !platformSale, origin: movementType === "sale_ifood" ? "ifood" : movementType === "sale_99food" ? "99food" : void 0, userId: user?.id, notes: movementNote.trim() }), "Movimenta\xE7\xE3o registrada");
  };
  const createExpense = () => {
    if (!expenseDescription.trim() || !expenseAmount || !expenseDate || !expenseResponsible.trim()) return toast.error("Informe descri\xE7\xE3o, valor, data e respons\xE1vel.");
    return run(() => api("/store/expenses", { method: "POST", body: { expense: { description: expenseDescription.trim(), category: expenseCategory, amount_cents: Math.round(Number(expenseAmount) * 100), expense_date: expenseDate, payment_method: expensePayment, responsible_id: expenseResponsible.trim(), notes: expenseNotes.trim() } } }), "Despesa registrada").then(() => {
      setExpenseDescription("");
      setExpenseAmount("");
      setExpenseNotes("");
      setPanel(null);
    });
  };
  const confirmClose = () => {
    if (counted === "") return toast.error("Informe o dinheiro contado.");
    if (difference !== 0 && !closingNote.trim()) return toast.error("Informe a justificativa da diferen\xE7a.");
    if (!window.confirm(`Confirmar fechamento com ${money(countedValue)} contado e diferen\xE7a de ${money(difference)}?`)) return;
    return run(() => closeSession({ cashSessionId: session.id, countedAmount: countedValue, userId: user?.id, notes: closingNote.trim() }), "Caixa fechado com sucesso");
  };
  const printSession = async (item) => {
    if (printLoading.current) {
      if (printWindow.current && !printWindow.current.closed) printWindow.current.focus();
      return;
    }
    const popup = window.open("", "cash-closing-print", "width=420,height=720");
    if (!popup) return toast.error("Permita a janela de impress\xE3o no navegador.");
    printWindow.current = popup;
    printLoading.current = true;
    try {
      popup.document.open();
      popup.document.write('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Carregando fechamento</title></head><body style="font-family:Arial,sans-serif;background:#fff;color:#000"><p role="status">Carregando fechamento...</p></body></html>');
      popup.document.close();
      const [sessionSummary, sessionMovements] = await Promise.all([
        getSummary(item.id),
        getMovements({ sessionId: item.id, limit: 500 })
      ]);
      if (popup.closed) return;
      const receipt = new Blob([buildCashClosingPrintDocument({ item, sessionSummary, sessionMovements, money })], { type: "text/html;charset=utf-8" });
      const receiptUrl = URL.createObjectURL(receipt);
      try {
        popup.location.replace(receiptUrl);
      } catch (exception) {
        URL.revokeObjectURL(receiptUrl);
        throw exception;
      }
      window.setTimeout(() => URL.revokeObjectURL(receiptUrl), 6e4);
      popup.focus();
    } catch (_) {
      if (!popup.closed) popup.close();
      return toast.error("N\xE3o foi poss\xEDvel carregar os dados do fechamento.");
    } finally {
      printLoading.current = false;
    }
  };
  const steps = (current) => jsx("div", { className: "flex flex-wrap gap-2", children: [
    jsx("span", { className: `rounded-lg px-3 py-2 text-xs font-semibold ${current === "open" ? "bg-yellow-400 text-black" : "bg-dark-800 text-gray-400"}`, children: current === "open" ? "1. Abrir caixa" : "\u2713 1. Abrir caixa" }),
    jsx("span", { className: `rounded-lg px-3 py-2 text-xs font-semibold ${current === "operate" ? "bg-green-900/70 text-green-300" : "bg-dark-800 text-gray-400"}`, children: "2. Operar caixa" }),
    jsx("span", { className: `rounded-lg px-3 py-2 text-xs font-semibold ${current === "close" ? "bg-orange-600 text-white" : "bg-dark-800 text-gray-400"}`, children: "3. Conferir e fechar" })
  ] });
  if (loading) return jsx("div", { className: "flex items-center justify-center py-24 text-gray-400", children: [jsx(Spinner, { size: 18, className: "mr-2 animate-spin" }), "Carregando caixa..."] });
  if (error) return jsx("div", { className: "rounded-xl border border-red-800 bg-red-950/30 p-5 text-red-200", children: error });
  if (!session) return jsx("div", { className: "space-y-5", children: [
    jsx("header", { className: "flex flex-col gap-4 border-b border-dark-700 pb-5 md:flex-row md:items-end md:justify-between", children: [jsx("div", { children: [jsx("div", { className: "flex items-center gap-3", children: [jsx("h1", { className: "text-2xl font-bold text-white", children: "Caixa operacional" }), jsx(Badge, { variant: "default", children: "Fechado" })] }), jsx("p", { className: "mt-1 text-sm text-gray-400", children: "Nenhum caixa aberto neste momento." })] }), jsx("span", { className: "text-sm text-gray-500", children: "Hist\xF3rico de caixas" })] }),
    steps("open"),
    jsx("div", { className: "grid gap-4 lg:grid-cols-[1.15fr_.85fr]", children: [
      jsx(Card, { className: "border-yellow-700/60", children: jsx(CardBody, { className: "space-y-4 p-5", children: [jsx("div", { children: [jsx("p", { className: "text-xs font-semibold uppercase tracking-wide text-yellow-300", children: "Abertura do turno" }), jsx("h2", { className: "mt-1 text-xl font-bold text-white", children: "Abrir caixa" }), jsx("p", { className: "mt-1 text-sm text-gray-400", children: "Informe o dinheiro f\xEDsico dispon\xEDvel para come\xE7ar." })] }), jsx(Input, { label: "Dinheiro inicial", type: "number", min: "0", step: "0.01", value: opening, onChange: (event) => setOpening(event.target.value) }), jsx(Input, { label: "Observa\xE7\xE3o", value: openingNote, onChange: (event) => setOpeningNote(event.target.value) }), jsx(Button, { className: "w-full", onClick: createSession, loading: busy, children: [jsx(Plus, { size: 16, className: "mr-2" }), "Abrir caixa"] })] }) }),
      jsx(Card, { children: jsx(CardBody, { className: "space-y-3 p-5", children: [jsx("h2", { className: "font-bold text-white", children: "Antes de abrir" }), jsx("p", { className: "text-sm leading-6 text-gray-400", children: "O operador respons\xE1vel ficar\xE1 registrado com a data e o valor inicial. Depois da abertura, aparecem as movimenta\xE7\xF5es e o fechamento." }), jsx(Metric, { label: "Respons\xE1vel", value: user?.name || user?.email || "Usu\xE1rio atual", detail: "Ser\xE1 registrado na abertura" })] }) })
    ] }),
    jsx(Card, { children: [jsx(CardHeader, { className: "p-4", children: [jsx("h2", { className: "font-bold text-white", children: "Hist\xF3rico de caixas" }), jsx("p", { className: "mt-1 text-xs text-gray-500", children: "Consulte os fechamentos anteriores e os valores conferidos." })] }), jsx(CardBody, { className: "p-0", children: sessions.length ? jsx("div", { className: "divide-y divide-dark-800", children: sessions.map((item) => jsx("div", { className: "flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm", children: [jsx("div", { children: [jsx("p", { className: "font-semibold text-gray-200", children: new Date(item.opened_at).toLocaleString("pt-BR") }), jsx("p", { className: "mt-1 text-xs text-gray-500", children: `Esperado: ${money(item.closing_expected_amount || item.opening_amount || 0)} \xB7 Contado: ${item.closing_counted_amount == null ? "N\xE3o informado" : money(item.closing_counted_amount)}` }), jsx("p", { className: "mt-1 text-xs text-gray-500", children: `Diferen\xE7a: ${money(item.difference_amount || 0)}` })] }), jsx("div", { className: "flex items-center gap-2 text-right", children: [jsx(Badge, { variant: item.status === "open" ? "success" : "default", children: item.status === "open" ? "Aberto" : "Fechado" }), jsx(Button, { variant: "outline", size: "sm", onClick: () => printSession(item), children: "Imprimir" })] })] }, item.id)) }) : jsx("p", { className: "p-5 text-sm text-gray-500", children: "Nenhum fechamento encontrado." }) })] })
  ] });
  if (view === "help") return jsx("div", { className: "space-y-5", children: [
    jsx("header", { className: "flex flex-wrap items-start justify-between gap-3 border-b border-dark-700 pb-5", children: [jsx("div", { children: [jsx("p", { className: "text-xs font-semibold uppercase tracking-wide text-yellow-300", children: "Ajuda do operador" }), jsx("h1", { className: "mt-1 text-2xl font-bold text-white", children: "Como funciona o caixa" }), jsx("p", { className: "mt-1 text-sm text-gray-400", children: "Resumo r\xE1pido das regras usadas pelo Lanche do 2R." })] }), jsx(Button, { variant: "outline", size: "sm", onClick: () => setView("cash"), children: "Voltar ao caixa" })] }),
    jsx(Card, { children: jsx(CardBody, { className: "space-y-5 p-5 text-sm text-gray-300", children: [jsx("section", { children: [jsx("h2", { className: "font-bold text-white", children: "Sess\xE3o do caixa" }), jsx("p", { className: "mt-1 leading-6", children: "Abra uma sess\xE3o com o dinheiro inicial. Ela re\xFAne PDV/Balc\xE3o, Delivery e Mesa. Ao final, confira o dinheiro contado, justifique diferen\xE7as e confirme o fechamento." })] }), jsx("section", { children: [jsx("h2", { className: "font-bold text-white", children: "Quando a venda entra" }), jsx("p", { className: "mt-1 leading-6", children: "PDV/Balc\xE3o e Delivery entram quando o pedido \xE9 finalizado. Mesa entra quando o atendente escolhe a forma realmente recebida e confirma \u201CMarcar paga e liberar mesa\u201D. Salvar comanda, enviar \xE0 cozinha, imprimir conta e solicitar fechamento n\xE3o lan\xE7am venda." })] }), jsx("section", { children: [jsx("h2", { className: "font-bold text-white", children: "Gaveta, Pix e cart\xE3o" }), jsx("p", { className: "mt-1 leading-6", children: "Dinheiro esperado \xE9 o que deve estar fisicamente na gaveta. Pix e cart\xE3o aparecem nos recebimentos da sess\xE3o, mas n\xE3o aumentam a gaveta. Pix aprovado em pedido ainda em andamento fica separado at\xE9 a finaliza\xE7\xE3o." })] }), jsx("section", { children: [jsx("h2", { className: "font-bold text-white", children: "Movimenta\xE7\xF5es" }), jsx("p", { className: "mt-1 leading-6", children: "Refor\xE7o aumenta a gaveta; sangria e retirada reduzem; ajuste \xE9 excepcional e exige justificativa. Despesa paga com dinheiro da gaveta reduz o esperado e fica vinculada \xE0 despesa. Pix, cart\xE3o, transfer\xEAncia e outro dinheiro n\xE3o reduzem a gaveta." })] }), jsx("div", { className: "flex flex-wrap gap-2", children: [jsx(Button, { onClick: () => {
      setView("cash");
      setPanel("movement");
    }, children: "Registrar movimenta\xE7\xE3o" }), jsx(Button, { variant: "outline", onClick: () => {
      setView("cash");
      setPanel("expense");
    }, children: "Registrar despesa" }), jsx(Button, { variant: "warning", onClick: () => {
      setView("cash");
      setPanel("close");
    }, children: "Conferir e fechar" })] })] }) })
  ] });
  return jsx("div", { className: "space-y-5", children: [
    jsx("header", { className: "flex flex-col gap-3 border-b border-dark-700 pb-5 md:flex-row md:items-start md:justify-between", children: [
      jsx("div", { children: [jsx("div", { className: "flex items-center gap-3", children: [jsx("h1", { className: "text-2xl font-bold text-white", children: "Caixa operacional" }), jsx(Badge, { variant: "success", children: "Aberto" })] }), jsx("p", { className: "mt-1 text-sm text-gray-400", children: `${new Date(session.opened_at).toLocaleString("pt-BR")} \xB7 ${session.opened_by?.name || user?.name || "Operador atual"}` })] }),
      jsx("div", { className: "flex flex-wrap gap-2", children: [jsx(Button, { variant: "outline", size: "sm", onClick: () => setView("help"), children: "Como funciona o caixa" }), jsx(Button, { variant: "outline", size: "sm", onClick: () => exportCsv(movements, "movimentacoes_caixa", [], "Caixa"), children: [jsx(Download, { size: 14, className: "mr-1.5" }), "Exportar"] }), jsx(Button, { variant: "outline", size: "sm", onClick: reload, children: "Atualizar" })] })
    ] }),
    steps(panel === "close" ? "close" : "operate"),
    jsx("div", { className: "grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_.8fr]", children: [
      jsx(Card, { className: "border-green-700/70", children: jsx(CardBody, { className: "p-5", children: [jsx("div", { className: "flex items-start justify-between gap-3", children: [jsx("div", { children: [jsx("p", { className: "text-xs font-semibold uppercase tracking-wide text-green-300", children: "Dinheiro f\xEDsico esperado" }), jsx("p", { className: "mt-2 text-4xl font-bold text-white", children: money(expected) }), jsx("p", { className: "mt-1 text-sm text-gray-400", children: "Valor que deve estar na gaveta agora" })] }), jsx(Wallet, { className: "text-green-300", size: 28 })] }), jsx("div", { className: "mt-5 divide-y divide-dark-700 rounded-lg border border-dark-700", children: [
        ["Fundo inicial", money(session.opening_amount || 0)],
        ["Vendas em dinheiro", `+ ${money(summary?.total_cash_sales || 0)}`],
        ["Entradas manuais", `+ ${money(Number(summary?.total_reinforcement || 0) + Number(summary?.total_adjustment || 0))}`],
        ["Vales e adiantamentos", `\u2212 ${money(summary?.total_employee_voucher || 0)}`],
        ["Sangrias, retiradas e estornos", `\u2212 ${money(Number(summary?.total_sangria || 0) + Number(summary?.total_withdrawal || 0) + Number(summary?.total_refunds || 0))}`]
      ].map(([label, value]) => jsx("div", { className: "flex items-center justify-between px-3 py-2.5 text-sm", children: [jsx("span", { className: "text-gray-400", children: label }), jsx("b", { className: "text-gray-200", children: value })] }, label)) }), jsx("p", { className: "mt-3 text-xs text-gray-500", children: "O troco fica registrado para auditoria; como a venda em dinheiro j\xE1 \xE9 l\xEDquida, ele n\xE3o \xE9 subtra\xEDdo duas vezes." })] }) }),
      jsx(Card, { children: jsx(CardBody, { className: "flex flex-col justify-between gap-5 p-5", children: [jsx("div", { children: [jsx("h2", { className: "font-bold text-white", children: "A\xE7\xF5es do caixa" }), jsx("p", { className: "mt-1 text-sm text-gray-400", children: panel ? "Conclua ou cancele a opera\xE7\xE3o abaixo." : "Escolha a opera\xE7\xE3o do turno." })] }), jsx("div", { className: "grid gap-2 sm:grid-cols-3", children: [jsx(Button, { onClick: () => setPanel(panel === "movement" ? null : "movement"), children: [jsx(Plus, { size: 16, className: "mr-2" }), "Registrar movimenta\xE7\xE3o"] }), jsx(Button, { variant: "outline", onClick: () => setPanel(panel === "expense" ? null : "expense"), children: "Registrar despesa" }), jsx(Button, { variant: "warning", onClick: () => setPanel(panel === "close" ? null : "close"), children: [jsx(Lock, { size: 16, className: "mr-2" }), "Conferir e fechar"] })] })] }) })
    ] }),
    jsx("div", { className: "grid grid-cols-2 gap-3 md:grid-cols-9", children: [jsx(Metric, { label: "Receita registrada", value: money(summary?.total_sales || 0), detail: "Vendas informadas, antes das taxas", tone: "text-yellow-300" }), jsx(Metric, { label: "Dinheiro vendido", value: money(summary?.total_cash_sales || 0) }), jsx(Metric, { label: "Troco registrado", value: money(summary?.total_change_given || 0), detail: "Auditoria, n\xE3o soma na gaveta" }), jsx(Metric, { label: "Vendas Pix finalizadas", value: money(summary?.total_pix_sales || 0), tone: "text-blue-300" }), jsx(Metric, { label: "Pix em andamento", value: money(summary?.total_pix_received_pending || 0), detail: "Pedido ainda n\xE3o finalizado", tone: "text-blue-300" }), jsx(Metric, { label: "Cart\xE3o recebido", value: money(summary?.total_card_sales || 0), tone: "text-purple-300" }), jsx(Metric, { label: "iFood / 99", value: money((summary?.total_ifood_sales || 0) + (summary?.total_99food_sales || 0)), detail: `${money(summary?.total_ifood_sales || 0)} iFood \xB7 ${money(summary?.total_99food_sales || 0)} 99`, tone: "text-orange-300" }), jsx(Metric, { label: "Entregas", value: summary?.total_delivery_count || 0, detail: "Nesta sess\xE3o", tone: "text-blue-300" }), jsx(Metric, { label: "Taxas dos motoboys", value: money(summary?.total_delivery_fees || 0), detail: "Total a repassar", tone: "text-orange-300" })] }),
    jsx(Card, { children: jsx(CardBody, { className: "p-4", children: [jsx("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [jsx("div", { children: [jsx("h2", { className: "font-bold text-white", children: "Vendas por origem" }), jsx("p", { className: "mt-1 text-xs text-gray-500", children: "Somente vendas finalizadas nesta sess\xE3o" })] }), jsx("span", { className: "text-xs text-gray-500", children: "Uma sess\xE3o para todas as origens" })] }), jsx("div", { className: "mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3", children: salesByOrigin.map(([origin, total]) => jsx(Metric, { label: originLabel(origin), value: money(total), tone: origin === "table" ? "text-yellow-300" : origin === "delivery" ? "text-blue-300" : "text-green-300" }, origin)) })] }) }),
    panel === "movement" && jsx(Card, { className: "border-yellow-700/70", children: jsx(CardBody, { className: "space-y-4 p-5", children: [jsx("div", { children: [jsx("p", { className: "text-xs font-semibold uppercase text-yellow-300", children: "Nova movimenta\xE7\xE3o" }), jsx("h2", { className: "mt-1 text-lg font-bold text-white", children: "Registrar movimenta\xE7\xE3o" }), jsx("p", { className: "mt-1 text-sm text-gray-400", children: typeHelp[movementType] })] }), jsx(Select, { label: "Tipo", options: typeOptions, value: movementType, onChange: (event) => setMovementType(event.target.value) }), jsx(Input, { label: "Valor", type: "number", min: "0", step: "0.01", value: movementAmount, onChange: (event) => setMovementAmount(event.target.value) }), jsx(Input, { label: "Motivo obrigat\xF3rio", value: movementNote, onChange: (event) => setMovementNote(event.target.value) }), jsx("div", { className: "flex gap-2", children: [jsx(Button, { onClick: createMovement, loading: busy, children: "Confirmar movimenta\xE7\xE3o" }), jsx(Button, { variant: "outline", onClick: () => setPanel(null), children: "Cancelar" })] })] }) }),
    panel === "expense" && jsx(Card, { className: "border-blue-700/70", children: jsx(CardBody, { className: "space-y-4 p-5", children: [jsx("div", { children: [jsx("p", { className: "text-xs font-semibold uppercase text-blue-300", children: "Controle mensal" }), jsx("h2", { className: "mt-1 text-lg font-bold text-white", children: "Registrar despesa" }), jsx("p", { className: "mt-1 text-sm text-gray-400", children: expensePayment === "money" ? "Pagamento em dinheiro da gaveta: reduz o dinheiro esperado e cria uma sa\xEDda f\xEDsica vinculada." : "Pagamento fora da gaveta: entra no total mensal, sem reduzir o dinheiro esperado." })] }), jsx(Input, { label: "Descri\xE7\xE3o", value: expenseDescription, onChange: (event) => setExpenseDescription(event.target.value) }), jsx(Select, { label: "Categoria", options: expenseCategories, value: expenseCategory, onChange: (event) => setExpenseCategory(event.target.value) }), jsx(Input, { label: "Valor", type: "number", min: "0", step: "0.01", value: expenseAmount, onChange: (event) => setExpenseAmount(event.target.value) }), jsx(Input, { label: "Data", type: "date", value: expenseDate, onChange: (event) => setExpenseDate(event.target.value) }), jsx(Select, { label: "Forma de pagamento", options: expensePaymentOptions, value: expensePayment, onChange: (event) => setExpensePayment(event.target.value) }), jsx(Input, { label: "Respons\xE1vel", value: user?.name || user?.email || "Operador atual", disabled: true }), jsx(Input, { label: "Observa\xE7\xE3o", value: expenseNotes, onChange: (event) => setExpenseNotes(event.target.value) }), jsx("div", { className: "flex gap-2", children: [jsx(Button, { onClick: createExpense, loading: busy, children: "Confirmar despesa" }), jsx(Button, { variant: "outline", onClick: () => setPanel(null), children: "Cancelar" })] })] }) }),
    panel === "close" && jsx(Card, { className: "border-yellow-700/70", children: jsx(CardBody, { className: "space-y-4 p-5", children: [jsx("div", { children: [jsx("p", { className: "text-xs font-semibold uppercase text-yellow-300", children: "Confer\xEAncia final" }), jsx("h2", { className: "mt-1 text-lg font-bold text-white", children: "Conferir e fechar caixa" })] }), jsx("div", { className: "grid gap-3 sm:grid-cols-3", children: [jsx(Metric, { label: "Esperado", value: money(expected) }), jsx(Input, { label: "Contado na gaveta", type: "number", min: "0", step: "0.01", value: counted, onChange: (event) => setCounted(event.target.value) }), jsx(Metric, { label: "Diferen\xE7a", value: difference === null ? "\u2014" : `${difference < 0 ? "\u2212" : "+"} ${money(Math.abs(difference))}`, tone: difference === null || difference === 0 ? "text-white" : "text-yellow-300" })] }), jsx("div", { className: "grid gap-2 text-sm text-gray-400 sm:grid-cols-4", children: [jsx("span", { children: `Dinheiro: ${money(summary?.total_cash_sales || 0)}` }), jsx("span", { children: `Pix: ${money(summary?.total_pix_sales || 0)}` }), jsx("span", { children: `Cart\xE3o: ${money(summary?.total_card_sales || 0)}` }), jsx("span", { className: "text-orange-300", children: `Taxas motoboys: ${money(summary?.total_delivery_fees || 0)} (${summary?.total_delivery_count || 0} entregas)` })] }), difference !== null && difference !== 0 && jsx(Input, { label: "Justificativa obrigat\xF3ria", value: closingNote, onChange: (event) => setClosingNote(event.target.value) }), jsx("div", { className: "flex gap-2", children: [jsx(Button, { variant: "warning", onClick: confirmClose, loading: busy, children: "Confirmar fechamento" }), jsx(Button, { variant: "outline", onClick: () => setPanel(null), children: "Voltar" })] })] }) }),
    jsx(Card, { children: [jsx(CardHeader, { className: "flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between", children: [jsx("div", { children: [jsx("h2", { className: "font-bold text-white", children: "Movimenta\xE7\xF5es deste caixa" }), jsx("p", { className: "mt-1 text-xs text-gray-500", children: `${movements.length} registros \xB7 somente sess\xE3o atual` })] }), jsx("div", { className: "grid grid-cols-1 gap-2 sm:grid-cols-2", children: [jsx(Select, { options: movementOptions, value: filter, onChange: (event) => setFilter(event.target.value) }), jsx(Select, { options: originOptions, value: originFilter, onChange: (event) => setOriginFilter(event.target.value) })] })] }), jsx(CardBody, { className: "p-0", children: visibleMovements.length ? jsx("div", { className: "divide-y divide-dark-800", children: visibleMovements.map((row) => jsx("div", { className: "grid gap-2 px-4 py-3 md:grid-cols-[1fr_auto] md:items-center", children: [jsx("div", { children: [jsx("div", { className: "flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold text-gray-200", children: [jsx("span", { children: movementKind(row) }), jsx("span", { className: "text-xs font-normal text-gray-500", children: `${new Date(row.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} \xB7 ${originLabel(row.origin)}` }), row.orders?.order_number && jsx("span", { className: "text-xs font-normal text-gray-500", children: `Pedido #${row.orders.order_number}` })] }), jsx("p", { className: "mt-1 text-xs text-gray-500", children: `${row.operator?.name || row.operator?.email || "Operador n\xE3o informado"}${row.notes ? ` \xB7 ${row.notes}` : ""}` })] }), jsx("strong", { className: row.type === "sale_pix" || row.type === "sale_card" || row.type === "sale_cash" || row.type === "reinforcement" ? "text-green-300" : "text-gray-200", children: amountFor(row) })] }, row.id)) }) : jsx("p", { className: "p-8 text-center text-sm text-gray-500", children: "Nenhuma movimenta\xE7\xE3o encontrada nesta sess\xE3o." }) }), jsx("div", { className: "flex justify-end border-t border-dark-700 p-3", children: jsx(Button, { variant: "outline", size: "sm", onClick: () => setShowAll(!showAll), children: showAll ? "Mostrar menos" : "Ver lista completa" }) })] }),
    jsx(Card, { children: [jsx(CardHeader, { className: "flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between", children: [jsx("div", { children: [jsx("h2", { className: "font-bold text-white", children: "Despesas do m\xEAs" }), jsx("p", { className: "mt-1 text-xs text-gray-500", children: `${visibleExpenses.length} registros \xB7 total ${money(visibleExpenseTotal || expenseTotal)}` })] }), jsx("div", { className: "grid grid-cols-1 gap-2 sm:grid-cols-2", children: [jsx(Select, { options: [{ value: "all", label: "Todas as categorias" }, ...expenseCategories], value: expenseListCategory, onChange: (event) => setExpenseListCategory(event.target.value) }), jsx(Select, { options: [{ value: "all", label: "Todas as formas" }, ...expensePaymentOptions], value: expenseListPayment, onChange: (event) => setExpenseListPayment(event.target.value) })] })] }), jsx(CardBody, { className: "p-0", children: visibleExpenses.length ? jsx("div", { className: "divide-y divide-dark-800", children: visibleExpenses.slice(0, 8).map((expense) => jsx("div", { className: "flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm", children: [jsx("div", { children: [jsx("b", { className: "text-gray-200", children: expense.description }), jsx("p", { className: "mt-1 text-xs text-gray-500", children: `${expense.category} \xB7 ${expense.payment_method} \xB7 ${expense.expense_date}${expense.affects_physical_cash ? " \xB7 reduz a gaveta" : " \xB7 fora da gaveta"}` })] }), jsx("strong", { className: expense.affects_physical_cash ? "text-yellow-300" : "text-blue-300", children: money(expense.amount_brl || 0) })] }, expense.id)) }) : jsx("p", { className: "p-5 text-sm text-gray-500", children: "Nenhuma despesa encontrada neste filtro." }) })] }),
    jsx(Card, { children: [jsx(CardHeader, { className: "p-4", children: [jsx("h2", { className: "font-bold text-white", children: "Hist\xF3rico de caixas anteriores" }), jsx("p", { className: "mt-1 text-xs text-gray-500", children: "Consulte os valores do caixa e o faturamento de cada sess\xE3o." })] }), jsx(CardBody, { className: "p-0", children: sessions.filter((item) => item.id !== session.id).length ? jsx("div", { className: "divide-y divide-dark-800", children: sessions.filter((item) => item.id !== session.id).map((item) => jsx("div", { className: "flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm", children: [jsx("div", { children: [jsx("p", { className: "text-gray-400", children: new Date(item.opened_at).toLocaleString("pt-BR") }), jsx("p", { className: "mt-1 text-xs text-gray-500", children: `Dinheiro esperado: ${money(item.closing_expected_amount || item.opening_amount || 0)} \xB7 Faturamento: ${money(item.movements_summary?.total_sales || 0)}` })] }), jsx("div", { className: "flex items-center gap-2", children: [jsx(Badge, { variant: item.status === "open" ? "success" : "default", children: item.status === "open" ? "Aberto" : "Fechado" }), jsx(Button, { variant: "outline", size: "sm", onClick: () => printSession(item), children: "Imprimir" })] })] }, item.id)) }) : jsx("p", { className: "p-5 text-sm text-gray-500", children: "Nenhuma sess\xE3o anterior encontrada." }) })] })
  ] });
}
var CashRegister_ui_redesign_default = CashRegister;
export {
  CashRegister_ui_redesign_default as default
};
