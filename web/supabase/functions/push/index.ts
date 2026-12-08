// RackIt push notifications: new chat messages and new listings.
// Called by database triggers (see "Push notifications" in schema.sql) with { type, id }.
// Sends to the iPhone/Android app through Expo, and to browsers with standard Web Push (VAPID).
// The VAPID key pair is created on first use and kept in public.push_config (no one can read it over the API).
// GET ?vapid=1 returns the public key the website needs to subscribe.
// Deploy: supabase functions deploy push --no-verify-jwt
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.48.1";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// ---------- base64url ----------
const b64u = (buf: ArrayBuffer | Uint8Array) => {
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = ""; for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const unb64u = (s: string) => {
  const t = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  return Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
};
const concat = (...parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
};
const enc = new TextEncoder();

// ---------- VAPID keys ----------
let vapid: { pub: string; priv: CryptoKey } | null = null;
async function getVapid() {
  if (vapid) return vapid;
  const { data } = await db.from("push_config").select("*").eq("id", 1).maybeSingle();
  let pubB64 = data?.vapid_public as string | undefined;
  let jwk = data?.vapid_private_jwk as JsonWebKey | undefined;
  if (!pubB64 || !jwk) {
    const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    pubB64 = b64u(await crypto.subtle.exportKey("raw", kp.publicKey));
    jwk = await crypto.subtle.exportKey("jwk", kp.privateKey);
    const { error } = await db.from("push_config").insert({ id: 1, vapid_public: pubB64, vapid_private_jwk: jwk });
    if (error) { // another call created it first
      const { data: again } = await db.from("push_config").select("*").eq("id", 1).single();
      pubB64 = again.vapid_public; jwk = again.vapid_private_jwk;
    }
  }
  const priv = await crypto.subtle.importKey("jwk", jwk!, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  vapid = { pub: pubB64!, priv };
  return vapid;
}

async function vapidHeader(endpoint: string) {
  const v = await getVapid();
  const aud = new URL(endpoint).origin;
  const head = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const body = b64u(enc.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: "mailto:amadoucss1998@gmail.com" })));
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, v.priv, enc.encode(`${head}.${body}`));
  return `vapid t=${head}.${body}.${b64u(sig)}, k=${v.pub}`;
}

// ---------- Web Push encryption (RFC 8291, aes128gcm) ----------
async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, bytes: number) {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, bytes * 8));
}
async function encryptPayload(p256dh: string, auth: string, payload: string) {
  const uaPub = unb64u(p256dh);
  const authSecret = unb64u(auth);
  const as = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", as.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, as.privateKey, 256));
  const ikm = await hkdf(authSecret, shared, concat(enc.encode("WebPush: info\0"), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const plain = concat(enc.encode(payload), new Uint8Array([2]));
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, plain));
  const rs = new Uint8Array([0, 0, 16, 0]); // 4096
  return concat(salt, rs, new Uint8Array([asPub.length]), asPub, cipher);
}

interface Note { title: string; body: string; url: string; image?: string | null; tag?: string; data: Record<string, string> }
interface Sub { id: string; kind: string; token: string; p256dh: string | null; auth: string | null }

async function sendWeb(s: Sub, n: Note): Promise<boolean> {
  try {
    const body = await encryptPayload(s.p256dh!, s.auth!, JSON.stringify({ title: n.title, body: n.body, url: n.url, image: n.image, tag: n.tag }));
    const res = await fetch(s.token, {
      method: "POST",
      headers: { Authorization: await vapidHeader(s.token), "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "86400", Urgency: "high" },
      body,
    });
    return !(res.status === 404 || res.status === 410); // false = subscription is gone
  } catch (e) { console.error("web push", e); return true; }
}

async function sendExpo(subs: Sub[], n: Note): Promise<string[]> {
  const dead: string[] = [];
  for (let i = 0; i < subs.length; i += 100) {
    const chunk = subs.slice(i, i + 100);
    try {
      const res = await fetch("https://exp.host/--/api/v2/push/send", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(chunk.map((s) => ({
          to: s.token, title: n.title, body: n.body, sound: "default", priority: "high",
          channelId: n.data.type === "message" ? "messages" : "listings", data: { ...n.data, url: n.url },
          ...(n.image ? { richContent: { image: n.image } } : {}),
        }))),
      });
      const out = await res.json();
      (out?.data ?? []).forEach((r: { status: string; details?: { error?: string } }, k: number) => {
        if (r.status === "error" && r.details?.error === "DeviceNotRegistered") dead.push(chunk[k].id);
      });
    } catch (e) { console.error("expo push", e); }
  }
  return dead;
}

