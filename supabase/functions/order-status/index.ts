import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { normalizeKePhone } from "../_shared/phone.ts";

const Schema = z.object({
  order_id: z.string().uuid().optional(),
  tracking_code: z.string().trim().min(8).max(32).optional(),
  customer_phone: z.string().trim().min(7).max(30),
}).refine(value => Boolean(value.order_id || value.tracking_code));

Deno.serve(async (req) => {
  const json = (payload: unknown, status = 200) => new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Use POST" }, 405);

  try {
    const parsed = Schema.safeParse(await req.json());
    if (!parsed.success) return json({ error: "Enter an order reference and checkout phone." }, 400);
    const suppliedPhone = normalizeKePhone(parsed.data.customer_phone);
    if (!suppliedPhone) return json({ error: "Enter a valid Kenyan phone number." }, 400);

    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) return json({ error: "Order tracking is not available right now." }, 500);
    const db = createClient(url, serviceKey, { auth: { persistSession: false } });

    let query = db
      .from("orders")
      .select("tracking_code, status, amount, payment_method, product_name, quantity, created_at, mpesa_receipt, customer_phone");
    query = parsed.data.order_id
      ? query.eq("id", parsed.data.order_id)
      : query.eq("tracking_code", parsed.data.tracking_code?.toUpperCase() ?? "");

    const { data: order, error } = await query.maybeSingle();
    if (error) {
      console.error("order-status query failed:", error);
      return json({ error: "Could not read order status." }, 500);
    }

    const storedPhone = order?.customer_phone ? normalizeKePhone(order.customer_phone) : null;
    if (!order || storedPhone !== suppliedPhone) {
      return json({ error: "Order not found. Check the reference and checkout phone." }, 404);
    }

    const { customer_phone: _privatePhone, ...publicOrder } = order;
    return json(publicOrder);
  } catch (error) {
    console.error("order-status error:", error);
    return json({ error: "Unexpected error." }, 500);
  }
});