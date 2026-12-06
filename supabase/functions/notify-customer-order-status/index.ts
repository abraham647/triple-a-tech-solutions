import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { sendCustomerSms } from "../_shared/notify.ts";

const BodySchema = z.object({ order_id: z.string().uuid(), status: z.literal("dispatched") });
const TRACKING_URL = "https://www.tripleatechsolutions.co.ke/track-order";

Deno.serve(async (req) => {
  const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Use POST" }, 405);

  try {
    const authorization = req.headers.get("Authorization") ?? "";
    const token = authorization.replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Sign in as an administrator to send this update." }, 401);

    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) return json({ error: "Invalid order update." }, 400);

    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) return json({ error: "Order messaging is not configured." }, 500);
    const db = createClient(url, serviceKey, { auth: { persistSession: false } });

    const { data: authData, error: authError } = await db.auth.getUser(token);
    if (authError || !authData.user) return json({ error: "Your session could not be verified." }, 401);

    const { data: role, error: roleError } = await db
      .from("user_roles")
      .select("role")
      .eq("user_id", authData.user.id)
      .eq("role", "admin")
      .maybeSingle();
    if (roleError || !role) return json({ error: "Administrator access is required." }, 403);

    const { data: order, error: orderError } = await db
      .from("orders")
      .select("status, customer_name, customer_phone, tracking_code")
      .eq("id", parsed.data.order_id)
      .maybeSingle();
    if (orderError || !order) return json({ error: "Order not found." }, 404);
    if (order.status !== "dispatched") return json({ error: "Update the order to dispatched before sending its SMS." }, 409);

    const trackingLink = `${TRACKING_URL}?order=${encodeURIComponent(order.tracking_code)}`;
    const result = await sendCustomerSms(
      order.customer_phone,
      `Triple A Tech: Your order ${order.tracking_code} has been dispatched. Track it here: ${trackingLink}`,
    );
    if (!result.ok) return json({ error: "Order status was saved, but the customer SMS could not be sent." }, 502);

    return json({ ok: true });
  } catch (error) {
    console.error("notify-customer-order-status error:", error);
    return json({ error: "Could not send the customer update." }, 500);
  }
});