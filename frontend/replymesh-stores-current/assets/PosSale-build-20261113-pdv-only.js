import {
  r as a,
  j as e,
  ag as oe,
  v as U,
  h as ce,
  X as M,
  b as Y,
  T as ie,
  M as de,
  P as xe,
  U as me,
  ab as ue,
  w as pe,
  aw as he,
  a5 as be,
  J as fe,
  n as ge,
  f as ye,
  u as H,
  p as je,
} from "./ui-build-20260617-status-hotfix-DWzSzNm5.js";
import {
  R as W,
  c as Ne,
  j as we,
  d as ve,
} from "./index-build-20260617-status-hotfix-Cmk8j6gh.js";
import { g as J } from "./cashRegister-build-20260617-status-hotfix-x6LBeFl0.js";
import { L as ke } from "./react-build-20260617-status-hotfix-pp2Z_rOE.js";
const _e = async ({
    items: s,
    paymentMethod: p,
    discountCents: x = 0,
    discountPercent: h = 0,
    changeForCents: i = 0,
    customerName: c = "",
    customerPhone: m = "",
    orderType: orderType = "pos",
    deliveryFeeCents: deliveryFeeCents = 0,
    address: address = {},
    notes: N = "",
  }) =>
    (
      await W("/store/pos/sale", {
        method: "POST",
        body: {
          items: s.map((u) => ({
            product_id: u.product_id,
            quantity: u.quantity,
            unit_price_cents: u.unit_price_cents,
            selected_options: u.selected_options || [],
            notes: u.notes || null,
          })),
          payment_method: p,
          discount_cents: x,
          discount_percent: h > 0 ? h : void 0,
          change_for_cents: i,
          customer_name: c || void 0,
          customer_phone: m || void 0,
          order_type: orderType,
          delivery_fee_cents: deliveryFeeCents,
          zip_code: address.zip_code || void 0,
          street: address.street || void 0,
          number: address.number || void 0,
          complement: address.complement || void 0,
          neighborhood: address.neighborhood || void 0,
          city: address.city || void 0,
          state: address.state || void 0,
          reference: address.reference || void 0,
          notes: N || void 0,
        },
      })
    ).order,
  Ce = async (s) => (await W(`/public/${s}/menu`)).menu || [],
  o = (s) =>
    new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format((s || 0) / 100),
  X = { money: "Dinheiro", pix: "Pix", card_on_delivery: "Cartao" },
  Se = { money: fe, pix: be, card_on_delivery: he };
