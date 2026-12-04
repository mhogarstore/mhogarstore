// POST /api/stripe-webhook  (lo llama Stripe, no la web)
// Pago completado → pedido pagado y stock descontado.
// Sesión caducada o pago fallido → pedido cancelado y unidades liberadas.
import { getDb, getStripe } from "./_shared/clients.mjs";
import { json } from "./_shared/shop.mjs";

export default async (req) => {
  if (req.method !== "POST") return json(405, { error: "Método no permitido." });

  let event;
  try {
    const raw = await req.text();
    event = getStripe().webhooks.constructEvent(raw, req.headers.get("stripe-signature"), process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error("Firma de webhook no válida:", err.message);
    return json(400, { error: "Firma no válida." });
  }

  const session = event.data.object;
  const orderId = session?.metadata?.order_id;
  if (!orderId) return json(200, { ignored: true });

  const db = getDb();
  const { data: order } = await db.from("orders").select("id, status").eq("id", orderId).single();
  if (!order) return json(200, { ignored: true });

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      if (session.payment_status !== "paid" || order.status === "pagado") break;
      // Marca el pedido como pagado y resta el stock en una sola operación (solo la primera vez).
      const { error: doneErr } = await db.rpc("complete_order", { p_order: orderId });
      if (doneErr) { console.error(doneErr); return json(500, { error: "No se ha podido registrar el pago." }); }
      const c = session.customer_details || {};
      const ship = session.collected_information?.shipping_details || session.shipping_details || null;
      await db.from("orders").update({
        customer_name: ship?.name || c.name || null,
        customer_email: c.email || null,
        customer_phone: c.phone || null,
        shipping_address: ship?.address || null,
        stripe_payment_id: typeof session.payment_intent === "string" ? session.payment_intent : null
      }).eq("id", orderId);
      break;
    }
    case "checkout.session.expired":
    case "checkout.session.async_payment_failed": {
      if (order.status !== "pendiente") break;
      // Al cancelar el pedido, sus unidades apartadas vuelven a estar a la venta.
      await db.from("orders").update({ status: "cancelado", hold_until: null }).eq("id", orderId);
      break;
    }
  }
  return json(200, { received: true });
};
