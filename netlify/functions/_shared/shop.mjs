// Lógica común de la tienda, sin dependencias externas, para poder probarla aislada.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const MAX_ITEMS = 20;
export const RESERVE_MINUTES = 35;   // un poco más que la sesión de Stripe (30 min)
export const SESSION_MINUTES = 30;   // mínimo que permite Stripe

export function shippingConfig(env = process.env) {
  return {
    cost: int(env.SHIP_COST_CENTS, 2500),
    freeFrom: int(env.SHIP_FREE_FROM_CENTS, 8000)
  };
}

function int(v, fallback) {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export const MAX_QTY = 99;

// Valida el cuerpo que manda la web:
// { items: [{ id: uuid, qty: 2 }, …] | [uuid, …], delivery: 'recogida' | 'envio' }
// Junta líneas repetidas sumando unidades.
export function parseCheckoutBody(body) {
  if (!body || typeof body !== "object") return { error: "Petición vacía." };
  const raw = Array.isArray(body.items) ? body.items : [];
  const qty = new Map();
  for (const x of raw) {
    const id = String(x && typeof x === "object" ? x.id : x);
    const n = x && typeof x === "object" ? Number(x.qty) : 1;
    if (!UUID.test(id)) return { error: "Hay un producto no válido en la cesta." };
    if (!Number.isInteger(n) || n < 1) return { error: "Hay una cantidad no válida en la cesta." };
    qty.set(id, (qty.get(id) || 0) + n);
  }
  if (!qty.size) return { error: "La cesta está vacía." };
  if (qty.size > MAX_ITEMS) return { error: `Como máximo ${MAX_ITEMS} productos distintos por pedido.` };
  if ([...qty.values()].some((n) => n > MAX_QTY)) return { error: `Como máximo ${MAX_QTY} unidades de cada producto.` };
  const lines = [...qty].map(([id, q]) => ({ id, qty: q }));
  const delivery = body.delivery === "envio" ? "envio" : "recogida";
  return { lines, ids: lines.map((l) => l.id), delivery };
}

// Une los productos de la base de datos con las unidades pedidas.
export function withQuantities(items, lines) {
  return lines.map((l) => ({ ...items.find((it) => it.id === l.id), qty: l.qty })).filter((it) => it.price_cents);
}

// Calcula el pedido SIEMPRE con los precios de la base de datos, nunca con los del navegador.
export function computeTotals(items, delivery, ship = shippingConfig()) {
  const subtotal = items.reduce((s, it) => s + it.price_cents * (it.qty || 1), 0);
  const shipping = delivery === "envio" && subtotal < ship.freeFrom ? ship.cost : 0;
  return { subtotal, shipping, total: subtotal + shipping };
}

export function siteUrl(env = process.env) {
  return (env.SITE_URL || env.URL || "http://localhost:8888").replace(/\/+$/, "");
}

// Parámetros de la sesión de Stripe Checkout.
export function buildSessionParams({ order, items, delivery, totals, site, now = Date.now() }) {
  const params = {
    mode: "payment",
    locale: "es",
    currency: "eur",
    client_reference_id: order.id,
    metadata: { order_id: order.id, order_number: String(order.number) },
    payment_intent_data: { metadata: { order_id: order.id, order_number: String(order.number) } },
    line_items: items.map((it) => ({
      quantity: it.qty || 1,
      price_data: {
        currency: "eur",
        unit_amount: it.price_cents,
        product_data: { name: `${it.title} · Ref. ${it.ref}` }
      }
    })),
    phone_number_collection: { enabled: true },
    expires_at: Math.floor(now / 1000) + SESSION_MINUTES * 60,
    success_url: `${site}/gracias.html?pedido=${order.number}`,
    cancel_url: `${site}/?pago=cancelado&s={CHECKOUT_SESSION_ID}`
  };
  if (delivery === "envio") {
    params.shipping_address_collection = { allowed_countries: ["ES"] };
    params.shipping_options = [{
      shipping_rate_data: {
        type: "fixed_amount",
        display_name: totals.shipping ? "Envío a domicilio" : "Envío a domicilio gratis",
        fixed_amount: { amount: totals.shipping, currency: "eur" }
      }
    }];
  }
  return params;
}

export function json(status, data) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}