function ze({ sale: s, onClose: p }) {
  const x = a.useRef(),
    h = () => {
      const c = window.open("", "_blank", "width=380,height=600");
      (c.document.write(`
      <html><head><title>Comprovante PDV</title>
      <style>
        body{font-family:monospace;font-size:13px;margin:16px;color:#000}
        h2{text-align:center;margin:0 0 4px}
        .center{text-align:center}
        .sep{border:none;border-top:1px dashed #000;margin:8px 0}
        .row{display:flex;justify-content:space-between}
        .bold{font-weight:bold}
        .footer{text-align:center;margin-top:12px;font-size:11px}
        body{width:72mm;box-sizing:border-box}
        [class*="justify-between"]{display:flex;justify-content:space-between;gap:8px}
        [class*="border-dashed"]{border-top:1px dashed #000!important;margin:8px 0!important}
        [class*="truncate"]{display:block;max-width:54mm!important;white-space:normal;overflow:visible}
        [class*="truncate"]{flex:1}
        .print-section{font-weight:700;margin:8px 0 4px}
        .print-option{font-size:11px;line-height:1.25;margin-left:12px}
        .print-total{font-size:14px;font-weight:700}
        [class*="text-center"]{text-align:center}
        [class*="text-gray"]{color:#000!important}
        [class*="font-bold"]{font-weight:700}
        [class*="text-xs"]{font-size:12px;line-height:1.3}
        [class*="text-"][class*="text-[11px]"]{font-size:11px;line-height:1.25}
        [class*="py-0.5"]{padding:2px 0}
      </style></head><body>
      ${x.current.innerHTML}
      </body></html>
    `),
        c.document.close(),
        c.print());
    },
    i = Math.max(0, (s.change_for_cents || 0) - (s.total_cents || 0));
  return e.jsx("div", {
    className:
      "fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4",
    children: e.jsxs("div", {
      className:
        "w-full max-w-sm rounded-xl border border-dark-700 bg-dark-900 shadow-2xl",
      children: [
        e.jsxs("div", {
          className:
            "flex items-center justify-between border-b border-dark-700 px-4 py-3",
          children: [
            e.jsx("span", {
              className: "font-semibold text-white",
              children: "Comprovante PDV",
            }),
            e.jsxs("div", {
              className: "flex gap-2",
              children: [
                e.jsxs("button", {
                  onClick: h,
                  className:
                    "flex items-center gap-1.5 rounded-lg bg-dark-800 px-3 py-1.5 text-xs text-gray-200 hover:bg-dark-700",
                  children: [e.jsx(je, { size: 13 }), " Imprimir"],
                }),
                e.jsx("button", {
                  onClick: p,
                  className: "rounded-lg p-1.5 text-gray-400 hover:bg-dark-800",
                  children: e.jsx(M, { size: 16 }),
                }),
              ],
            }),
          ],
        }),
        e.jsxs("div", {
          ref: x,
          className: "px-4 py-3 text-sm text-gray-200 font-mono",
          children: [
            e.jsx("h2", {
              className: "text-center text-base font-bold text-white mb-0.5",
              children: `PEDIDO #${s.order_number}`,
            }),
            e.jsx("p", {
              className: "text-center text-[11px] text-gray-400 mb-2",
              children: s.store_name,
            }),
            e.jsx("hr", { className: "border-dashed border-dark-600 my-2" }),
            e.jsxs("div", {
              className: "text-xs text-gray-400",
              children: [
                e.jsxs("div", { children: [e.jsx("strong", { children: "Cliente: " }), s.customer_name || "Balcao"] }),
                e.jsxs("div", { children: [e.jsx("strong", { children: "Telefone: " }), s.customer_phone || "-"] }),
                e.jsxs("div", { children: [e.jsx("strong", { children: "Tipo: " }), s.order_type === "delivery" ? "Entrega" : "PDV / Balcao"] }),
                e.jsxs("div", { children: [e.jsx("strong", { children: "Data: " }), new Date(s.created_at).toLocaleString("pt-BR")] }),
                s.attendant && e.jsxs("div", { children: [e.jsx("strong", { children: "Atendente: " }), s.attendant] }),
              ],
            }),
            s.order_type === "delivery" &&
              e.jsxs("div", {
                className: "text-xs text-gray-700 mt-1",
                children: [
                  s.customer_phone &&
                    e.jsxs("div", {
                      children: ["Telefone: ", s.customer_phone],
                    }),
                  s.address?.street &&
                    e.jsxs("div", {
                      children: [
                        "Entrega: ",
                        s.address.street,
                        ", ",
                        s.address.number,
                      ],
                    }),
                  s.address?.complement &&
                    e.jsxs("div", {
                      children: ["Compl.: ", s.address.complement],
                    }),
                  s.address?.reference &&
                    e.jsxs("div", {
                      children: ["Ref.: ", s.address.reference],
                    }),
                ],
              }),
            e.jsx("hr", { className: "border-dashed border-dark-600 my-2" }),
            e.jsx("div", { className: "print-section", children: "Itens" }),
            (s.items || []).map((c, m) =>
              e.jsxs(
                "div",
                {
                  className: "flex justify-between text-xs py-0.5",
                  children: [
                    e.jsxs("span", {
                      className: "truncate max-w-[180px]",
                      children: [
                        c.quantity,
                        "x ",
                        c.product_name,
                        Array.isArray(c.selected_options) &&
                          c.selected_options.map((group) =>
                            group?.options?.length
                              ? e.jsx(
                                  "div",
                                  {
                                    className: "text-[11px]",
                                    children: `${group.group_name}: ${group.options.join(", ")}`,
                                  },
                                  `${group.group_name}-${group.options.join("-")}`,
                                )
                              : null,
                          ),
                        c.notes && e.jsx("div", { className: "text-[11px]", children: `Obs.: ${c.notes}` }),
                      ],
                    }),
                    e.jsx("span", { children: o(c.total_price_brl * 100) }),
                  ],
                },
                m,
              ),
            ),
            e.jsx("hr", { className: "border-dashed border-dark-600 my-2" }),
            e.jsxs("div", {
              className: "flex justify-between text-xs text-gray-400",
              children: [
                e.jsx("span", { children: "Subtotal" }),
                e.jsx("span", { children: o(s.subtotal_cents) }),
              ],
            }),
            e.jsxs("div", {
              className: "flex justify-between text-xs text-gray-400",
              children: [
                e.jsx("span", { children: "Taxa" }),
                e.jsx("span", { children: o(s.delivery_fee_cents || 0) }),
              ],
            }),
            s.discount_cents > 0 &&
              e.jsxs("div", {
                className: "flex justify-between text-xs text-green-400",
                children: [
                  e.jsx("span", { children: "Desconto" }),
                  e.jsxs("span", { children: ["-", o(s.discount_cents)] }),
                ],
              }),
            e.jsxs("div", {
              className: "flex justify-between font-bold text-white mt-1 print-total",
              children: [
                e.jsx("span", { children: "TOTAL" }),
                e.jsx("span", { children: o(s.total_cents) }),
              ],
            }),
            e.jsxs("div", {
              className: "flex justify-between text-xs text-gray-400 mt-1",
              children: [
                e.jsxs("span", { children: [e.jsx("strong", { children: "Pagamento: " }), X[s.payment_method] || s.payment_method] }),
                s.change_for_cents > 0 &&
                  e.jsxs("span", {
                    children: ["Recebido: ", o(s.change_for_cents)],
                  }),
              ],
            }),
            i > 0 &&
              e.jsxs("div", {
                className:
                  "flex justify-between text-xs text-yellow-400 font-bold",
                children: [
                  e.jsx("span", { children: "Troco" }),
                  e.jsx("span", { children: o(i) }),
                ],
              }),
            e.jsx("hr", { className: "border-dashed border-dark-600 my-2" }),
            e.jsx("p", {
              className: "text-center text-[11px] text-gray-500",
              children: "Obrigado pela preferencia!",
            }),
          ],
        }),
        e.jsx("div", {
          className: "border-t border-dark-700 px-4 py-3 flex justify-end",
          children: e.jsx("button", {
            onClick: p,
            className:
              "rounded-lg bg-yellow-400 px-4 py-2 text-sm font-bold text-black hover:bg-yellow-300",
            children: "Nova Venda",
          }),
        }),
      ],
    }),
  });
}
function SizePicker({ choice, onClose, onSelect }) {
  const groups = choice.groups || [];
  const [selected, setSelected] = a.useState({});
  const [notes, setNotes] = a.useState("");
  const [touched, setTouched] = a.useState(false);
  const selectedIds = (group) => selected[String(group.id)] || [];
  const minSelect = (group) =>
    group.required
      ? Math.max(Number(group.min_select || 1), 1)
      : Number(group.min_select || 0);
  const maxSelect = (group) => {
    const maximum = Number(group.max_select || 0);
    return maximum > 0 ? maximum : group.group_type === "single" ? 1 : 999;
  };
  const invalidGroup = groups.find((group) => {
    const count = selectedIds(group).length;
    return count < minSelect(group) || count > maxSelect(group);
  });
  const additionalCents = groups.reduce(
    (total, group) =>
      total + (group.items || [])
        .filter((item) => selectedIds(group).includes(item.id))
        .reduce((sum, item) => sum + Number(item.additional_price_cents || 0), 0),
    0,
  );
  const basePrice = Number(
    choice.product.promotional_price_cents || choice.product.price_cents || 0,
  );
  const toggleOption = (group, item) => {
    setTouched(true);
    setSelected((current) => {
      const ids = current[String(group.id)] || [];
      const multiple = group.group_type === "multiple" || maxSelect(group) > 1;
      if (!multiple) {
        if (ids.includes(item.id)) {
          return group.required
            ? current
            : { ...current, [group.id]: [] };
        }
        return { ...current, [group.id]: [item.id] };
      }
      if (ids.includes(item.id)) {
        return { ...current, [group.id]: ids.filter((id) => id !== item.id) };
      }
      if (ids.length >= maxSelect(group)) return current;
      return { ...current, [group.id]: [...ids, item.id] };
    });
  };
  const confirm = () => {
    setTouched(true);
    if (invalidGroup) return;
    const selectedOptions = groups
      .map((group) => ({
        group_name: group.name,
        options: (group.items || [])
          .filter((item) => selectedIds(group).includes(item.id))
          .map((item) => item.name),
      }))
      .filter((group) => group.options.length > 0);
    const selectedOptionIds = groups
      .map((group) => ({ group_id: group.id, item_ids: selectedIds(group) }))
      .filter((group) => group.item_ids.length > 0);
    onSelect({
      selectedOptions,
      selectedOptionIds,
      additionalCents,
      notes: notes.trim(),
    });
  };
  return e.jsx("div", {
    className:
      "fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-4",
    children: e.jsxs("div", {
      className:
        "flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-dark-700 bg-dark-900 shadow-2xl",
      children: [
        e.jsxs("div", {
          className: "overflow-y-auto p-4 sm:p-5",
          children: [
            e.jsx("h2", {
              className: "text-lg font-bold text-white",
              children: "Monte seu produto",
            }),
            e.jsx("p", {
              className: "mt-1 text-sm text-gray-400",
              children: choice.product.name,
            }),
            e.jsx("p", {
              className: "mt-2 text-lg font-bold text-white",
              children: o(basePrice + additionalCents),
            }),
            e.jsxs("div", {
              className: "mt-4 grid gap-3",
              children: groups.map((group) => {
                const ids = selectedIds(group);
                const maximum = maxSelect(group);
                const items = (group.items || []).filter(
                  (item) => item.is_active !== false,
                );
                const showError = touched && ids.length < minSelect(group);
                return e.jsxs(
                  "section",
                  {
                    className: `rounded-lg border p-3 ${showError ? "border-red-600" : "border-dark-700 bg-dark-800/60"}`,
                    children: [
                      e.jsxs("div", {
                        className:
                          "mb-3 flex flex-wrap items-center justify-between gap-2",
                        children: [
                          e.jsxs("div", {
                            children: [
                              e.jsx("h3", {
                                className: "font-semibold text-white",
                                children: group.name,
                              }),
                              e.jsx("p", {
                                className: "text-xs text-gray-400",
                                children:
                                  minSelect(group) > 0
                                    ? `Escolha de ${minSelect(group)} ate ${maximum}`
                                    : `Opcional: escolha ate ${maximum}`,
                              }),
                            ],
                          }),
                          group.required &&
                            e.jsx("span", {
                              className:
                                "rounded-full bg-yellow-400 px-2 py-1 text-[10px] font-bold text-black",
                              children: "Obrigatório",
                            }),
                        ],
                      }),
                      items.length
                        ? e.jsx("div", {
                            className: "grid grid-cols-1 gap-2 sm:grid-cols-2",
                            children: items.map((item) => {
                              const checked = ids.includes(item.id);
                              const blocked =
                                !checked && ids.length >= maximum;
                              return e.jsxs(
                                "button",
                                {
                                  type: "button",
                                  disabled: blocked,
                                  "aria-pressed": checked,
                                  onClick: () => toggleOption(group, item),
                                  className: `flex min-h-11 items-center justify-between rounded-lg border px-3 py-2 text-left text-sm transition-colors ${checked ? "border-yellow-400 bg-yellow-400 text-black" : "border-dark-700 bg-dark-800 text-gray-200 hover:border-yellow-400"} ${blocked ? "cursor-not-allowed opacity-50" : ""}`,
                                  children: [
                                    e.jsx("span", {
                                      className: "font-medium",
                                      children: item.name,
                                    }),
                                    e.jsx("span", {
                                      className: "font-semibold",
                                      children: Number(
                                        item.additional_price_cents || 0,
                                      )
                                        ? `+ ${o(Number(item.additional_price_cents))}`
                                        : checked
                                          ? "Selecionado"
                                          : "",
                                    }),
                                  ],
                                },
                                item.id,
                              );
                            }),
                          })
                        : e.jsx("p", {
                            className: "text-xs text-gray-500",
                            children: "Nenhuma opção ativa neste grupo.",
                          }),
                      showError &&
                        e.jsx("p", {
                          className: "mt-2 text-xs text-red-300",
                          children: `Escolha uma opcao em ${group.name}.`,
                        }),
                    ],
                  },
                  group.id,
                );
              }),
            }),
            e.jsxs("label", {
              className: "mt-4 block",
              children: [
                e.jsx("span", {
                  className: "mb-1 block text-sm font-medium text-gray-200",
                  children: "Observações deste item (opcional)",
                }),
                e.jsx("textarea", {
                  value: notes,
                  maxLength: 500,
                  rows: 2,
                  onChange: (event) => setNotes(event.target.value),
                  placeholder:
                    "Ex.: retirar feijão, molho à parte ou sem cebola",
                  className:
                    "w-full resize-y rounded-lg border border-dark-700 bg-dark-800 px-3 py-2 text-sm text-white placeholder-gray-500 outline-none focus:border-yellow-400",
                }),
              ],
            }),
            invalidGroup &&
              touched &&
              e.jsx("p", {
                className: "mt-2 text-sm text-red-300",
                children: `Confira as opções obrigatórias de ${invalidGroup.name}.`,
              }),
          ],
        }),
        e.jsxs("div", {
          className:
            "flex gap-2 border-t border-dark-700 bg-dark-900 p-3 sm:p-4",
          children: [
            e.jsx("button", {
              type: "button",
              onClick: onClose,
              className:
                "rounded-lg border border-dark-700 px-4 py-3 text-sm text-gray-300 hover:bg-dark-800",
              children: "Cancelar",
            }),
            e.jsx("button", {
              type: "button",
              disabled: Boolean(invalidGroup),
              onClick: confirm,
              className: `flex-1 rounded-lg px-4 py-3 text-sm font-bold ${invalidGroup ? "cursor-not-allowed bg-dark-700 text-gray-500" : "bg-yellow-400 text-black hover:bg-yellow-300"}`,
              children: `Adicionar ao carrinho - ${o(basePrice + additionalCents)}`,
            }),
          ],
        }),
      ],
    }),
  });
}
function Ve() {
  const s = Ne();
  we();
  const p = ve(),
    [x, h] = a.useState([]),
    [i, c] = a.useState(null),
    [m, N] = a.useState(""),
    [d, u] = a.useState([]),
    [P, _] = a.useState(null),
    [G, K] = a.useState(!0),
    [w, q] = a.useState(!1),
    [T, V] = a.useState(null),
    [b, Z] = a.useState("money"),
    [D, C] = a.useState(""),
    [f, L] = a.useState("none"),
    [v, S] = a.useState(""),
    [R, $] = a.useState(""),
    [customerPhone, setCustomerPhone] = a.useState(""),
    [ee, te] = a.useState(""),
    [A, se] = a.useState(!1),
    [orderType, setOrderType] = a.useState("pos"),
    [deliveryAddress, setDeliveryAddress] = a.useState({
      street: "",
      number: "",
      complement: "",
      neighborhood: "",
      reference: "",
      zip_code: "",
      city: "",
      state: "",
    }),
    [deliveryFee, setDeliveryFee] = a.useState(""),
    [customerMatch, setCustomerMatch] = a.useState(null),
    [customerLookupLoading, setCustomerLookupLoading] = a.useState(!1),
    [sizeChoice, setSizeChoice] = a.useState(null);
  a.useEffect(() => {
    (J()
      .then(_)
      .catch(() => _(null))
      .finally(() => K(!1)),
      s &&
        Ce(s)
          .then(h)
          .catch(() => h([])));
  }, [s]);
  a.useEffect(() => {
    const digits = String(customerPhone || "").replace(/\D/g, "");
    if (digits.length < 8) {
      setCustomerMatch(null);
      setCustomerLookupLoading(!1);
      return;
    }
    let cancelled = !1;
    const timer = window.setTimeout(async () => {
      setCustomerLookupLoading(!0);
      try {
        const result = await W(
          `/store/customers?q=${encodeURIComponent(digits)}`,
        );
        const customers = result.customers || [];
        const exact = customers.find(
          (customer) =>
            String(customer.phone || "").replace(/\D/g, "") === digits,
        );
        if (!exact) {
          if (!cancelled) setCustomerMatch(null);
          return;
        }
        const detail = await W(`/store/customers/${exact.id}`);
        const customer = detail.customer || exact;
        const savedAddress = (customer.addresses || [])[0];
        if (!cancelled) {
          setCustomerMatch(customer);
          if (String(customer.full_name || "").trim()) {
            $(customer.full_name);
          }
          if (savedAddress) {
            setDeliveryAddress((current) => ({
              ...current,
              street: savedAddress.street || "",
              number: savedAddress.number || "",
              complement: savedAddress.complement || "",
              neighborhood: savedAddress.neighborhood || "",
              reference: savedAddress.reference || "",
              zip_code: savedAddress.zip_code || "",
              city: savedAddress.city || "",
              state: savedAddress.state || "",
            }));
          }
        }
      } catch (_) {
        if (!cancelled) setCustomerMatch(null);
      } finally {
        if (!cancelled) setCustomerLookupLoading(!1);
      }
    }, 350);
    return () => {
      cancelled = !0;
      window.clearTimeout(timer);
    };
  }, [customerPhone]);
  const B = a.useMemo(() => x.flatMap((t) => t.products || []), [x]),
    E = a.useMemo(() => {
      var r;
      let t = i
        ? ((r = x.find((n) => n.id === i)) == null ? void 0 : r.products) || []
        : B;
      if (m.trim()) {
        const n = m.toLowerCase();
        t = t.filter((l) => l.name.toLowerCase().includes(n));
      }
      return t.filter((n) => n.is_active !== !1);
    }, [x, B, i, m]),
    j = a.useMemo(
      () => d.reduce((t, r) => t + r.unit_price_cents * r.quantity, 0),
      [d],
    ),
    k = a.useMemo(
      () =>
        f === "fixed"
          ? Math.min(Q(v), j)
          : f === "percent"
            ? Math.min(Math.round((j * Number(v || 0)) / 100), j)
            : 0,
      [f, v, j],
    ),
    deliveryFeeCents = orderType === "delivery" ? Q(deliveryFee) : 0,
    g = Math.max(j + deliveryFeeCents - k, 0),
    y = b === "money" ? Q(D) : g,
    ae = b === "money" ? Math.max(y - g, 0) : 0,
    hasDeliveryData =
      orderType !== "delivery" ||
      (R.trim() &&
        customerPhone.trim() &&
        deliveryAddress.street.trim() &&
        deliveryAddress.number.trim()),
    z = d.length > 0 && P && hasDeliveryData && (b !== "money" || y >= g),
    addProduct = (t, customization = null) => {
      u((r) => {
        const selectedOptionIds = customization?.selectedOptionIds || [],
          notes = customization?.notes || "",
          lineKey = `${t.id}:${JSON.stringify(selectedOptionIds)}:${notes}`,
          n = r.findIndex(
            (l) => String(l.line_key || l.product_id) === lineKey,
          );
        if (n >= 0) {
          const l = [...r];
          return ((l[n] = { ...l[n], quantity: l[n].quantity + 1 }), l);
        }
        const base = t.promotional_price_cents || t.price_cents,
          price = Number(base || 0) + Number(customization?.additionalCents || 0);
        return [
          ...r,
          {
            product_id: t.id,
            line_key: lineKey,
            name: t.name,
            unit_price_cents: price,
            quantity: 1,
            selected_options: customization?.selectedOptions || [],
            selected_option_ids: selectedOptionIds,
            notes,
          },
        ];
      });
    },
    pickProduct = async (t) => {
      const groups = (t.option_groups || []).filter((group) =>
        Array.isArray(group.items),
      );
      if (groups.length) {
        setSizeChoice({ product: t, groups });
        return;
      }
      try {
        const detail = await W(`/public/${s}/products/${t.id}`);
        const product = detail.product || t;
        const detailGroups = (product.option_groups || []).filter((group) =>
          Array.isArray(group.items),
        );
        if (detailGroups.length) {
          setSizeChoice({ product, groups: detailGroups });
          return;
        }
        addProduct(product);
      } catch (_) {
        addProduct(t);
      }
    },
    F = (t, r) => {
      u((n) =>
        n.flatMap((l) => {
          if (String(l.line_key || l.product_id) !== String(t)) return [l];
          const O = l.quantity + r;
          return O > 0 ? [{ ...l, quantity: O }] : [];
        }),
      );
    },
    ne = (t) =>
      u((r) =>
        r.filter((n) => String(n.line_key || n.product_id) !== String(t)),
      ),
    I = () => {
      (u([]),
        S(""),
        L("none"),
        $(""),
        setCustomerPhone(""),
        te(""),
        C(""),
        setOrderType("pos"),
        setDeliveryAddress({
          street: "",
          number: "",
          complement: "",
          neighborhood: "",
          reference: "",
          zip_code: "",
          city: "",
          state: "",
        }),
        setDeliveryFee(""),
        setCustomerMatch(null),
        setCustomerLookupLoading(!1));
    },
    le = async () => {
      if (z) {
        q(!0);
        try {
          const t = await _e({
            items: d,
            paymentMethod: b,
            discountCents: k,
            changeForCents: b === "money" ? y : 0,
            customerName: R.trim(),
            customerPhone: customerPhone.trim(),
            orderType,
            deliveryFeeCents,
            address: orderType === "delivery" ? deliveryAddress : {},
            notes: ee.trim(),
          });
          (I(),
            V(t),
            H.success(`Venda #${t.order_number} registrada!`),
            J()
              .then(_)
              .catch(() => {}));
        } catch (t) {
          H.error(
            (t == null ? void 0 : t.message) || "Erro ao registrar venda",
          );
        } finally {
          q(!1);
        }
      }
    };
  return G
    ? e.jsx("div", {
        className:
          "flex items-center justify-center h-64 text-gray-400 text-sm",
        children: "Verificando caixa...",
      })
    : P
      ? e.jsxs("div", {
          className:
            "flex min-h-[calc(100vh-4rem)] lg:h-[calc(100vh-4rem)] flex-col lg:flex-row gap-0 overflow-visible lg:overflow-hidden -mx-3 sm:-mx-4 lg:-mx-6 -mt-3 sm:-mt-4 lg:-mt-6",
          children: [
            e.jsxs("div", {
              className:
                "flex flex-col flex-1 min-w-0 min-h-[55vh] lg:min-h-0 border-b lg:border-b-0 lg:border-r border-dark-700 bg-dark-950",
              children: [
                e.jsxs("div", {
                  className:
                      "flex flex-col sm:flex-row sm:items-center gap-3 border-b border-dark-700 px-3 sm:px-4 py-3",
                  children: [
                    e.jsxs("div", {
                      className:
                        "flex items-center gap-2 text-white font-bold text-base",
                      children: [
                        e.jsx(U, { size: 18, className: "text-yellow-400" }),
                        "PDV / Balcao",
                      ],
                    }),
                    e.jsxs("div", {
                      className:
                        "flex w-full sm:flex-1 items-center gap-2 rounded-lg bg-dark-800 border border-dark-700 px-3 py-2 sm:ml-2",
                      children: [
                        e.jsx(ce, {
                          size: 15,
                          className: "text-gray-400 shrink-0",
                        }),
                        e.jsx("input", {
                          type: "text",
                          placeholder: "Buscar produto...",
                          className:
                            "flex-1 bg-transparent text-sm text-white placeholder-gray-500 outline-none",
                          value: m,
                          onChange: (t) => N(t.target.value),
                        }),
                        m &&
                          e.jsx("button", {
                            onClick: () => N(""),
                            children: e.jsx(M, {
                              size: 13,
                              className: "text-gray-400",
                            }),
                          }),
                      ],
                    }),
                  ],
                }),
                e.jsxs("div", {
                  className:
                    "flex gap-1.5 overflow-x-auto border-b border-dark-700 px-4 py-2 scrollbar-none",
                  children: [
                    e.jsx("button", {
                      onClick: () => c(null),
                      className: `shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${i ? "bg-dark-800 text-gray-300 hover:bg-dark-700" : "bg-yellow-400 text-black"}`,
                      children: "Todos",
                    }),
                    x.map((t) =>
                      e.jsx(
                        "button",
                        {
                          onClick: () => c(i === t.id ? null : t.id),
                          className: `shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${i === t.id ? "bg-yellow-400 text-black" : "bg-dark-800 text-gray-300 hover:bg-dark-700"}`,
                          children: t.name,
                        },
                        t.id,
                      ),
                    ),
                  ],
                }),
                e.jsxs("div", {
                  className:
                    "flex-1 overflow-y-auto p-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-2 content-start auto-rows-max",
                  children: [
                    E.length === 0 &&
                      e.jsxs("div", {
                        className:
                          "col-span-full flex flex-col items-center justify-center gap-2 py-16 text-gray-500",
                        children: [
                          e.jsx(U, { size: 32 }),
                          e.jsx("span", {
                            className: "text-sm",
                            children: "Nenhum produto encontrado",
                          }),
                        ],
                      }),
                    E.map((t) => {
                      const r = d.find((l) => l.product_id === t.id),
                        n = t.promotional_price_cents || t.price_cents;
                      return e.jsxs(
                        "button",
                        {
                          onClick: () => pickProduct(t),
                          className: `relative flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-all active:scale-95 hover:border-yellow-500/50 ${r ? "border-yellow-500/60 bg-yellow-500/10" : "border-dark-700 bg-dark-900 hover:bg-dark-800"}`,
                          children: [
                            t.image_url &&
                              e.jsx("img", {
                                src: t.image_url,
                                alt: t.name,
                                className:
                                  "w-full h-24 object-cover rounded-lg mb-1",
                              }),
                            r &&
                              e.jsx("span", {
                                className:
                                  "absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-yellow-400 text-[10px] font-bold text-black",
                                children: r.quantity,
                              }),
                            e.jsx("span", {
                              className:
                                "text-xs font-medium text-white leading-snug line-clamp-2",
                              children: t.name,
                            }),
                            e.jsx("span", {
                              className: "text-sm font-bold text-yellow-300",
                              children: o(n),
                            }),
                          ],
                        },
                        t.id,
                      );
                    }),
                  ],
                }),
              ],
            }),
            e.jsxs("div", {
              className: "flex w-full lg:w-80 xl:w-96 max-h-[70vh] lg:max-h-none shrink-0 flex-col bg-dark-900 border-t lg:border-t-0",
              children: [
                e.jsxs("div", {
                  className:
                    "flex items-center justify-between border-b border-dark-700 px-4 py-3",
                  children: [
                    e.jsxs("div", {
                      className:
                        "flex items-center gap-2 text-white font-semibold text-sm",
                      children: [
                        e.jsx(Y, { size: 16 }),
                        "Carrinho",
                        d.length > 0 &&
                          e.jsx("span", {
                            className:
                              "rounded-full bg-yellow-400 px-1.5 py-0.5 text-[10px] font-bold text-black",
                            children: d.length,
                          }),
                      ],
                    }),
                    d.length > 0 &&
                      e.jsxs("button", {
                        onClick: I,
                        className:
                          "flex items-center gap-1 text-xs text-gray-400 hover:text-red-400 transition-colors",
                        children: [e.jsx(ie, { size: 12 }), " Limpar"],
                      }),
                  ],
                }),
                e.jsx("div", {
                  className: "flex-1 overflow-y-auto",
                  children:
                    d.length === 0
                      ? e.jsxs("div", {
                          className:
                            "flex flex-col items-center justify-center gap-2 py-10 text-gray-500",
                          children: [
                            e.jsx(Y, { size: 28 }),
                            e.jsx("span", {
                              className: "text-xs",
                              children: "Clique em um produto",
                            }),
                          ],
                        })
                      : e.jsx("div", {
                          className: "divide-y divide-dark-700",
                          children: d.map((t) =>
                            e.jsxs(
                              "div",
                              {
                                className:
                                  "flex items-center gap-2 px-3 py-2.5",
                                children: [
                                  e.jsxs("div", {
                                    className: "flex-1 min-w-0",
                                    children: [
                                      e.jsx("p", {
                                        className:
                                          "text-xs font-medium text-white truncate",
                                        children: t.name,
                                      }),
                                      e.jsxs("p", {
                                        className: "text-[11px] text-gray-400",
                                        children: [
                                          o(t.unit_price_cents),
                                          " un.",
                                        ],
                                      }),
                                      Array.isArray(t.selected_options) &&
                                        t.selected_options.length > 0 &&
                                        e.jsx("p", {
                                          className:
                                            "mt-0.5 break-words text-[10px] leading-tight text-gray-400",
                                          children: t.selected_options
                                            .map((group) =>
                                              group?.options?.length
                                                ? `${group.group_name}: ${group.options.join(", ")}`
                                                : null,
                                            )
                                            .filter(Boolean)
                                            .join("; "),
                                        }),
                                      t.notes &&
                                        e.jsx("p", {
                                          className:
                                            "mt-0.5 break-words text-[10px] leading-tight text-yellow-200",
                                          children: t.notes,
                                        }),
                                    ],
                                  }),
                                  e.jsxs("div", {
                                    className:
                                      "flex items-center gap-1 shrink-0",
                                    children: [
                                      e.jsx("button", {
                                        onClick: () =>
                                          F(t.line_key || t.product_id, -1),
                                        className:
                                          "flex h-6 w-6 items-center justify-center rounded-md bg-dark-800 text-gray-300 hover:bg-dark-700",
                                        children: e.jsx(de, { size: 10 }),
                                      }),
                                      e.jsx("span", {
                                        className:
                                          "w-6 text-center text-xs font-bold text-white",
                                        children: t.quantity,
                                      }),
                                      e.jsx("button", {
                                        onClick: () =>
                                          F(t.line_key || t.product_id, 1),
                                        className:
                                          "flex h-6 w-6 items-center justify-center rounded-md bg-dark-800 text-gray-300 hover:bg-dark-700",
                                        children: e.jsx(xe, { size: 10 }),
                                      }),
                                      e.jsx("button", {
                                        onClick: () =>
                                          ne(t.line_key || t.product_id),
                                        className:
                                          "ml-0.5 flex h-6 w-6 items-center justify-center rounded-md text-gray-500 hover:text-red-400 hover:bg-dark-800",
                                        children: e.jsx(M, { size: 10 }),
                                      }),
                                    ],
                                  }),
                                  e.jsx("span", {
                                    className:
                                      "w-14 text-right text-xs font-semibold text-white shrink-0",
                                    children: o(
                                      t.unit_price_cents * t.quantity,
                                    ),
                                  }),
                                ],
                              },
                              t.line_key || t.product_id,
                            ),
                          ),
                        }),
                }),
                e.jsxs("div", {
                  className: "border-t border-dark-700 px-3 py-2",
                  children: [
                    e.jsxs("button", {
                      onClick: () => se((t) => !t),
                      className:
                        "flex w-full items-center gap-2 text-xs text-gray-400 hover:text-gray-200 transition-colors",
                      children: [
                        e.jsx(me, { size: 12 }),
                        e.jsx("span", { children: "Cliente (opcional)" }),
                        e.jsx(ue, {
                          size: 12,
                          className: `ml-auto transition-transform ${A ? "rotate-180" : ""}`,
                        }),
                      ],
                    }),
                    A &&
                      e.jsxs("div", {
                        className: "mt-2 space-y-2",
                        children: [
                          e.jsxs("div", {
                            className: "grid grid-cols-2 gap-1.5",
                            children: [
                              e.jsx("button", {
                                type: "button",
                                onClick: () => setOrderType("pos"),
                                className: `rounded-lg border px-2 py-2 text-[11px] font-semibold ${orderType === "pos" ? "border-yellow-400 bg-yellow-400 text-black" : "border-dark-700 bg-dark-800 text-gray-300"}`,
                                children: "Balcão / retirada",
                              }),
                              e.jsx("button", {
                                type: "button",
                                onClick: () => setOrderType("delivery"),
                                className: `rounded-lg border px-2 py-2 text-[11px] font-semibold ${orderType === "delivery" ? "border-yellow-400 bg-yellow-400 text-black" : "border-dark-700 bg-dark-800 text-gray-300"}`,
                                children: "Entrega",
                              }),
                            ],
                          }),
                          e.jsx("input", {
                            type: "text",
                            placeholder: "Nome do cliente...",
                            className:
                              "w-full rounded-lg bg-dark-800 border border-dark-700 px-3 py-2 text-xs text-white placeholder-gray-500 outline-none focus:border-yellow-500/50",
                            value: R,
                            onChange: (t) => $(t.target.value),
                          }),
                          e.jsx("input", {
                            type: "tel",
                            placeholder: "Telefone / WhatsApp...",
                            className:
                              "w-full rounded-lg bg-dark-800 border border-dark-700 px-3 py-2 text-xs text-white placeholder-gray-500 outline-none focus:border-yellow-500/50",
                            value: customerPhone,
                            onChange: (t) => setCustomerPhone(t.target.value),
                          }),
                          customerLookupLoading &&
                            e.jsx("p", {
                              className: "text-[10px] text-gray-500",
                              children: "Buscando cadastro...",
                            }),
                          customerMatch &&
                            e.jsx("p", {
                              className: "text-[10px] text-emerald-400",
                              children: `Cadastro encontrado: ${customerMatch.full_name || "cliente"}. Endereço preenchido.`,
                            }),
                          orderType === "delivery" &&
                            e.jsxs("div", {
                              className:
                                "space-y-1.5 rounded-lg border border-yellow-500/30 bg-yellow-500/5 p-2",
                              children: [
                                e.jsxs("div", {
                                  className:
                                    "grid grid-cols-[1fr_72px] gap-1.5",
                                  children: [
                                    e.jsx("input", {
                                      type: "text",
                                      placeholder: "Rua",
                                      className:
                                        "w-full rounded-lg bg-dark-800 border border-dark-700 px-2.5 py-2 text-xs text-white placeholder-gray-500 outline-none focus:border-yellow-500/50",
                                      value: deliveryAddress.street,
                                      onChange: (t) =>
                                        setDeliveryAddress((r) => ({
                                          ...r,
                                          street: t.target.value,
                                        })),
                                    }),
                                    e.jsx("input", {
                                      type: "text",
                                      placeholder: "Nº",
                                      className:
                                        "w-full rounded-lg bg-dark-800 border border-dark-700 px-2.5 py-2 text-xs text-white placeholder-gray-500 outline-none focus:border-yellow-500/50",
                                      value: deliveryAddress.number,
                                      onChange: (t) =>
                                        setDeliveryAddress((r) => ({
                                          ...r,
                                          number: t.target.value,
                                        })),
                                    }),
                                  ],
                                }),
                                e.jsx("input", {
                                  type: "text",
                                  placeholder: "Complemento",
                                  className:
                                    "w-full rounded-lg bg-dark-800 border border-dark-700 px-2.5 py-2 text-xs text-white placeholder-gray-500 outline-none focus:border-yellow-500/50",
                                  value: deliveryAddress.complement,
                                  onChange: (t) =>
                                    setDeliveryAddress((r) => ({
                                      ...r,
                                      complement: t.target.value,
                                    })),
                                }),
                                e.jsx("input", {
                                  type: "text",
                                  placeholder: "Bairro",
                                  className:
                                    "w-full rounded-lg bg-dark-800 border border-dark-700 px-2.5 py-2 text-xs text-white placeholder-gray-500 outline-none focus:border-yellow-500/50",
                                  value: deliveryAddress.neighborhood,
                                  onChange: (t) =>
                                    setDeliveryAddress((r) => ({
                                      ...r,
                                      neighborhood: t.target.value,
                                    })),
                                }),
                                e.jsx("input", {
                                  type: "text",
                                  placeholder: "Ponto de referência",
                                  className:
                                    "w-full rounded-lg bg-dark-800 border border-dark-700 px-2.5 py-2 text-xs text-white placeholder-gray-500 outline-none focus:border-yellow-500/50",
                                  value: deliveryAddress.reference,
                                  onChange: (t) =>
                                    setDeliveryAddress((r) => ({
                                      ...r,
                                      reference: t.target.value,
                                    })),
                                }),
                                e.jsx("input", {
                                  type: "number",
                                  min: "0",
                                  step: "0.01",
                                  placeholder: "Taxa de entrega (R$)",
                                  className:
                                    "w-full rounded-lg bg-dark-800 border border-dark-700 px-2.5 py-2 text-xs text-white placeholder-gray-500 outline-none focus:border-yellow-500/50",
                                  value: deliveryFee,
                                  onChange: (t) =>
                                    setDeliveryFee(t.target.value),
                                }),
                              ],
                            }),
                        ],
                      }),
                  ],
                }),
                e.jsxs("div", {
                  className: "border-t border-dark-700 px-3 py-2",
                  children: [
                    e.jsxs("div", {
                      className: "flex items-center gap-2 mb-1.5",
                      children: [
                        e.jsx(pe, { size: 12, className: "text-gray-400" }),
                        e.jsx("span", {
                          className: "text-xs text-gray-400",
                          children: "Desconto",
                        }),
                        e.jsx("div", {
                          className:
                            "ml-auto flex rounded-lg bg-dark-800 border border-dark-700 overflow-hidden",
                          children: ["none", "fixed", "percent"].map((t) =>
                            e.jsx(
                              "button",
                              {
                                onClick: () => {
                                  (L(t), S(""));
                                },
                                className: `px-2 py-1 text-[10px] font-medium transition-colors ${f === t ? "bg-yellow-400 text-black" : "text-gray-400 hover:text-white"}`,
                                children:
                                  t === "none"
                                    ? "Nao"
                                    : t === "fixed"
                                      ? "R$"
                                      : "%",
                              },
                              t,
                            ),
                          ),
                        }),
                      ],
                    }),
                    f !== "none" &&
                      e.jsx("input", {
                        type: "number",
                        min: "0",
                        step: f === "percent" ? "1" : "0.01",
                        placeholder:
                          f === "fixed" ? "Valor em R$..." : "Percentual %...",
                        className:
                          "w-full rounded-lg bg-dark-800 border border-dark-700 px-3 py-2 text-xs text-white placeholder-gray-500 outline-none focus:border-yellow-500/50",
                        value: v,
                        onChange: (t) => S(t.target.value),
                      }),
                  ],
                }),
                e.jsxs("div", {
                  className:
                    "border-t border-dark-700 px-4 py-2 space-y-1 bg-dark-950/40",
                  children: [
                    e.jsxs("div", {
                      className: "flex justify-between text-xs text-gray-400",
                      children: [
                        e.jsx("span", { children: "Subtotal" }),
                        e.jsx("span", { children: o(j) }),
                      ],
                    }),
                    k > 0 &&
                      e.jsxs("div", {
                        className:
                          "flex justify-between text-xs text-green-400",
                        children: [
                          e.jsx("span", { children: "Desconto" }),
                          e.jsxs("span", { children: ["-", o(k)] }),
                        ],
                      }),
                    e.jsxs("div", {
                      className:
                        "flex justify-between font-bold text-white text-base",
                      children: [
                        e.jsx("span", { children: "Total" }),
                        e.jsx("span", {
                          className: "text-yellow-300",
                          children: o(g),
                        }),
                      ],
                    }),
                  ],
                }),
                e.jsxs("div", {
                  className: "border-t border-dark-700 px-3 py-2.5",
                  children: [
                    e.jsx("p", {
                      className:
                        "text-[10px] uppercase tracking-wide text-gray-500 mb-2",
                      children: "Forma de pagamento",
                    }),
                    e.jsx("div", {
                      className: "grid grid-cols-3 gap-1.5",
                      children: ["money", "pix", "card_on_delivery"].map(
                        (t) => {
                          const r = Se[t];
                          return e.jsxs(
                            "button",
                            {
                              onClick: () => {
                                (Z(t), C(""));
                              },
                              className: `flex flex-col items-center gap-1 rounded-lg py-2 text-[11px] font-medium transition-colors ${b === t ? "bg-yellow-400 text-black" : "bg-dark-800 text-gray-300 hover:bg-dark-700 border border-dark-700"}`,
                              children: [e.jsx(r, { size: 14 }), X[t]],
                            },
                            t,
                          );
                        },
                      ),
                    }),
                  ],
                }),
                b === "money" &&
                  e.jsxs("div", {
                    className: "border-t border-dark-700 px-3 py-2",
                    children: [
                      e.jsx("label", {
                        className:
                          "text-[10px] uppercase tracking-wide text-gray-500 block mb-1.5",
                        children: "Valor recebido",
                      }),
                      e.jsx("input", {
                        type: "number",
                        min: "0",
                        step: "0.01",
                        placeholder: "0,00",
                        className:
                          "w-full rounded-lg bg-dark-800 border border-dark-700 px-3 py-2 text-sm text-white placeholder-gray-500 outline-none focus:border-yellow-500/50",
                        value: D,
                        onChange: (t) => C(t.target.value),
                      }),
                      y > 0 &&
                        y >= g &&
                        e.jsxs("div", {
                          className:
                            "mt-1.5 flex justify-between text-xs font-bold text-yellow-300",
                          children: [
                            e.jsx("span", { children: "Troco" }),
                            e.jsx("span", { children: o(ae) }),
                          ],
                        }),
                      y > 0 &&
                        y < g &&
                        e.jsxs("p", {
                          className:
                            "mt-1 text-[11px] text-red-400 flex items-center gap-1",
                          children: [
                            e.jsx(ge, { size: 11 }),
                            " Valor insuficiente",
                          ],
                        }),
                    ],
                  }),
                e.jsx("div", {
                  className: "border-t border-dark-700 p-3",
                  children: e.jsxs("button", {
                    disabled: !z || w,
                    onClick: le,
                    className: `w-full flex items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-bold transition-all ${z && !w ? "bg-yellow-400 text-black hover:bg-yellow-300 active:scale-[.98]" : "bg-dark-700 text-gray-500 cursor-not-allowed"}`,
                    children: [
                      w
                        ? e.jsx("span", {
                            className:
                              "h-4 w-4 animate-spin rounded-full border-2 border-black border-t-transparent",
                          })
                        : e.jsx(ye, { size: 16 }),
                      w ? "Registrando..." : `Finalizar Venda — ${o(g)}`,
                    ],
                  }),
                }),
              ],
            }),
            T && e.jsx(ze, { sale: T, onClose: () => V(null) }),
            sizeChoice &&
              e.jsx(SizePicker, {
                choice: sizeChoice,
                onClose: () => setSizeChoice(null),
                onSelect: (customization) => {
                  (addProduct(sizeChoice.product, customization), setSizeChoice(null));
                },
              }),
          ],
        })
      : e.jsxs("div", {
          className:
            "flex flex-col items-center justify-center gap-4 py-20 text-center",
          children: [
            e.jsx(oe, { size: 48, className: "text-yellow-400" }),
            e.jsx("h2", {
              className: "text-xl font-bold text-white",
              children: "Caixa fechado",
            }),
            e.jsx("p", {
              className: "text-gray-400 text-sm max-w-xs",
              children: "Abra o caixa antes de iniciar vendas no PDV.",
            }),
            e.jsx(ke, {
              to: `${p}/admin/cash-register`,
              className:
                "rounded-lg bg-yellow-400 px-5 py-2.5 text-sm font-bold text-black hover:bg-yellow-300",
              children: "Abrir Caixa",
            }),
          ],
        });
}
function Q(s) {
  return Math.round(Number(s || 0) * 100);
}
export { Ve as default };
