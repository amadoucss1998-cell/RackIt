// RackIt: permanently deletes the signed-in user's account (App Store rule 5.1.1(v)).
// Removes their photos from storage, then the auth user; profiles, listings, chats, favorites and
// reviews are removed by "on delete cascade".
// Deploy: supabase functions deploy delete-account   (keeps JWT verification ON: only a signed-in user can call it)
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.48.1";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const url = Deno.env.get("SUPABASE_URL")!;
const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);

  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return reply({ error: "Please log in again." }, 401);
  const { data: who, error: authErr } = await admin.auth.getUser(token);
  if (authErr || !who.user) return reply({ error: "Please log in again." }, 401);
  const uid = who.user.id;

  // photos live in photos/<uid>/...
  for (let round = 0; round < 20; round++) {
    const { data: files } = await admin.storage.from("photos").list(uid, { limit: 1000 });
    if (!files?.length) break;
    await admin.storage.from("photos").remove(files.map((f) => `${uid}/${f.name}`));
    if (files.length < 1000) break;
  }

  const { error } = await admin.auth.admin.deleteUser(uid);
  if (error) return reply({ error: "Couldn't delete your account. Please try again." }, 500);
  return reply({ ok: true });
});
