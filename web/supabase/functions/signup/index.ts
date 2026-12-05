// RackIt sign-up: creates a phone + password account that is ready to use straight away
// (no confirmation email, since the login address is built from the phone number).
// Deploy: supabase functions deploy signup --no-verify-jwt
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.48.1";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return reply({ error: "Bad request" }, 400); }
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const phone = str(b.phone, 30).replace(/\D/g, "");
  const password = typeof b.password === "string" ? b.password : "";
  const name = str(b.name, 60);
  const county = str(b.county, 40) || "Montserrado";
  const area = str(b.area, 60) || county;
  if (!name) return reply({ error: "Please enter your name" }, 400);
  if (phone.length < 7 || phone.length > 15) return reply({ error: "Please enter a valid phone number" }, 400);
  if (password.length < 8 || password.length > 72) return reply({ error: "Password must be at least 8 characters" }, 400);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await admin.auth.admin.createUser({
    email: `${phone}@phone.rackit.app`, password, email_confirm: true,
    user_metadata: { name, phone, county, area },
  });
  if (error) {
    if (/already|exists|registered/i.test(error.message)) return reply({ error: "This number already has an account. Log in instead." }, 409);
    console.error(error);
    return reply({ error: "Couldn't create the account. Please try again." }, 500);
  }
  return reply({ ok: true });
});
