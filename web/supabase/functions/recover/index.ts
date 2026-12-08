// RackIt "Forgot password" with a security question.
//   { action: "question", phone }                      → { question }
//   { action: "reset", phone, answer, password }       → { ok }   (every 5 wrong answers locks: 15 min, 30 min, 1 h … up to 24 h)
//   { action: "set", question, answer }  + user's JWT  → { ok }   (add or change your question)
// Deploy: supabase functions deploy recover --no-verify-jwt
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
const safeEqual = (a: string, b: string) => a.length === b.length && [...a].reduce((d, c, i) => d | (c.charCodeAt(0) ^ b.charCodeAt(i)), 0) === 0;

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function userIdForPhone(phone: string): Promise<string | null> {
  const { data } = await admin.from("profiles").select("id").eq("phone", phone).limit(1).maybeSingle();
  return data?.id ?? null;
}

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
  const action = str(b.action, 20);

  if (action === "set") {
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: u } = await admin.auth.getUser(token);
    if (!u?.user) return reply({ error: "Please log in again." }, 401);
    const question = str(b.question, 120), answer = str(b.answer, 100);
    if (!QUESTIONS.includes(question)) return reply({ error: "Please choose a question." }, 400);
    if (normalize(answer).length < 2) return reply({ error: "Please type an answer." }, 400);
    const err = await saveRecovery(u.user.id, question, answer);
    return err ? reply({ error: "Couldn't save. Try again." }, 500) : reply({ ok: true });
  }

  const phone = str(b.phone, 30).replace(/\D/g, "");
  if (phone.length < 7) return reply({ error: "Please enter a valid phone number" }, 400);
  const userId = await userIdForPhone(phone);
  if (!userId) return reply({ error: "No account found for this number." }, 404);
  const { data: rec } = await admin.from("account_recovery").select("*").eq("user_id", userId).maybeSingle();
  if (!rec) return reply({ error: "This account has no security question yet. Contact RackIt support to reset your password." }, 404);

  if (action === "question") return reply({ question: rec.question });

  if (action === "reset") {
    if (rec.locked_until && Date.parse(rec.locked_until) > Date.now()) {
      const mins = Math.ceil((Date.parse(rec.locked_until) - Date.now()) / 60000);
      return reply({ error: `Too many wrong answers. Try again in ${mins} minute${mins === 1 ? "" : "s"}.` }, 429);
    }
    const password = typeof b.password === "string" ? b.password : "";
    if (password.length < 8 || password.length > 72) return reply({ error: "Password must be at least 8 characters" }, 400);
    const ok = safeEqual(await hashAnswer(str(b.answer, 100), rec.salt), rec.answer_hash);
    if (!ok) {
      // counted atomically in the database; the count is never reset by a lockout, so each lockout is longer
      const { data: f } = await admin.rpc("recovery_fail", { p_user: userId });
      const row = Array.isArray(f) ? f[0] : f;
      const failed = row?.o_failed ?? rec.failed_attempts + 1;
      const lockedUntil = row?.o_locked_until ? Date.parse(row.o_locked_until) : 0;
      if (lockedUntil > Date.now()) {
        const mins = Math.ceil((lockedUntil - Date.now()) / 60000);
        return reply({ error: `Too many wrong answers. Try again in ${mins >= 60 ? Math.ceil(mins / 60) + " hour(s)" : mins + " minutes"}.` }, 429);
      }
      return reply({ error: `That answer is not right. ${5 - (failed % 5)} tries left.` }, 403);
    }
    const { error } = await admin.auth.admin.updateUserById(userId, { password });
    if (error) return reply({ error: "Couldn't change the password. Try again." }, 500);
    await admin.from("account_recovery").update({ failed_attempts: 0, locked_until: null }).eq("user_id", userId);
    return reply({ ok: true });
  }
  return reply({ error: "Unknown action" }, 400);
});
