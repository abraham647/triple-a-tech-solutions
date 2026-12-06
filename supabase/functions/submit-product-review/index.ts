import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { normalizeKePhone } from "../_shared/phone.ts";

const BodySchema = z.object({
  product_id: z.string().uuid(),
  order_code: z.string().trim().min(8).max(32),
  customer_phone: z.string().trim().min(7).max(30),
  customer_name: z.string().trim().min(1).max(120),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().default(""),
  content: z.string().trim().min(5).max(2000),
});

Deno.serve(async (req) => {
  const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Use POST" }, 405);

  try {
    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) return json({ error: "Please check the review details and try again." }, 400);
    const body = parsed.data;
    const suppliedPhone = normalizeKePhone(body.customer_phone);
    if (!suppliedPhone) return json({ error: "Enter a valid Kenyan phone number." }, 400);

    const db = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } },
    );

    const { data: order, error: orderError } = await db
      .from("orders")
      .select("id, status, product_id, customer_phone")
      .eq("tracking_code", body.order_code.toUpperCase())
      .maybeSingle();

    if (orderError) {
      console.error("Review order verification failed:", orderError);
      return json({ error: "We could not verify the order right now." }, 500);
    }
    const storedPhone = order?.customer_phone ? normalizeKePhone(order.customer_phone) : null;
    if (!order || order.status !== "paid" || order.product_id !== body.product_id || storedPhone !== suppliedPhone) {
      return json({ error: "A paid order with that reference and phone number could not be verified for this product." }, 400);
    }

    const { error: insertError } = await db.from("product_reviews").insert({
      product_id: body.product_id,
      order_id: order.id,
      customer_name: body.customer_name,
      rating: body.rating,
      title: body.title,
      content: body.content,
    });

    if (insertError?.code === "23505") return json({ error: "A review has already been submitted for this order and product." }, 409);
    if (insertError) {
      console.error("Product review insert failed:", insertError);
      return json({ error: "Could not save your review. Please try again." }, 500);
    }

    return json({ ok: true, message: "Review submitted for moderation." });
  } catch (error) {
    console.error("submit-product-review error:", error);
    return json({ error: "Unexpected error. Please try again." }, 500);
  }
});