async function deliver(subs: Sub[], n: Note) {
  if (!subs.length) return 0;
  const dead = await sendExpo(subs.filter((s) => s.kind === "expo"), n);
  for (const s of subs.filter((s) => s.kind === "web" && s.p256dh && s.auth)) if (!(await sendWeb(s, n))) dead.push(s.id);
  if (dead.length) await db.from("push_subscriptions").delete().in("id", dead);
  return subs.length;
}

const fresh = (createdAt: string) => Date.now() - Date.parse(createdAt) < 5 * 60 * 1000;
/** true the first time a row is announced; false if it was already sent (stops replays). */
async function firstTime(kind: string, id: string) {
  const { error } = await db.from("push_log").insert({ kind, row_id: id });
  return !error;
}
const money = (usd: number) => "$" + Math.round(usd).toLocaleString("en-US");

async function onMessage(id: string) {
  const { data: m } = await db.from("messages").select("*").eq("id", id).maybeSingle();
  if (!m || !fresh(m.created_at) || !(await firstTime("message", id))) return 0;
  const { data: c } = await db.from("conversations").select("*").eq("id", m.conversation_id).maybeSingle();
  if (!c) return 0;
  const to = m.sender_id === c.buyer_id ? c.seller_id : c.buyer_id;
  const { data: sender } = await db.from("profiles").select("name").eq("id", m.sender_id).maybeSingle();
  const body = m.offer != null ? `💰 Offered ${money(m.offer)} for ${c.title}` : m.photo_url && !m.text ? "📷 Sent a photo" : m.text;
  const { data: subs } = await db.from("push_subscriptions").select("id,kind,token,p256dh,auth").eq("user_id", to).eq("notify_messages", true);
  return deliver(subs ?? [], {
    title: sender?.name || "New message", body: String(body).slice(0, 180), url: `/chat/${c.id}`, tag: `chat-${c.id}`,
    data: { type: "message", convId: c.id },
  });
}

async function onListing(id: string) {
  const { data: l } = await db.from("listings").select("*").eq("id", id).maybeSingle();
  if (!l || !fresh(l.created_at) || l.status !== "Active" || !(await firstTime("listing", id))) return 0;
  const { data: subs } = await db.from("push_subscriptions").select("id,kind,token,p256dh,auth").neq("user_id", l.seller_id).eq("notify_listings", true);
  return deliver(subs ?? [], {
    title: `🆕 ${l.title}`, body: `${money(l.price)} · ${l.area}, ${l.county}`, url: `/listing/${l.id}`, image: l.photos?.[0] ?? null, tag: `listing-${l.id}`,
    data: { type: "listing", listingId: l.id },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method === "GET") return reply({ publicKey: (await getVapid()).pub });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  let body: { type?: string; id?: string } = {};
  try { body = await req.json(); } catch { return reply({ error: "Bad request" }, 400); }
  if (!body.id || !/^[0-9a-f-]{36}$/i.test(body.id)) return reply({ error: "Bad request" }, 400);
  // The row is re-read here with the service role, and each row is announced only once (push_log).
  const sent = body.type === "messages" ? await onMessage(body.id) : body.type === "listings" ? await onListing(body.id) : 0;
  return reply({ ok: true, sent });
});
