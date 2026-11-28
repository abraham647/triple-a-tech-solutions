import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const UUID_RE = /^[0-9a-fA-F-]{8,64}$/;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const escapeHtml = (value: unknown) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const htmlPage = (content: string, status = 200) =>
  new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Employee Verification | Triple A Tech Solutions</title><style>body{font-family:system-ui,sans-serif;max-width:38rem;margin:0 auto;padding:2rem 1rem;line-height:1.55}header{margin-bottom:1.5rem;padding-bottom:1rem}img{width:6rem;height:6rem;object-fit:cover;border-radius:50%}main{overflow-wrap:anywhere}h1{font-size:1.5rem}h2{font-size:1.25rem;margin-bottom:.25rem}.status{font-weight:700}</style></head><body>${content}</body></html>`,
    {
      status,
      headers: {
        ...corsHeaders,
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    },
  );

const verificationPage = (record: Record<string, unknown> | null, status = 200) => {
  if (!record) {
    return htmlPage(
      "<header><strong>Triple A Tech Solutions</strong></header><main><h1>Employee Verification</h1><p>Employee not found.</p></main>",
      status,
    );
  }

  const active = Boolean(record.is_active);
  const name = escapeHtml(record.name);
  const role = escapeHtml(record.role);
  const photoUrl = typeof record.photo_url === "string" && /^https:\/\//i.test(record.photo_url)
    ? escapeHtml(record.photo_url)
    : "";
  const hiredAt = typeof record.hired_at === "string" ? new Date(record.hired_at) : null;
  const hiredSince = hiredAt && !Number.isNaN(hiredAt.getTime())
    ? `<p>Employed since ${escapeHtml(new Intl.DateTimeFormat("en-KE", { dateStyle: "long" }).format(hiredAt))}</p>`
    : "";
  const photo = photoUrl ? `<img src="${photoUrl}" alt="${name}">` : "";
  const employeeStatus = active ? "Active Employee" : "Suspended — Not Active";
  const title = active ? "Verified Employee" : "Suspended Employee";

  return htmlPage(
    `<header><strong>Triple A Tech Solutions</strong></header><main><h1>Employee Verification</h1><p class="status">${title}</p>${photo}<h2>${name}</h2><p>${role}</p>${hiredSince}<p>${employeeStatus}</p></main>`,
    status,
  );
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const browserRequest = req.method === "GET";

  if (!browserRequest && req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  try {
    const requestUrl = new URL(req.url);
    const body = browserRequest
      ? {}
      : await req.json().catch(() => ({})) as Record<string, unknown>;
    const qrCode = browserRequest
      ? requestUrl.searchParams.get("qr_code")?.trim() ?? ""
      : typeof body?.qr_code === "string" ? body.qr_code.trim() : "";

    if (!qrCode || qrCode.length > 64 || !UUID_RE.test(qrCode)) {
      return browserRequest
      ? htmlPage("<header><strong>Triple A Tech Solutions</strong></header><main><h1>Employee Verification</h1><p>Invalid QR code.</p></main>")
        : json({ error: "Invalid QR code" }, 400);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );

    const { data, error } = await supabase
      .rpc("verify_employee_qr", { _qr_code: qrCode })
      .maybeSingle();

    if (error) {
      console.error("verify-employee rpc error", error);
      return browserRequest
        ? htmlPage("<header><strong>Triple A Tech Solutions</strong></header><main><h1>Employee Verification</h1><p>Unable to verify this employee right now.</p></main>", 500)
        : json({ error: "Verification failed" }, 500);
    }

    const record = data as Record<string, unknown> | null;
    if (!record || record.released_at) {
      return browserRequest
        ? verificationPage(null)
        : json({ employee: null }, 200);
    }

    return browserRequest
      ? verificationPage(record)
      : json({ employee: record }, 200);
  } catch (error) {
    console.error("verify-employee error", error);
    return browserRequest
      ? htmlPage("<header><strong>Triple A Tech Solutions</strong></header><main><h1>Employee Verification</h1><p>Unable to verify this employee right now.</p></main>", 500)
      : json({ error: "Verification failed" }, 500);
  }
});