// RackIt sign-up: creates a phone + password account that is ready to use straight away
// (no confirmation email, since the login address is built from the phone number).
// Deploy: supabase functions deploy signup --no-verify-jwt  (also saves the security question for "Forgot password")
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.48.1";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

export const QUESTIONS = [
  "What is your mother's first name?",
  "What town or village were you born in?",
  "What was the name of your first school?",
  "What is your best friend's name?",
  "What is your favourite food?",
];
const normalize = (a: string) => a.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
async function hashAnswer(answer: string, salt: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(normalize(answer)), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 100000 }, key, 256);
  return hex(bits);
}

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

export async function saveRecovery(userId: string, question: string, answer: string) {
  const salt = crypto.randomUUID();
  const { error } = await admin.from("account_recovery").upsert({
    user_id: userId, question, answer_hash: await hashAnswer(answer, salt), salt, failed_attempts: 0, locked_until: null, updated_at: new Date().toISOString(),
  });
  return error;
}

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
  const question = str(b.question, 120), answer = str(b.answer, 100);
  if (!QUESTIONS.includes(question)) return reply({ error: "Please choose a security question" }, 400);
  if (normalize(answer).length < 2) return reply({ error: "Please answer your security question" }, 400);

  const { data: created, error } = await admin.auth.admin.createUser({
    email: `${phone}@phone.rackit.app`, password, email_confirm: true,
    user_metadata: { name, phone, county, area },
  });
  if (error) {
    if (/already|exists|registered/i.test(error.message)) return reply({ error: "This number already has an account. Log in instead." }, 409);
    console.error(error);
    return reply({ error: "Couldn't create the account. Please try again." }, 500);
  }
  const recErr = await saveRecovery(created.user!.id, question, answer);
  if (recErr) console.error(recErr);
  return reply({ ok: true });
});
