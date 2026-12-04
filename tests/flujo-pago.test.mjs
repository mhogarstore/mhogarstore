// Prueba el flujo completo de pago con una base de datos y un Stripe simulados en memoria.
import { test, mock } from "node:test";
import assert from "node:assert/strict";

const A = "6f1c2b3a-1111-4a2b-8c3d-000000000001";
const B = "6f1c2b3a-1111-4a2b-8c3d-000000000002";

// --- Base de datos simulada -------------------------------------------------
const state = { items: [], orders: [], order_items: [], catalog: [] };
function reset() {
  state.items = [
    { id: A, ref: "0001", title: "Aparador", price_cents: 42000, status: "disponible", stock: 1 },
    { id: B, ref: "0002", title: "Vela", price_cents: 1800, status: "disponible", stock: 3 }
  ];
  state.orders = []; state.order_items = [];
}
const held = (id) => state.order_items
  .filter((oi) => oi.item_id === id && state.orders.some((o) => o.id === oi.order_id && o.status === "pendiente" && o.hold_until))
  .reduce((s, oi) => s + oi.quantity, 0);
const fakeDb = {
  async rpc(name, args) {
    if (name === "reserve_stock") {
      const { p_order, p_lines } = args;
      for (const l of p_lines) {
        const it = state.items.find((i) => i.id === l.id);
        if (!it || it.status !== "disponible" || it.stock - held(l.id) < l.qty) return { data: [] };
      }
      p_lines.forEach((l) => {
        const it = state.items.find((i) => i.id === l.id);
        state.order_items.push({ order_id: p_order, item_id: l.id, title: it.title, price_cents: it.price_cents, quantity: l.qty });
      });
      state.orders.find((o) => o.id === p_order).hold_until = "x";
      return { data: state.items.filter((i) => p_lines.some((l) => l.id === i.id)) };
    }
    if (name === "complete_order") {
      const o = state.orders.find((x) => x.id === args.p_order);
      if (!o || o.status !== "pendiente") return { data: false };
      o.status = "pagado"; o.hold_until = null;
      state.order_items.filter((oi) => oi.order_id === o.id).forEach((oi) => {
        const it = state.items.find((i) => i.id === oi.item_id);
        it.stock = Math.max(it.stock - oi.quantity, 0);
        if (!it.stock) it.status = "vendido";
      });
      return { data: true };
    }
    return { data: null };
  },
  from(table) {
    if (table === "catalog") state.catalog = state.items.map((i) => ({ id: i.id, status: i.status, stock: Math.max(i.stock - held(i.id), 0) }));
    const rows = state[table];
    const q = {
      _f: [], _patch: null, _ins: null,
      select() { return q; },
      in(col, vals) { q._f.push((r) => vals.includes(r[col])); return q; },
      eq(col, val) { q._f.push((r) => r[col] === val); return q; },
      insert(v) {
        const list = (Array.isArray(v) ? v : [v]).map((x) => table === "orders" ? { id: "ord-" + (rows.length + 1), number: 1001 + rows.length, status: "pendiente", ...x } : x);
        rows.push(...list); q._ins = list; return q;
      },
      update(p) { q._patch = p; return q; },
      single() { return q.then((r) => ({ data: r.data?.[0] ?? null })); },
      then(res, rej) {
        if (q._ins) return Promise.resolve({ data: q._ins }).then(res, rej);
        const hit = rows.filter((r) => q._f.every((f) => f(r)));
        if (q._patch) hit.forEach((r) => Object.assign(r, q._patch));
        return Promise.resolve({ data: hit }).then(res, rej);
      }
    };
    return q;
  }
};

// --- Stripe simulado ----------------------------------------------------------
let lastParams;
const fakeStripe = {
  checkout: { sessions: { async create(p) { lastParams = p; return { id: "cs_test_1", url: "https://checkout.stripe.com/c/pay/cs_test_1" }; } } },
  webhooks: { constructEvent(raw, sig) { if (sig !== "firma-ok") throw new Error("bad sig"); return JSON.parse(raw); } }
};

mock.module("../netlify/functions/_shared/clients.mjs", {
  namedExports: { getDb: () => fakeDb, getStripe: () => fakeStripe }
});
const checkout = (await import("../netlify/functions/checkout.mjs")).default;
const webhook = (await import("../netlify/functions/stripe-webhook.mjs")).default;

const post = (body) => new Request("http://x/api/checkout", { method: "POST", body: JSON.stringify(body) });
const hook = (type, extra = {}, sig = "firma-ok") => new Request("http://x/api/stripe-webhook", {
  method: "POST", headers: { "stripe-signature": sig },
  body: JSON.stringify({ type, data: { object: { metadata: { order_id: "ord-1" }, payment_status: "paid", customer_details: { email: "c@x.com", name: "Ana", phone: "+34600" }, ...extra } } })
});

test("pago completo: aparta unidades, cobra con precios del servidor y resta el stock", async () => {
  reset();
  const r = await checkout(post({ items: [{ id: A, qty: 1 }, { id: B, qty: 2 }], delivery: "envio" }));
  assert.equal(r.status, 200);
  assert.equal((await r.json()).url, "https://checkout.stripe.com/c/pay/cs_test_1");
  assert.equal(state.orders[0].total_cents, 45600);           // 420 + 2 × 18, envío gratis
  assert.equal(state.orders[0].stripe_session_id, "cs_test_1");
  assert.deepEqual(lastParams.line_items.map((l) => [l.price_data.unit_amount, l.quantity]), [[42000, 1], [1800, 2]]);

  // Mientras tanto otra persona pide 2 velas: solo queda 1 libre
  const r2 = await checkout(post({ items: [{ id: B, qty: 2 }] }));
  assert.equal(r2.status, 409);
  assert.deepEqual((await r2.json()).unavailable, [{ id: B, available: 1 }]);
  assert.equal(state.orders[1].status, "cancelado");
  // …pero 1 vela sí puede
  assert.equal((await checkout(post({ items: [{ id: B, qty: 1 }] }))).status, 200);

  assert.equal((await webhook(hook("checkout.session.completed", {}, "falsa"))).status, 400);
  assert.equal((await webhook(hook("checkout.session.completed"))).status, 200);
  assert.equal(state.orders[0].status, "pagado");
  assert.equal(state.orders[0].customer_email, "c@x.com");
  assert.deepEqual(state.items.map((i) => [i.stock, i.status]), [[0, "vendido"], [1, "disponible"]]);

  // Avisos repetidos de Stripe no restan dos veces ni cancelan
  await webhook(hook("checkout.session.completed"));
  await webhook(hook("checkout.session.expired"));
  assert.equal(state.orders[0].status, "pagado");
  assert.equal(state.items[1].stock, 1);
});

test("pago abandonado: la sesión caduca y las unidades vuelven a estar a la venta", async () => {
  reset();
  await checkout(post({ items: [A] }));                       // formato antiguo: lista de ids
  assert.equal((await checkout(post({ items: [A] }))).status, 409);
  await webhook(hook("checkout.session.expired"));
  assert.equal(state.orders[0].status, "cancelado");
  assert.equal(state.items[0].stock, 1);
  assert.equal((await checkout(post({ items: [A] }))).status, 200);
});

test("cesta no válida", async () => {
  reset();
  assert.equal((await checkout(post({ items: [] }))).status, 400);
  assert.equal((await checkout(new Request("http://x", { method: "GET" }))).status, 405);
});
