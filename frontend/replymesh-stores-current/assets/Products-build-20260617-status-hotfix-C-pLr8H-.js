import {
  r as v,
  j as s,
  P as X,
  h as Qe,
  S as ue,
  L as He,
  v as Z,
  w as Je,
  x as We,
  y as Xe,
  z as Ze,
  T as Y,
  D as Ye,
  u as x,
  F as pe,
  H as es,
} from "./ui-build-20260617-status-hotfix-DWzSzNm5.js";
import { u as ss } from "./useProducts-build-20260617-status-hotfix-VXPxiH2W.js";
import { u as as } from "./useCategories-build-20260617-status-hotfix-BRPVBpu2.js";
import { u as ts } from "./useInventory-build-20260617-status-hotfix-CdbW-1rn.js";
import {
  A as rs,
  C as is,
  D as os,
  E as xe,
  F as ls,
  G as he,
  H as ge,
  I as ns,
  J as be,
  K as cs,
  L as ds,
  M as je,
  N as ms,
} from "./index-build-20260617-status-hotfix-Cmk8j6gh.js";
import {
  C as K,
  a as Q,
} from "./Card-build-20260617-status-hotfix-CRs2yEPD.js";
import { B as n } from "./Button-build-20260617-status-hotfix-Cgk8BIZk.js";
import { I as u } from "./Input-build-20260617-status-hotfix-DjYIhjs1.js";
import { S as F } from "./Select-build-20260617-status-hotfix-CUHJkecH.js";
import { T as ve } from "./Textarea-build-20260617-status-hotfix-Dvy1Lzc0.js";
import { M as us } from "./Modal-build-20260617-status-hotfix-DAnLeUEd.js";
import { B as M } from "./Badge-build-20260617-status-hotfix-hGB-m8NF.js";
import { f as S } from "./currency-build-20260617-status-hotfix-D6w2HscO.js";
import { C as ps } from "./CloudImageUploader-build-20260617-status-hotfix-DFoR_Vz8.js";
import "./react-build-20260617-status-hotfix-pp2Z_rOE.js";
const B = (l) => (l == null ? "" : String(l)),
  w = () => is(),
  xs = (l) => {
    const d = Number(l || 0);
    return Number.isFinite(d) ? d : 0;
  },
  P = (l, d, p, _) => ({
    ...l,
    [d]: (l[d] || []).map((z, $) => ($ === p ? { ...z, ..._ } : z)),
  }),
  H = (l, d, p) => ({ ...l, [d]: (l[d] || []).filter((_, z) => z !== p) }),
  ee = (l, d, p) => ({ ...l, [d]: [...(l[d] || []), p] }),
  se = (l = []) =>
    l.some(
      (d) =>
        je(d) ||
        (d.items || []).some((p) =>
          /\s\[pizza:(size|flavor):[^\]]+\]$/.test(String(p.name || "")),
        ),
    ),
  _e = (l = []) =>
    (l || [])
      .filter((d) => !je(d))
      .map((d) => ({
        ...d,
        items: (d.items || []).map((p) => ({ ...p, name: ms(p.name) })),
      })),
  hs = (l, d = []) =>
    se(d)
      ? "pizza"
      : l != null && l.is_customizable
        ? "customizable"
        : "simple",
  Os = () => {
    const { products: l, loading: d, refetch: p } = ss({ activeOnly: !1 }),
      { categories: _ } = as(!1),
      { items: z } = ts({ is_active: !0 }),
      [$, q] = v.useState(!1),
      [N, ae] = v.useState(null),
      [U, te] = v.useState(""),
      [k, V] = v.useState(""),
      [J, fe] = v.useState(!1),
      [E, j] = v.useState([]),
      [C, c] = v.useState(w()),
      [y, T] = v.useState([]),
      [Ne, re] = v.useState(!1),
      [i, m] = v.useState({
        name: "",
        description: "",
        price: "",
        cost_price: "",
        cost_method: "average_cost",
        promotional_price: "",
        category_id: "",
        image_url: "",
        image_storage_key: "",
        is_featured: !1,
        is_promotional: !1,
        is_combo: !1,
        show_in_table_menu: !0,
        is_customizable: !1,
        product_type: "simple",
        combo_description: "",
        sort_order: 0,
        track_inventory: !1,
        stock_item_id: "",
      }),
      O = () => {
        try {
          Object.keys(sessionStorage)
            .filter((e) => e.startsWith("products:"))
            .forEach((e) => sessionStorage.removeItem(e));
        } catch {}
      };
    v.useEffect(() => {
      let e = !0;
      return (
        rs()
          .then((a) => {
            const t = (a == null ? void 0 : a.feature_access) || a;
            e &&
              re(
                ((t == null ? void 0 : t.allowed) || []).includes(
                  "advanced_pizza",
                ),
              );
          })
          .catch(() => e && re(!1)),
        () => {
          e = !1;
        }
      );
    }, []);
    const ye = [
        {
          name: "Proteina",
          type: "single",
          required: !0,
          min_select: 1,
          max_select: 1,
          sort_order: 0,
          items: ["Frango", "Carne", "Queijo", "Presunto", "Calabresa"].map(
            (e, a) => ({
              name: e,
              additional_price: 0,
              is_active: !0,
              sort_order: a,
            }),
          ),
        },
        {
          name: "Complementos",
          type: "multiple",
          required: !1,
          min_select: 0,
          max_select: 5,
          sort_order: 1,
          items: [
            "Mucarela",
            "Milho",
            "Azeitona",
            "Catupiry",
            "Cebola",
            "Tomate",
            "Oregano",
            "Ovo",
            "Cheddar",
          ].map((e, a) => ({
            name: e,
            additional_price: 0,
            is_active: !0,
            sort_order: a,
          })),
        },
      ],
      ze = [
        {
          name: "Tamanho / Variacao",
          type: "single",
          required: !0,
          min_select: 1,
          max_select: 1,
          sort_order: 0,
          items: [
            { name: "Pequeno", additional_price: 0 },
            { name: "Medio", additional_price: 5 },
            { name: "Grande", additional_price: 10 },
          ].map((e, a) => ({ ...e, is_active: !0, sort_order: a })),
        },
        {
          name: "Adicionais",
          type: "multiple",
          required: !1,
          min_select: 0,
          max_select: 5,
          sort_order: 1,
          items: [
            { name: "Queijo extra", additional_price: 3 },
            { name: "Bacon", additional_price: 5 },
            { name: "Catupiry", additional_price: 4 },
          ].map((e, a) => ({ ...e, is_active: !0, sort_order: a })),
        },
      ],
      ke = async (e) => {
        e.preventDefault();
        try {
          const a = B(i.category_id);
          if (!i.name.trim()) {
            x.error("Informe o nome do produto");
            return;
          }
          if (!a) {
            x.error("Selecione uma categoria");
            return;
          }
          if (!Number.isFinite(Number(i.price)) || Number(i.price) < 0) {
            x.error("Informe um preco valido");
            return;
          }
          const t = i.product_type || "simple",
            r =
              t === "pizza"
                ? Math.min(
                    ...(C.sizes || [])
                      .filter((L) => L.active !== !1)
                      .map((L) => xs(L.base_price))
                      .filter((L) => L >= 0),
                  )
                : null,
            o = Number.isFinite(r) ? r : Number(i.price),
            b = t === "pizza" ? ns(C, o, E) : _e(E),
            h = {
              ...i,
              is_customizable: t !== "simple",
              category_id: a,
              price: t === "pizza" ? o : Number(i.price),
              cost_price: i.cost_price ? parseFloat(i.cost_price) : 0,
              cost_method: i.cost_method || "average_cost",
              promotional_price: i.promotional_price
                ? Number(i.promotional_price)
                : null,
              sort_order: Number.isFinite(Number(i.sort_order))
                ? Number(i.sort_order)
                : 0,
              track_inventory: i.track_inventory,
              stock_item_id: (i.track_inventory && i.stock_item_id) || null,
            };
          let f = null;
          (N
            ? ((f = await ge(N.id, h)),
              h.is_customizable && (await be(N.id, b)),
              x.success("Produto atualizado com sucesso!"))
            : ((f = await cs(h)),
              h.is_customizable && (await be(f.id, b)),
              x.success("Produto criado com sucesso!")),
            O(),
            V((f == null ? void 0 : f.category_id) || h.category_id || ""),
            q(!1),
            oe(),
            await p());
        } catch (a) {
          (console.error("Error saving product:", a),
            x.error(a.message || "Erro ao salvar produto"));
        }
      },
      Ce = async (e) => {
        ae(e);
        let a = [];
        try {
          a = await ls(e.id);
        } catch (t) {
          (console.error("Error loading product option groups:", t), (a = []));
        }
        (m({
          name: e.name,
          description: e.description || "",
          price: e.price,
          cost_price: e.cost_price || "",
          cost_method: e.cost_method || "average_cost",
          promotional_price: e.promotional_price || "",
          category_id: B(e.category_id),
          image_url: e.image_url || "",
          image_storage_key: e.image_storage_key || "",
          is_featured: e.is_featured,
          is_promotional: e.is_promotional,
          is_combo: e.is_combo,
          show_in_table_menu: e.show_in_table_menu !== !1,
          is_customizable: e.is_customizable || !1,
          product_type: hs(e, a),
          combo_description: e.combo_description || "",
          sort_order: e.sort_order,
          track_inventory: e.track_inventory || !1,
          stock_item_id: e.stock_item_id || "",
        }),
          j(a),
          c(he(a, e.promotional_price || e.price || 0)),
          q(!0));
      },
      duplicateProduct = async (e) => {
        let a = [];
        try {
          a = await ls(e.id);
        } catch (t) {
          console.error(
            "Error loading product option groups for duplicate:",
            t,
          );
        }
        ae(null);
        m({
          name: `${e.name} (copia)`,
          description: e.description || "",
          price: e.price,
          cost_price: e.cost_price || "",
          cost_method: e.cost_method || "average_cost",
          promotional_price: e.promotional_price || "",
          category_id: B(e.category_id),
          image_url: e.image_url || "",
          image_storage_key: e.image_storage_key || "",
          is_featured: !1,
          is_promotional: e.is_promotional,
          is_combo: e.is_combo,
          show_in_table_menu: e.show_in_table_menu !== !1,
          is_customizable: e.is_customizable || !1,
          product_type: hs(e, a),
          combo_description: e.combo_description || "",
          sort_order: e.sort_order,
          track_inventory: e.track_inventory || !1,
          stock_item_id: e.stock_item_id || "",
        });
        j(a);
        c(he(a, e.promotional_price || e.price || 0));
        q(!0);
        x.info("Copia criada. Revise os dados e salve o novo produto.");
      },
      ie = async (e) => {
        if (
          confirm(
            "Tem certeza que deseja excluir definitivamente este produto? Essa acao nao pode ser desfeita.",
          )
        )
          try {
            (await xe(e),
              O(),
              x.success("Produto excluido com sucesso!"),
              T((a) => a.filter((t) => t !== e)),
              await p());
          } catch (a) {
            (console.error("Error deleting product:", a),
              x.error("Erro ao excluir produto"));
          }
      },
      we = async (e) => {
        try {
          (await ge(e, { is_active: !0 }),
            O(),
            x.success("Produto ativado com sucesso!"),
            await p());
        } catch (a) {
          (console.error("Error reactivating product:", a),
            x.error("Erro ao ativar produto"));
        }
      },
      oe = () => {
        (ae(null),
          m({
            name: "",
            description: "",
            price: "",
            cost_price: "",
            cost_method: "average_cost",
            promotional_price: "",
            category_id: "",
            image_url: "",
            image_storage_key: "",
            is_featured: !1,
            is_promotional: !1,
            is_combo: !1,
            show_in_table_menu: !0,
            is_customizable: !1,
            product_type: "simple",
            combo_description: "",
            sort_order: 0,
            track_inventory: !1,
            stock_item_id: "",
          }),
          j([]),
          c(w()));
      },
      A = (e, a) => {
        j((t) => t.map((r, o) => (o === e ? { ...r, ...a } : r)));
      },
      le = (e, a, t) => {
        j((r) =>
          r.map((o, b) =>
            b === e
              ? {
                  ...o,
                  items: (o.items || []).map((h, f) =>
                    f === a ? { ...h, ...t } : h,
                  ),
                }
              : o,
          ),
        );
      },
      Pe = () => {
        j((e) => [
          ...e,
          {
            name: "",
            type: "single",
            required: !1,
            min_select: 0,
            max_select: 1,
            sort_order: e.length,
            items: [],
          },
        ]);
      },
      Se = (e) => {
        j((a) => a.filter((t, r) => r !== e));
      },
      Ee = (e) => {
        j((a) =>
          a.map((t, r) => {
            var o;
            return r === e
              ? {
                  ...t,
                  items: [
                    ...(t.items || []),
                    {
                      name: "",
                      additional_price: 0,
                      is_active: !0,
                      sort_order:
                        ((o = t.items) == null ? void 0 : o.length) || 0,
                    },
                  ],
                }
              : t;
          }),
        );
      },
      Oe = (e, a) => {
        j((t) =>
          t.map((r, o) =>
            o === e
              ? { ...r, items: (r.items || []).filter((b, h) => h !== a) }
              : r,
          ),
        );
      },
      Fe = (e) => {
        const a = i.product_type || "simple";
        if (
          (m((t) => ({
            ...t,
            product_type: e,
            is_customizable: e !== "simple",
          })),
          e === "simple")
        ) {
          (j([]), c(w()));
          return;
        }
        if (e === "customizable") {
          (c(w()), j((t) => (a === "pizza" || se(t) ? [] : _e(t))));
          return;
        }
        e === "pizza" &&
          (c((t) => (se(E) ? he(E, i.price || 0) : t || w())), j([]));
      },
      Me = () => {
        (m((e) => ({
          ...e,
          product_type: "customizable",
          is_customizable: !0,
        })),
          c(w()),
          j(ze));
      },
      $e = () => {
        (m((e) => ({
          ...e,
          product_type: "customizable",
          is_customizable: !0,
        })),
          c(w()),
          j(ye));
      },
      I = v.useMemo(
        () =>
          (_ == null
            ? void 0
            : _.map((e) => ({ value: B(e.id), label: e.name }))) || [],
        [_],
      );
    v.useEffect(() => {
      !$ ||
        N ||
        i.category_id ||
        I.length !== 1 ||
        m((e) => ({ ...e, category_id: I[0].value }));
    }, [$, N, i.category_id, I]);
    const qe =
        (z == null
          ? void 0
          : z.map((e) => ({ value: e.id, label: `${e.name} (${e.unit})` }))) ||
        [],
      g = v.useMemo(() => {
        const e = U.trim().toLowerCase();
        return (l || []).filter((a) => {
          var b, h, f;
          const t = !k || B(a.category_id) === B(k),
            r = !J || a.is_featured,
            o =
              !e ||
              ((b = a.name) == null ? void 0 : b.toLowerCase().includes(e)) ||
              ((h = a.description) == null
                ? void 0
                : h.toLowerCase().includes(e)) ||
              ((f = a.combo_description) == null
                ? void 0
                : f.toLowerCase().includes(e));
          return t && r && o;
        });
      }, [l, U, k, J]),
      D = y.length,
      Te = g.length > 0 && g.every((e) => y.includes(e.id)),
      Ae = (e) => {
        T((a) => (a.includes(e) ? a.filter((t) => t !== e) : [...a, e]));
      },
      De = () => {
        const e = g.map((a) => a.id);
        T((a) =>
          e.length === 0
            ? a
            : e.every((t) => a.includes(t))
              ? a.filter((t) => !e.includes(t))
              : [...new Set([...a, ...e])],
        );
      },
      ne = async (e) => {
        if (y.length === 0) return;
        const a = e ? "ativar" : "desativar";
        if (confirm(`Tem certeza que deseja ${a} ${y.length} produto(s)?`))
          try {
            (await os(y, e),
              O(),
              x.success(
                `Produtos ${e ? "ativados" : "desativados"} com sucesso!`,
              ),
              T([]),
              await p());
          } catch (t) {
            (console.error("Error updating products in bulk:", t),
              x.error(`Erro ao ${a} produtos`));
          }
      },
      Ge = async () => {
        if (
          y.length !== 0 &&
          confirm(`EXCLUIR DEFINITIVAMENTE ${y.length} produto(s)?

Essa acao nao pode ser desfeita. Se o produto apenas acabou, use "Desativar selecionados".`)
        )
          try {
            (await Promise.all(y.map((e) => xe(e))),
              O(),
              x.success("Produtos excluidos com sucesso!"),
              T([]),
              await p());
          } catch (e) {
            (console.error("Error deleting products in bulk:", e),
              x.error("Erro ao excluir produtos"));
          }
      },
      ce = async (e, a = "Ordem dos produtos atualizada") => {
        try {
          const t = e.map((r, o) => ({ id: r.id, sort_order: o * 10 }));
          (await ds(t), O(), x.success(a), await p());
        } catch (t) {
          (console.error("Error reordering products:", t),
            x.error("Erro ao atualizar ordem dos produtos"));
        }
      },
      de = async (e, a) => {
        const t = g.findIndex((h) => h.id === e),
          r = t + a;
        if (t < 0 || r < 0 || r >= g.length) return;
        const o = [...g],
          [b] = o.splice(t, 1);
        (o.splice(r, 0, b),
          await ce(
            o,
            a < 0 ? "Produto subiu na ordem" : "Produto desceu na ordem",
          ));
      },
      Re = async () => {
        var a;
        if (g.length === 0) return;
        const e = k
          ? ((a = _ == null ? void 0 : _.find((t) => t.id === k)) == null
              ? void 0
              : a.name) || "categoria selecionada"
          : "lista atual";
        confirm(`Renumerar a ordem dos ${g.length} produto(s) da ${e}?`) &&
          (await ce(g, "Ordem renumerada com sucesso"));
      },
      me = (e, a) => {
        const t = Number(e || 0),
          r = Number(a || 0),
          o = t - r,
          b = t > 0 ? (o / t) * 100 : 0;
        return { sale: t, cost: r, profit: o, margin: b };
      },
      G = me(i.promotional_price || i.price, i.cost_price),
      Le = () => {
        const e = w();
        c(e);
        const a = Math.min(...e.sizes.map((t) => Number(t.base_price || 0)));
        m((t) => ({
          ...t,
          product_type: "pizza",
          is_customizable: !0,
          price: String(a || t.price || 0),
        }));
      },
      R = (e, a) => {
        c((t) => P(t, "sizes", e, a));
      },
      W = (e, a) => {
        c((t) => P(t, "flavors", e, a));
      },
      Be = (e, a, t) => {
        c((r) => ({
          ...r,
          flavors: r.flavors.map((o, b) =>
            b === e ? { ...o, prices: { ...(o.prices || {}), [a]: t } } : o,
          ),
        }));
      },
      Ue = () => {
        c((e) => {
          const a = `tamanho-${(e.sizes || []).length + 1}`;
          return {
            ...e,
            sizes: [
              ...e.sizes,
              {
                id: a,
                name: "Novo tamanho",
                base_price: 0,
                max_flavors: 1,
                slices: "",
                active: !0,
              },
            ],
            flavors: e.flavors.map((t) => ({
              ...t,
              prices: { ...(t.prices || {}), [a]: 0 },
            })),
          };
        });
      },
      Ve = (e) => {
        c((a) => {
          const t = a.sizes[e];
          return {
            ...H(a, "sizes", e),
            flavors: a.flavors.map((r) => {
              const o = { ...(r.prices || {}) };
              return (delete o[t == null ? void 0 : t.id], { ...r, prices: o });
            }),
          };
        });
      },
      Ie = () => {
        c((e) => {
          const a = `sabor-${(e.flavors || []).length + 1}`,
            t = Object.fromEntries(
              (e.sizes || []).map((r) => [r.id, r.base_price || 0]),
            );
          return ee(e, "flavors", {
            id: a,
            name: "Novo sabor",
            description: "",
            prices: t,
            active: !0,
          });
        });
      },
      Ke = () =>
        s.jsxs("div", {
          className:
            "mt-4 min-w-0 space-y-5 overflow-x-hidden rounded-xl border border-yellow-700/40 bg-yellow-950/10 p-3 sm:p-4",
          children: [
            s.jsxs("div", {
              className:
                "flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between",
              children: [
                s.jsxs("div", {
                  children: [
                    s.jsxs("h3", {
                      className:
                        "flex items-center gap-2 text-lg font-bold text-white",
                      children: [
                        s.jsx(pe, { size: 20, className: "text-yellow-400" }),
                        "Configuracao da Pizza",
                      ],
                    }),
                    s.jsx("p", {
                      className: "mt-1 text-sm text-gray-400",
                      children:
                        "Cadastre tamanhos, sabores, bordas e massas em uma tela propria para pizzaria.",
                    }),
                  ],
                }),
                s.jsx(n, {
                  type: "button",
                  size: "sm",
                  variant: "outline",
                  onClick: Le,
                  children: "Modelo Pizzaria Completo",
                }),
              ],
            }),
            s.jsxs("div", {
              className: "rounded-lg border border-dark-600 bg-dark-900/70 p-4",
              children: [
                s.jsxs("div", {
                  className:
                    "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
                  children: [
                    s.jsx("h4", {
                      className: "font-semibold text-white",
                      children: "Tamanhos",
                    }),
                    s.jsx(n, {
                      type: "button",
                      size: "sm",
                      onClick: Ue,
                      children: "Adicionar tamanho",
                    }),
                  ],
                }),
                s.jsx("div", {
                  className: "mt-3 space-y-3",
                  children: (C.sizes || []).map((e, a) =>
                    s.jsxs(
                      "div",
                      {
                        className: "min-w-0 rounded-lg bg-dark-800 p-3",
                        children: [
                          s.jsxs("div", {
                            className:
                              "grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_minmax(0,0.6fr)]",
                            children: [
                              s.jsx(u, {
                                label: "Nome do tamanho",
                                value: e.name,
                                onChange: (t) => R(a, { name: t.target.value }),
                              }),
                              s.jsx(u, {
                                label: "Preco base",
                                type: "number",
                                step: "0.01",
                                value: e.base_price,
                                onChange: (t) =>
                                  R(a, { base_price: t.target.value }),
                              }),
                              s.jsx(u, {
                                label: "Max. sabores",
                                type: "number",
                                min: "1",
                                value: e.max_flavors,
                                onChange: (t) =>
                                  R(a, { max_flavors: t.target.value }),
                              }),
                              s.jsx(u, {
                                label: "Fatias",
                                type: "number",
                                min: "0",
                                value: e.slices,
                                onChange: (t) =>
                                  R(a, { slices: t.target.value }),
                              }),
                            ],
                          }),
                          s.jsxs("div", {
                            className:
                              "mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between",
                            children: [
                              s.jsxs("label", {
                                className:
                                  "flex items-center gap-2 text-sm text-white",
                                children: [
                                  s.jsx("input", {
                                    type: "checkbox",
                                    checked: e.active !== !1,
                                    onChange: (t) =>
                                      R(a, { active: t.target.checked }),
                                  }),
                                  "Ativo",
                                ],
                              }),
                              s.jsx(n, {
                                type: "button",
                                size: "sm",
                                variant: "danger",
                                className: "w-full sm:w-auto",
                                onClick: () => Ve(a),
                                children: "Remover",
                              }),
                            ],
                          }),
                        ],
                      },
                      `${e.id}-${a}`,
                    ),
                  ),
                }),
              ],
            }),
            s.jsxs("div", {
              className: "rounded-lg border border-dark-600 bg-dark-900/70 p-4",
              children: [
                s.jsxs("div", {
                  className: "flex items-center justify-between gap-3",
                  children: [
                    s.jsx("h4", {
                      className: "font-semibold text-white",
                      children: "Sabores",
                    }),
                    s.jsx(n, {
                      type: "button",
                      size: "sm",
                      onClick: Ie,
                      children: "Adicionar sabor",
                    }),
                  ],
                }),
                s.jsx("div", {
                  className: "mt-3 space-y-3",
                  children: (C.flavors || []).map((e, a) =>
                    s.jsxs(
                      "div",
                      {
                        className: "min-w-0 rounded-lg bg-dark-800 p-3",
                        children: [
                          s.jsxs("div", {
                            className:
                              "grid min-w-0 gap-3 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]",
                            children: [
                              s.jsx(u, {
                                label: "Sabor",
                                value: e.name,
                                onChange: (t) => W(a, { name: t.target.value }),
                              }),
                              s.jsx(u, {
                                label: "Descricao",
                                value: e.description || "",
                                onChange: (t) =>
                                  W(a, { description: t.target.value }),
                              }),
                            ],
                          }),
                          s.jsx("div", {
                            className:
                              "mt-3 grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4",
                            children: (C.sizes || []).map((t) => {
                              var r;
                              return s.jsx(
                                u,
                                {
                                  label: `Preco ${t.name}`,
                                  type: "number",
                                  step: "0.01",
                                  value:
                                    ((r = e.prices) == null
                                      ? void 0
                                      : r[t.id]) ??
                                    t.base_price ??
                                    0,
                                  onChange: (o) => Be(a, t.id, o.target.value),
                                },
                                t.id,
                              );
                            }),
                          }),
                          s.jsxs("div", {
                            className:
                              "mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between",
                            children: [
                              s.jsxs("label", {
                                className:
                                  "flex items-center gap-2 text-sm text-white",
                                children: [
                                  s.jsx("input", {
                                    type: "checkbox",
                                    checked: e.active !== !1,
                                    onChange: (t) =>
                                      W(a, { active: t.target.checked }),
                                  }),
                                  "Ativo",
                                ],
                              }),
                              s.jsx(n, {
                                type: "button",
                                size: "sm",
                                variant: "danger",
                                className: "w-full sm:w-auto",
                                onClick: () => c((t) => H(t, "flavors", a)),
                                children: "Remover",
                              }),
                            ],
                          }),
                        ],
                      },
                      `${e.id}-${a}`,
                    ),
                  ),
                }),
              ],
            }),
            s.jsxs("div", {
              className: "grid gap-4 xl:grid-cols-2",
              children: [
                s.jsxs("div", {
                  className:
                    "rounded-lg border border-dark-600 bg-dark-900/70 p-4",
                  children: [
                    s.jsxs("div", {
                      className:
                        "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
                      children: [
                        s.jsx("h4", {
                          className: "font-semibold text-white",
                          children: "Bordas",
                        }),
                        s.jsx(n, {
                          type: "button",
                          size: "sm",
                          onClick: () =>
                            c((e) =>
                              ee(e, "edges", {
                                name: "Nova borda",
                                price: 0,
                                active: !0,
                              }),
                            ),
                          children: "Adicionar borda",
                        }),
                      ],
                    }),
                    s.jsx("div", {
                      className: "mt-3 space-y-2",
                      children: (C.edges || []).map((e, a) =>
                        s.jsxs(
                          "div",
                          {
                            className:
                              "grid min-w-0 gap-2 rounded-lg bg-dark-800 p-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_110px_72px_auto]",
                            children: [
                              s.jsx(u, {
                                value: e.name,
                                onChange: (t) =>
                                  c((r) =>
                                    P(r, "edges", a, { name: t.target.value }),
                                  ),
                              }),
                              s.jsx(u, {
                                type: "number",
                                step: "0.01",
                                value: e.price,
                                onChange: (t) =>
                                  c((r) =>
                                    P(r, "edges", a, { price: t.target.value }),
                                  ),
                              }),
                              s.jsxs("label", {
                                className:
                                  "flex items-center gap-2 text-sm text-white",
                                children: [
                                  s.jsx("input", {
                                    type: "checkbox",
                                    checked: e.active !== !1,
                                    onChange: (t) =>
                                      c((r) =>
                                        P(r, "edges", a, {
                                          active: t.target.checked,
                                        }),
                                      ),
                                  }),
                                  "Ativo",
                                ],
                              }),
                              s.jsx(n, {
                                type: "button",
                                size: "sm",
                                variant: "danger",
                                className: "w-full xl:w-auto",
                                onClick: () => c((t) => H(t, "edges", a)),
                                children: "Remover",
                              }),
                            ],
                          },
                          `${e.name}-${a}`,
                        ),
                      ),
                    }),
                  ],
                }),
                s.jsxs("div", {
                  className:
                    "rounded-lg border border-dark-600 bg-dark-900/70 p-4",
                  children: [
                    s.jsxs("div", {
                      className:
                        "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
                      children: [
                        s.jsx("h4", {
                          className: "font-semibold text-white",
                          children: "Massas",
                        }),
                        s.jsx(n, {
                          type: "button",
                          size: "sm",
                          onClick: () =>
                            c((e) =>
                              ee(e, "doughs", {
                                name: "Nova massa",
                                price: 0,
                                active: !0,
                              }),
                            ),
                          children: "Adicionar massa",
                        }),
                      ],
                    }),
                    s.jsx("div", {
                      className: "mt-3 space-y-2",
                      children: (C.doughs || []).map((e, a) =>
                        s.jsxs(
                          "div",
                          {
                            className:
                              "grid min-w-0 gap-2 rounded-lg bg-dark-800 p-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_110px_72px_auto]",
                            children: [
                              s.jsx(u, {
                                value: e.name,
                                onChange: (t) =>
                                  c((r) =>
                                    P(r, "doughs", a, { name: t.target.value }),
                                  ),
                              }),
                              s.jsx(u, {
                                type: "number",
                                step: "0.01",
                                value: e.price,
                                onChange: (t) =>
                                  c((r) =>
                                    P(r, "doughs", a, {
                                      price: t.target.value,
                                    }),
                                  ),
                              }),
                              s.jsxs("label", {
                                className:
                                  "flex items-center gap-2 text-sm text-white",
                                children: [
                                  s.jsx("input", {
                                    type: "checkbox",
                                    checked: e.active !== !1,
                                    onChange: (t) =>
                                      c((r) =>
                                        P(r, "doughs", a, {
                                          active: t.target.checked,
                                        }),
                                      ),
                                  }),
                                  "Ativo",
                                ],
                              }),
                              s.jsx(n, {
                                type: "button",
                                size: "sm",
                                variant: "danger",
                                className: "w-full xl:w-auto",
                                onClick: () => c((t) => H(t, "doughs", a)),
                                children: "Remover",
                              }),
                            ],
                          },
                          `${e.name}-${a}`,
                        ),
                      ),
                    }),
                  ],
                }),
              ],
            }),
            s.jsxs("div", {
              className: "rounded-lg border border-dark-600 bg-dark-900/70 p-4",
              children: [
                s.jsx(F, {
                  label: "Regra de preco",
                  value: C.pricing_rule || "highest_flavor",
                  onChange: (e) =>
                    c((a) => ({ ...a, pricing_rule: e.target.value })),
                  options: [
                    {
                      value: "highest_flavor",
                      label: "Cobrar sabor mais caro",
                    },
                    {
                      value: "average_flavors",
                      label: "Cobrar media dos sabores",
                    },
                    { value: "sum_flavors", label: "Somar sabores" },
                    { value: "base_size", label: "Usar preco base do tamanho" },
                  ],
                }),
                s.jsx("p", {
                  className: "mt-2 text-xs text-gray-400",
                  children:
                    "Em pizza meio a meio, normalmente a loja cobra pelo sabor mais caro.",
                }),
              ],
            }),
          ],
        });
    return s.jsxs("div", {
      className: "overflow-hidden",
      children: [
        s.jsxs("div", {
          className: "mb-5 flex items-center justify-between",
          children: [
            s.jsxs("div", {
              children: [
                s.jsx("h1", {
                  className: "text-2xl font-bold text-white",
                  children: "Produtos",
                }),
                s.jsxs("p", {
                  className: "mt-0.5 text-sm text-gray-400",
                  children: [
                    (l == null ? void 0 : l.length) || 0,
                    " produto",
                    (l == null ? void 0 : l.length) !== 1 ? "s" : "",
                    " cadastrado",
                    (l == null ? void 0 : l.length) !== 1 ? "s" : "",
                  ],
                }),
              ],
            }),
            s.jsxs(n, {
              onClick: () => {
                (oe(), q(!0));
              },
              children: [
                s.jsx(X, { size: 18, className: "mr-2" }),
                "Novo produto",
              ],
            }),
          ],
        }),
        s.jsx(K, {
          className: "mb-6",
          children: s.jsxs(Q, {
            className: "p-4",
            children: [
              s.jsxs("div", {
                className: "grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-4",
                children: [
                  s.jsxs("div", {
                    className: "relative",
                    children: [
                      s.jsx(Qe, {
                        size: 18,
                        className:
                          "absolute left-4 top-1/2 -translate-y-1/2 text-gray-500",
                      }),
                      s.jsx(u, {
                        placeholder:
                          "Pesquisar produto pelo nome ou descricao...",
                        value: U,
                        onChange: (e) => te(e.target.value),
                        className: "pl-11",
                      }),
                    ],
                  }),
                  s.jsxs(n, {
                    variant: J ? "primary" : "outline",
                    onClick: () => fe((e) => !e),
                    className: "w-full lg:w-auto",
                    children: [
                      s.jsx(ue, { size: 18, className: "mr-2" }),
                      "Destaques",
                    ],
                  }),
                ],
              }),
              s.jsxs("div", {
                className: "mt-4 flex gap-2 overflow-x-auto pb-1",
                children: [
                  s.jsx("button", {
                    type: "button",
                    onClick: () => V(""),
                    className: `px-4 py-2 rounded-lg whitespace-nowrap transition-colors font-medium ${k ? "bg-dark-800 text-gray-300 hover:bg-dark-700" : "bg-white text-black"}`,
                    children: "Todos",
                  }),
                  _ == null
                    ? void 0
                    : _.map((e) =>
                        s.jsx(
                          "button",
                          {
                            type: "button",
                            title: e.name,
                            onClick: () => V(e.id),
                            className: `max-w-[140px] truncate px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors text-sm font-medium ${k === e.id ? "bg-white text-black" : "bg-dark-800 text-gray-300 hover:bg-dark-700"}`,
                            children: e.name,
                          },
                          e.id,
                        ),
                      ),
                ],
              }),
              s.jsxs("p", {
                className: "mt-3 text-sm text-gray-400",
                children: [
                  "Mostrando ",
                  g.length,
                  " de ",
                  (l == null ? void 0 : l.length) || 0,
                  " produtos",
                ],
              }),
            ],
          }),
        }),
        s.jsx(K, {
          className: "mb-4",
          children: s.jsx(Q, {
            className: "p-3",
            children: s.jsxs("div", {
              className: "flex flex-wrap items-center gap-2",
              children: [
                s.jsxs("label", {
                  className:
                    "flex shrink-0 items-center gap-2 text-xs text-gray-300",
                  children: [
                    s.jsx("input", {
                      type: "checkbox",
                      checked: Te,
                      onChange: De,
                      className: "rounded",
                    }),
                    s.jsx("span", {
                      className: "hidden sm:inline",
                      children: "Selecionar visíveis",
                    }),
                    s.jsx("span", {
                      className: "sm:hidden",
                      children: "Selecionar",
                    }),
                  ],
                }),
                D > 0 &&
                  s.jsxs("span", {
                    className:
                      "shrink-0 rounded-full bg-dark-700 px-2 py-0.5 text-xs text-gray-300",
                    children: [D, " sel."],
                  }),
                s.jsxs("div", {
                  className: "ml-auto flex flex-wrap gap-1.5",
                  children: [
                    s.jsx(n, {
                      type: "button",
                      variant: "outline",
                      size: "sm",
                      disabled: D === 0,
                      onClick: () => ne(!0),
                      children: "Ativar",
                    }),
                    s.jsx(n, {
                      type: "button",
                      variant: "secondary",
                      size: "sm",
                      disabled: D === 0,
                      onClick: () => ne(!1),
                      children: "Desativar",
                    }),
                    s.jsx(n, {
                      type: "button",
                      variant: "danger",
                      size: "sm",
                      disabled: D === 0,
                      onClick: Ge,
                      children: "Excluir",
                    }),
                    s.jsxs(n, {
                      type: "button",
                      variant: "secondary",
                      size: "sm",
                      disabled: g.length === 0,
                      onClick: Re,
                      children: [
                        s.jsx(He, { size: 14, className: "mr-1" }),
                        "Renumerar",
                      ],
                    }),
                  ],
                }),
              ],
            }),
          }),
        }),
        d
          ? s.jsxs("div", {
              className: "flex items-center justify-center py-16 text-gray-400",
              children: [
                s.jsx(Z, { size: 18, className: "mr-2 animate-pulse" }),
                "Carregando produtos...",
              ],
            })
          : g.length === 0
            ? s.jsx(K, {
                children: s.jsxs(Q, {
                  className:
                    "flex flex-col items-center justify-center p-12 text-center",
                  children: [
                    s.jsx(Z, { size: 36, className: "mb-2 text-gray-600" }),
                    s.jsx("p", {
                      className: "text-sm font-medium text-gray-400",
                      children: "Nenhum produto encontrado com esses filtros.",
                    }),
                    (U || k) &&
                      s.jsx(n, {
                        variant: "outline",
                        size: "sm",
                        className: "mt-3",
                        onClick: () => {
                          (te(""), V(""));
                        },
                        children: "Limpar filtros",
                      }),
                  ],
                }),
              })
            : s.jsx("div", {
                className:
                  "grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6",
                children: g.map((e, a) =>
                  s.jsx(
                    K,
                    {
                      className: e.is_active ? "" : "opacity-50",
                      children: s.jsxs(Q, {
                        className: "p-3",
                        children: [
                          s.jsxs("div", {
                            className:
                              "mb-2 flex items-start justify-between gap-2",
                            children: [
                              s.jsxs("div", {
                                className: "flex flex-1 items-start gap-2",
                                children: [
                                  s.jsx("input", {
                                    type: "checkbox",
                                    checked: y.includes(e.id),
                                    onChange: () => Ae(e.id),
                                    className: "mt-0.5 h-3.5 w-3.5 rounded",
                                    "aria-label": `Selecionar ${e.name}`,
                                  }),
                                  s.jsxs("div", {
                                    className: "min-w-0",
                                    children: [
                                      s.jsxs("div", {
                                        className:
                                          "flex flex-wrap items-center gap-1.5",
                                        children: [
                                          s.jsx("h3", {
                                            className:
                                              "line-clamp-2 text-sm font-semibold leading-snug text-white",
                                            children: e.name,
                                          }),
                                          s.jsxs(M, {
                                            variant: "default",
                                            children: [
                                              "Ordem ",
                                              Number(e.sort_order || 0),
                                            ],
                                          }),
                                        ],
                                      }),
                                      s.jsxs("div", {
                                        className:
                                          "mt-1.5 flex flex-wrap gap-1",
                                        children: [
                                          e.is_featured &&
                                            s.jsxs(M, {
                                              variant: "primary",
                                              children: [
                                                s.jsx(ue, {
                                                  size: 12,
                                                  className: "mr-1",
                                                }),
                                                "Destaque",
                                              ],
                                            }),
                                          e.is_promotional &&
                                            s.jsxs(M, {
                                              variant: "warning",
                                              children: [
                                                s.jsx(Je, {
                                                  size: 12,
                                                  className: "mr-1",
                                                }),
                                                "Promo",
                                              ],
                                            }),
                                          e.is_combo &&
                                            s.jsx(M, {
                                              variant: "info",
                                              children: "Combo",
                                            }),
                                          e.is_customizable &&
                                            s.jsx(M, {
                                              variant: "success",
                                              children: "Customizavel",
                                            }),
                                          !e.is_active &&
                                            s.jsx(M, {
                                              variant: "danger",
                                              children: "Inativo",
                                            }),
                                        ],
                                      }),
                                    ],
                                  }),
                                ],
                              }),
                              s.jsxs("div", {
                                className: "grid shrink-0 grid-cols-2 gap-0.5",
                                children: [
                                  s.jsx(n, {
                                    variant: "ghost",
                                    size: "sm",
                                    onClick: () => de(e.id, -1),
                                    disabled: a === 0,
                                    title: "Subir produto",
                                    children: s.jsx(We, { size: 14 }),
                                  }),
                                  s.jsx(n, {
                                    variant: "ghost",
                                    size: "sm",
                                    onClick: () => de(e.id, 1),
                                    disabled: a === g.length - 1,
                                    title: "Descer produto",
                                    children: s.jsx(Xe, { size: 14 }),
                                  }),
                                  s.jsx(n, {
                                    variant: "ghost",
                                    size: "sm",
                                    onClick: () => duplicateProduct(e),
                                    title: "Duplicar produto",
                                    "aria-label": "Duplicar produto",
                                    children: s.jsx(He, { size: 14 }),
                                  }),
                                  s.jsx(n, {
                                    variant: "ghost",
                                    size: "sm",
                                    onClick: () => Ce(e),
                                    children: s.jsx(Ze, { size: 14 }),
                                  }),
                                  e.is_active
                                    ? s.jsx(n, {
                                        variant: "ghost",
                                        size: "sm",
                                        onClick: () => ie(e.id),
                                        title: "Excluir produto",
                                        children: s.jsx(Y, {
                                          size: 14,
                                          className: "text-red-500",
                                        }),
                                      })
                                    : s.jsxs(s.Fragment, {
                                        children: [
                                          s.jsx(n, {
                                            variant: "ghost",
                                            size: "sm",
                                            onClick: () => we(e.id),
                                            title: "Ativar produto",
                                            children: s.jsx(Ye, {
                                              size: 14,
                                              className: "text-green-500",
                                            }),
                                          }),
                                          s.jsx(n, {
                                            variant: "ghost",
                                            size: "sm",
                                            onClick: () => ie(e.id),
                                            title: "Excluir produto",
                                            children: s.jsx(Y, {
                                              size: 14,
                                              className: "text-red-500",
                                            }),
                                          }),
                                        ],
                                      }),
                                ],
                              }),
                            ],
                          }),
                          e.description &&
                            s.jsx("p", {
                              className:
                                "mb-2 line-clamp-1 text-xs text-gray-400",
                              children: e.description,
                            }),
                          e.combo_description &&
                            s.jsx("p", {
                              className:
                                "mb-2 line-clamp-1 text-xs text-gray-400",
                              children: e.combo_description,
                            }),
                          s.jsx("div", {
                            className: "flex items-center gap-2 leading-none",
                            children: e.promotional_price
                              ? s.jsxs(s.Fragment, {
                                  children: [
                                    s.jsx("span", {
                                      className:
                                        "text-base font-bold text-white",
                                      children: S(e.promotional_price),
                                    }),
                                    s.jsx("span", {
                                      className:
                                        "text-xs text-gray-500 line-through",
                                      children: S(e.price),
                                    }),
                                  ],
                                })
                              : s.jsx("span", {
                                  className: "text-base font-bold text-white",
                                  children: S(e.price),
                                }),
                          }),
                          (() => {
                            const t = me(
                              e.promotional_price || e.price,
                              e.cost_price,
                            );
                            return s.jsxs("div", {
                              className:
                                "mt-2 grid grid-cols-3 gap-1 text-[10px]",
                              children: [
                                s.jsxs("div", {
                                  className: "rounded-md bg-dark-900 p-1.5",
                                  children: [
                                    s.jsx("p", {
                                      className: "text-gray-500",
                                      children: "Custo",
                                    }),
                                    s.jsx("p", {
                                      className: "text-gray-200 font-semibold",
                                      children: S(t.cost),
                                    }),
                                  ],
                                }),
                                s.jsxs("div", {
                                  className: "rounded-md bg-dark-900 p-1.5",
                                  children: [
                                    s.jsx("p", {
                                      className: "text-gray-500",
                                      children: "Lucro un.",
                                    }),
                                    s.jsx("p", {
                                      className:
                                        t.profit >= 0
                                          ? "text-green-400 font-semibold"
                                          : "text-red-400 font-semibold",
                                      children: S(t.profit),
                                    }),
                                  ],
                                }),
                                s.jsxs("div", {
                                  className: "rounded-md bg-dark-900 p-1.5",
                                  children: [
                                    s.jsx("p", {
                                      className: "text-gray-500",
                                      children: "Margem",
                                    }),
                                    s.jsxs("p", {
                                      className:
                                        t.margin >= 0
                                          ? "text-green-400 font-semibold"
                                          : "text-red-400 font-semibold",
                                      children: [t.margin.toFixed(1), "%"],
                                    }),
                                  ],
                                }),
                              ],
                            });
                          })(),
                          e.image_url
                            ? s.jsx("img", {
                                src: e.image_url,
                                alt: e.name,
                                className:
                                  "mt-2 h-16 w-full rounded-md object-cover 2xl:h-20",
                              })
                            : s.jsx("div", {
                                className:
                                  "mt-2 grid h-16 place-items-center rounded-md border border-dashed border-dark-600 bg-dark-900 text-[10px] text-gray-500 2xl:h-20",
                                children: "Sem imagem",
                              }),
                        ],
                      }),
                    },
                    e.id,
                  ),
                ),
              }),
        s.jsx(us, {
          isOpen: $,
          onClose: () => q(!1),
          title: N ? "Editar Produto" : "Novo Produto",
          size: "xl",
          children: s.jsxs("form", {
            onSubmit: ke,
            className: "space-y-4",
            children: [
              s.jsx(u, {
                label: "Nome do produto",
                required: !0,
                value: i.name,
                onChange: (e) => m((a) => ({ ...a, name: e.target.value })),
              }),
              s.jsx(ve, {
                label: "Descrição",
                value: i.description,
                onChange: (e) =>
                  m((a) => ({ ...a, description: e.target.value })),
                rows: 3,
              }),
              s.jsxs("div", {
                className:
                  "rounded-lg border border-dark-600 bg-dark-900/60 p-4 space-y-3",
                children: [
                  s.jsx("h3", {
                    className: "text-white font-semibold",
                    children: "Preco, custo e lucro",
                  }),
                  s.jsx("p", {
                    className: "text-xs text-gray-400",
                    children:
                      "Preco de custo e quanto a loja paga. Lucro bruto e o valor de venda menos o custo.",
                  }),
                  s.jsxs("div", {
                    className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
                    children: [
                      s.jsx(u, {
                        label: "Preco de venda",
                        type: "number",
                        step: "0.01",
                        required: !0,
                        value: i.price,
                        onChange: (e) =>
                          m((a) => ({ ...a, price: e.target.value })),
                      }),
                      s.jsx(u, {
                        label: "Preco de custo",
                        type: "number",
                        step: "0.01",
                        min: "0",
                        value: i.cost_price,
                        onChange: (e) =>
                          m((a) => ({ ...a, cost_price: e.target.value })),
                      }),
                    ],
                  }),
                  s.jsxs("div", {
                    className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
                    children: [
                      s.jsx(u, {
                        label: "Preco promocional (opcional)",
                        type: "number",
                        step: "0.01",
                        value: i.promotional_price,
                        onChange: (e) =>
                          m((a) => ({
                            ...a,
                            promotional_price: e.target.value,
                          })),
                      }),
                      s.jsx(F, {
                        label: "Como calcular custo",
                        options: [
                          {
                            value: "average_cost",
                            label: "Custo medio do estoque",
                          },
                          { value: "manual", label: "Custo manual fixo" },
                        ],
                        value: i.cost_method,
                        onChange: (e) =>
                          m((a) => ({ ...a, cost_method: e.target.value })),
                      }),
                    ],
                  }),
                  s.jsxs("div", {
                    className: "grid grid-cols-1 sm:grid-cols-3 gap-3",
                    children: [
                      s.jsxs("div", {
                        className: "rounded-lg bg-dark-800 p-3",
                        children: [
                          s.jsx("p", {
                            className: "text-xs text-gray-400",
                            children: "Venda usada",
                          }),
                          s.jsx("p", {
                            className: "text-white font-bold",
                            children: S(G.sale),
                          }),
                        ],
                      }),
                      s.jsxs("div", {
                        className: "rounded-lg bg-dark-800 p-3",
                        children: [
                          s.jsx("p", {
                            className: "text-xs text-gray-400",
                            children: "Lucro por unidade",
                          }),
                          s.jsx("p", {
                            className:
                              G.profit >= 0
                                ? "text-green-400 font-bold"
                                : "text-red-400 font-bold",
                            children: S(G.profit),
                          }),
                        ],
                      }),
                      s.jsxs("div", {
                        className: "rounded-lg bg-dark-800 p-3",
                        children: [
                          s.jsx("p", {
                            className: "text-xs text-gray-400",
                            children: "Margem",
                          }),
                          s.jsxs("p", {
                            className:
                              G.margin >= 0
                                ? "text-green-400 font-bold"
                                : "text-red-400 font-bold",
                            children: [G.margin.toFixed(1), "%"],
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
              s.jsx(F, {
                label: "Categoria",
                options: [
                  { value: "", label: "Selecione uma categoria" },
                  ...I,
                ],
                value: i.category_id,
                onChange: (e) =>
                  m((a) => ({ ...a, category_id: e.target.value })),
              }),
              s.jsx(ps, {
                label: "Imagem do produto",
                mediaType: "product",
                ownerType: "product",
                ownerId: N == null ? void 0 : N.id,
                valueUrl: i.image_url,
                storageKey: i.image_storage_key,
                onError: (e) => x.error(e),
                onChange: (e) =>
                  m((a) => ({
                    ...a,
                    image_url: e.url,
                    image_storage_key: e.storageKey,
                  })),
              }),
              s.jsxs("div", {
                className: "grid grid-cols-3 gap-4",
                children: [
                  s.jsxs("label", {
                    className: "flex items-center space-x-2",
                    children: [
                      s.jsx("input", {
                        type: "checkbox",
                        checked: i.is_featured,
                        onChange: (e) =>
                          m((a) => ({ ...a, is_featured: e.target.checked })),
                        className: "rounded",
                      }),
                      s.jsx("span", {
                        className: "text-white text-sm",
                        children: "Destaque",
                      }),
                    ],
                  }),
                  s.jsxs("label", {
                    className: "flex items-center space-x-2",
                    children: [
                      s.jsx("input", {
                        type: "checkbox",
                        checked: i.is_promotional,
                        onChange: (e) =>
                          m((a) => ({
                            ...a,
                            is_promotional: e.target.checked,
                          })),
                        className: "rounded",
                      }),
                      s.jsx("span", {
                        className: "text-white text-sm",
                        children: "Promocional",
                      }),
                    ],
                  }),
                  s.jsxs("label", {
                    className: "flex items-center space-x-2",
                    children: [
                      s.jsx("input", {
                        type: "checkbox",
                        checked: i.is_combo,
                        onChange: (e) =>
                          m((a) => ({ ...a, is_combo: e.target.checked })),
                        className: "rounded",
                      }),
                      s.jsx("span", {
                        className: "text-white text-sm",
                        children: "Combo",
                      }),
                    ],
                  }),
                  s.jsxs("label", {
                    className: "flex items-center space-x-2",
                    children: [
                      s.jsx("input", {
                        type: "checkbox",
                        checked: i.show_in_table_menu,
                        onChange: (e) =>
                          m((a) => ({
                            ...a,
                            show_in_table_menu: e.target.checked,
                          })),
                        className: "rounded",
                      }),
                      s.jsx("span", {
                        className: "text-white text-sm",
                        children: "Disponível nas mesas/QR Code",
                      }),
                    ],
                  }),
                ],
              }),
              s.jsxs("div", {
                className:
                  "rounded-lg border border-dark-600 bg-dark-900/60 p-4",
                children: [
                  s.jsxs("div", {
                    className: "grid gap-3 sm:grid-cols-[240px_1fr]",
                    children: [
                      s.jsx(F, {
                        label: "Tipo de produto",
                        value: i.product_type || "simple",
                        onChange: (e) => Fe(e.target.value),
                        options: [
                          { value: "simple", label: "Simples" },
                          { value: "customizable", label: "Customizavel" },
                          ...(Ne
                            ? [{ value: "pizza", label: "Pizza Avancada" }]
                            : []),
                        ],
                      }),
                      s.jsx("div", {
                        className:
                          "rounded-lg border border-dark-700 bg-dark-900 p-3 text-sm text-gray-300",
                        children:
                          i.product_type === "pizza"
                            ? s.jsxs("div", {
                                className: "flex items-start gap-3",
                                children: [
                                  s.jsx(pe, {
                                    className: "mt-0.5 text-yellow-400",
                                    size: 20,
                                  }),
                                  s.jsxs("div", {
                                    children: [
                                      s.jsx("p", {
                                        className: "font-semibold text-white",
                                        children: "Produto de pizzaria",
                                      }),
                                      s.jsx("p", {
                                        className: "mt-1 text-xs text-gray-400",
                                        children:
                                          "Use tamanhos, sabores, bordas e massas. O preco final soma o preco base com os adicionais escolhidos.",
                                      }),
                                    ],
                                  }),
                                ],
                              })
                            : i.product_type === "customizable"
                              ? s.jsx("p", {
                                  children:
                                    "Produto customizavel permite criar variacoes de preco, tamanhos, sabores, adicionais e escolhas antes de adicionar ao carrinho.",
                                })
                              : s.jsx("p", {
                                  children:
                                    "Produto simples entra direto no carrinho, sem tela de opcoes.",
                                }),
                      }),
                    ],
                  }),
                  i.product_type === "pizza"
                    ? Ke()
                    : i.product_type !== "simple" &&
                      s.jsxs("div", {
                        className: "mt-4 space-y-4",
                        children: [
                          s.jsxs("div", {
                            className:
                              "flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between",
                            children: [
                              s.jsxs("h3", {
                                className:
                                  "flex items-center gap-2 text-lg font-semibold text-white",
                                children: [
                                  s.jsx(es, { size: 18 }),
                                  "Grupos de opcoes",
                                ],
                              }),
                              s.jsxs("div", {
                                className: "flex flex-col gap-2 sm:flex-row",
                                children: [
                                  s.jsx(n, {
                                    type: "button",
                                    size: "sm",
                                    variant: "outline",
                                    onClick: Me,
                                    children: "Modelo Variacoes",
                                  }),
                                  s.jsx(n, {
                                    type: "button",
                                    size: "sm",
                                    variant: "outline",
                                    onClick: $e,
                                    children: "Modelo Pastel",
                                  }),
                                  s.jsxs(n, {
                                    type: "button",
                                    size: "sm",
                                    onClick: Pe,
                                    children: [
                                      s.jsx(X, { size: 16, className: "mr-1" }),
                                      "Grupo",
                                    ],
                                  }),
                                ],
                              }),
                            ],
                          }),
                          E.length === 0
                            ? s.jsx("div", {
                                className:
                                  "rounded-lg border border-dashed border-dark-600 p-4 text-sm text-gray-400",
                                children:
                                  "Nenhum grupo configurado. Use um modelo pronto ou crie grupos manuais para tamanhos, sabores, adicionais e variacoes de preco.",
                              })
                            : E.map((e, a) =>
                                s.jsxs(
                                  "div",
                                  {
                                    className:
                                      "rounded-lg border border-dark-600 bg-dark-800 p-4",
                                    children: [
                                      s.jsxs("div", {
                                        className:
                                          "mb-3 grid grid-cols-1 gap-3 sm:grid-cols-2",
                                        children: [
                                          s.jsx(u, {
                                            label: "Nome do grupo",
                                            value: e.name,
                                            onChange: (t) =>
                                              A(a, { name: t.target.value }),
                                          }),
                                          s.jsx(F, {
                                            label: "Tipo",
                                            value: e.type,
                                            onChange: (t) =>
                                              A(a, {
                                                type: t.target.value,
                                                max_select:
                                                  t.target.value === "single"
                                                    ? 1
                                                    : e.max_select,
                                              }),
                                            options: [
                                              {
                                                value: "single",
                                                label: "Escolha unica",
                                              },
                                              {
                                                value: "multiple",
                                                label: "Multipla escolha",
                                              },
                                            ],
                                          }),
                                          s.jsx(u, {
                                            label: "Minimo",
                                            type: "number",
                                            min: "0",
                                            value: e.min_select,
                                            onChange: (t) =>
                                              A(a, {
                                                min_select: t.target.value,
                                              }),
                                          }),
                                          s.jsx(u, {
                                            label: "Maximo",
                                            type: "number",
                                            min: "1",
                                            value: e.max_select,
                                            onChange: (t) =>
                                              A(a, {
                                                max_select: t.target.value,
                                              }),
                                          }),
                                        ],
                                      }),
                                      s.jsxs("div", {
                                        className:
                                          "mb-3 flex items-center justify-between gap-3",
                                        children: [
                                          s.jsxs("label", {
                                            className:
                                              "flex items-center space-x-2",
                                            children: [
                                              s.jsx("input", {
                                                type: "checkbox",
                                                checked: e.required,
                                                onChange: (t) =>
                                                  A(a, {
                                                    required: t.target.checked,
                                                  }),
                                                className: "rounded",
                                              }),
                                              s.jsx("span", {
                                                className: "text-sm text-white",
                                                children: "Obrigatorio",
                                              }),
                                            ],
                                          }),
                                          s.jsx(n, {
                                            type: "button",
                                            size: "sm",
                                            variant: "danger",
                                            onClick: () => Se(a),
                                            children: "Remover grupo",
                                          }),
                                        ],
                                      }),
                                      s.jsx("div", {
                                        className: "space-y-2",
                                        children: (e.items || []).map((t, r) =>
                                          s.jsxs(
                                            "div",
                                            {
                                              className:
                                                "grid grid-cols-1 gap-2 rounded-lg bg-dark-900 p-3 sm:grid-cols-[1fr_140px_auto]",
                                              children: [
                                                s.jsx(u, {
                                                  placeholder: "Nome da opcao",
                                                  value: t.name,
                                                  onChange: (o) =>
                                                    le(a, r, {
                                                      name: o.target.value,
                                                    }),
                                                }),
                                                s.jsx(u, {
                                                  type: "number",
                                                  step: "0.01",
                                                  min: "0",
                                                  placeholder: "Adicional",
                                                  value: t.additional_price,
                                                  onChange: (o) =>
                                                    le(a, r, {
                                                      additional_price:
                                                        o.target.value,
                                                    }),
                                                }),
                                                s.jsx(n, {
                                                  type: "button",
                                                  size: "sm",
                                                  variant: "ghost",
                                                  onClick: () => Oe(a, r),
                                                  children: s.jsx(Y, {
                                                    size: 16,
                                                  }),
                                                }),
                                              ],
                                            },
                                            t.id || r,
                                          ),
                                        ),
                                      }),
                                      s.jsxs(n, {
                                        type: "button",
                                        size: "sm",
                                        variant: "outline",
                                        className: "mt-3",
                                        onClick: () => Ee(a),
                                        children: [
                                          s.jsx(X, {
                                            size: 16,
                                            className: "mr-1",
                                          }),
                                          "Opcao",
                                        ],
                                      }),
                                    ],
                                  },
                                  e.id || a,
                                ),
                              ),
                        ],
                      }),
                ],
              }),
              i.is_combo &&
                s.jsx(ve, {
                  label: "Descrição do combo",
                  value: i.combo_description,
                  onChange: (e) =>
                    m((a) => ({ ...a, combo_description: e.target.value })),
                  rows: 2,
                }),
              s.jsx(u, {
                label: "Ordem de exibição",
                type: "number",
                value: i.sort_order,
                onChange: (e) =>
                  m((a) => ({ ...a, sort_order: e.target.value })),
              }),
              s.jsxs("div", {
                className: "border-t border-dark-600 pt-4 mt-4",
                children: [
                  s.jsxs("h3", {
                    className:
                      "text-lg font-semibold text-white mb-4 flex items-center gap-2",
                    children: [s.jsx(Z, { size: 20 }), "Controle de Estoque"],
                  }),
                  s.jsxs("label", {
                    className: "flex items-center space-x-2 mb-4",
                    children: [
                      s.jsx("input", {
                        type: "checkbox",
                        checked: i.track_inventory,
                        onChange: (e) =>
                          m((a) => ({
                            ...a,
                            track_inventory: e.target.checked,
                          })),
                        className: "rounded",
                      }),
                      s.jsx("span", {
                        className: "text-white text-sm",
                        children: "Controlar estoque deste produto",
                      }),
                    ],
                  }),
                  i.track_inventory &&
                    s.jsx(F, {
                      label: "Item de Estoque",
                      options: qe,
                      value: i.stock_item_id,
                      onChange: (e) =>
                        m((a) => ({ ...a, stock_item_id: e.target.value })),
                    }),
                ],
              }),
              s.jsxs("div", {
                className: "flex gap-4 pt-4",
                children: [
                  s.jsx(n, {
                    type: "submit",
                    className: "flex-1",
                    children: N ? "Atualizar" : "Criar",
                  }),
                  s.jsx(n, {
                    type: "button",
                    variant: "outline",
                    onClick: () => q(!1),
                    children: "Cancelar",
                  }),
                ],
              }),
            ],
          }),
        }),
      ],
    });
  };
export { Os as default };
