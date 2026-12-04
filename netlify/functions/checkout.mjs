// POST /api/checkout  { items: [{ id, qty }…], delivery: 'recogida' | 'envio' }
// Crea el pedido, aparta las unidades y devuelve la dirección de pago de Stripe.
import { getDb, getStripe } from "./_shared/clients.mjs";
import { parseCheckoutBody, withQuantities, computeTotals, buildSessionParams, siteUrl, json, RESERVE_MINUTES } from "./_shared/shop.mjs";

export default async (req) => {
  if (req.method !== "POST") return json(405, { error: "Método no permitido." });

  let body;
  try { body = await req.json(); } catch { return json(400, { error: "Petición no válida." }); }
  const parsed = parseCheckoutBody(body);
  if (parsed.error) return json(400, { error: parsed.error });
  const { lines, ids, delivery } = parsed;

  const db = getDb();
  const cancel = (id, notes) => db.from("orders").update({ status: "cancelado", hold_until: null, notes }).eq("id", id);

  // 1. Pedido vacío; los importes se rellenan cuando sabemos que hay stock.
  const { data: order, error: ordErr } = await db.from("orders").insert({
    delivery, subtotal_cents: 0, shipping_cents: 0, total_cents: 0
  }).select("id, number").single();
  if (ordErr || !order) {
    console.error(ordErr);
    const why = [ordErr?.code, ordErr?.message].filter(Boolean).join(" ").slice(0, 160);
    return json(500, { error: `No hemos podido preparar el pago. Inténtalo de nuevo. (${why || "sin detalle"})` });
  }

  // 2. Apartar todas las unidades o ninguna.
  const { data: rows, error: resErr } = await db.rpc("reserve_stock", { p_order: order.id, p_lines: lines, p_minutes: RESERVE_MINUTES });
  if (resErr) {
    console.error(resErr);
    await cancel(order.id, "Error al apartar el stock");
    const why = [resErr.code, resErr.message].filter(Boolean).join(" ").slice(0, 160);
    return json(500, { error: `No hemos podido preparar el pago. Inténtalo de nuevo. (${why || "sin detalle"})` });
  }
  if (!rows || rows.length !== ids.length) {
    await cancel(order.id, "Sin stock suficiente");
    const { data: avail } = await db.from("catalog").select("id, stock, status").in("id", ids);
    const stock = Object.fromEntries((avail || []).map((r) => [r.id, r.status === "disponible" ? r.stock : 0]));
    const unavailable = lines.filter((l) => !(stock[l.id] >= l.qty)).map((l) => ({ id: l.id, available: stock[l.id] || 0 }));
    return json(409, { error: "No quedan unidades suficientes de algún producto de tu cesta.", unavailable });
  }

  // 3. Importes con los precios de la base de datos.
  const items = withQuantities(rows, lines);
  const totals = computeTotals(items, delivery);
  await db.from("orders").update({ subtotal_cents: totals.subtotal, shipping_cents: totals.shipping, total_cents: totals.total }).eq("id", order.id);

  // 4. Sesión de pago en Stripe.
  try {
    const session = await getStripe().checkout.sessions.create(
      buildSessionParams({ order, items, delivery, totals, site: siteUrl() })
    );
    await db.from("orders").update({ stripe_session_id: session.id }).eq("id", order.id);
    return json(200, { url: session.url, order: order.number });
  } catch (err) {
    console.error(err);
    await cancel(order.id, "Error al crear el pago en Stripe");
    return json(502, { error: "El servicio de pago no responde. Inténtalo en unos minutos." });
  }
};
