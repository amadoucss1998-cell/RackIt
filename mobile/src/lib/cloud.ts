// Supabase backend for RackIt (React Native). Ported from web/src/cloud.ts — same database, same rules.
//
// The store keeps one in-memory copy of the data (state `s`). This file fills that copy from Supabase,
// keeps it live with Realtime, and sends every change to the database. Changes show on screen straight
// away and are sent in the background; if the database refuses one, the user sees a message.
import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import { AppState } from "react-native";
import { randomUUID } from "expo-crypto";
import type { Conversation, Listing, Message, SellerReview, User } from "./seed";
import { toast } from "./notify";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export const sb: SupabaseClient | null = url && key
  ? createClient(url, key, { auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } })
  : null;
export const CLOUD = !!sb;

// Supabase refreshes sign-in tokens only while the app is in the foreground.
AppState.addEventListener("change", (st) => {
  if (!sb) return;
  if (st === "active") sb.auth.startAutoRefresh(); else sb.auth.stopAutoRefresh();
});

// ---------- link to the store ----------
export interface CloudState {
  users: User[]; listings: Listing[]; reviews: SellerReview[]; favorites: string[];
  conversations: Conversation[]; messages: Message[]; lastRead: Record<string, number>;
  currentUserId: string | null;
}
let ctx: { s: () => CloudState; emit: () => void } | null = null;
export const ready = { value: !CLOUD };
const S = () => ctx!.s();
const emit = () => ctx!.emit();

// RackIt signs in with phone + password; the phone number becomes a private login address.
const digits = (p: string) => p.replace(/\D/g, "");
const loginEmail = (phone: string) => `${digits(phone)}@phone.rackit.app`;
// Phone numbers are private: other people's profiles are read without them. Your own number comes from your login address.
const PROFILE_COLS = "id,name,county,area,photo_url,created_at";
const phoneFromEmail = (email?: string | null) => (email ?? "").split("@")[0].replace(/\D/g, "");
function setOwnPhone(email?: string | null) {
  const me = S().users.find((u) => u.id === S().currentUserId);
  if (me) me.phone = phoneFromEmail(email);
}

// ---------- row mapping ----------
const ts = (v: string | null | undefined) => (v ? Date.parse(v) : 0);
type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

function toUser(p: Row): User {
  return { id: p.id, name: p.name ?? "", phone: p.phone ?? "", pinHash: "", county: p.county ?? "Montserrado", area: p.area ?? "", photo: p.photo_url ?? null, createdAt: ts(p.created_at) };
}
function toListing(r: Row): Listing {
  const prof = S().users.find((u) => u.id === r.seller_id);
  return {
    id: r.id, sellerId: r.seller_id, sellerName: prof?.name ?? "", sellerPhone: prof?.phone ?? "", title: r.title,
    categoryId: r.category_id, price: r.price, negotiable: r.negotiable, condition: r.condition, description: r.description,
    county: r.county, area: r.area, photos: r.photos ?? [], emoji: null, status: r.status, views: r.views, delivery: r.delivery,
    createdAt: ts(r.created_at), boostedAt: ts(r.boosted_at), favCount: r.favorites_count ?? 0,
  };
}
function toReview(r: Row): SellerReview {
  return { id: r.id, sellerId: r.seller_id, author: r.author_name, rating: r.rating, text: r.text, at: ts(r.created_at) };
}
function toConversation(r: Row): Conversation {
  const b = S().users.find((u) => u.id === r.buyer_id);
  const se = S().users.find((u) => u.id === r.seller_id);
  const lr = S().lastRead;
  lr[`${r.id}|${r.buyer_id}`] = Math.max(lr[`${r.id}|${r.buyer_id}`] ?? 0, ts(r.buyer_read_at));
  lr[`${r.id}|${r.seller_id}`] = Math.max(lr[`${r.id}|${r.seller_id}`] ?? 0, ts(r.seller_read_at));
  return {
    id: r.id, listingId: r.listing_id, title: r.title, userA: r.buyer_id, nameA: b?.name ?? "", phoneA: b?.phone ?? "",
    userB: r.seller_id, nameB: se?.name ?? "", phoneB: se?.phone ?? "", updatedAt: ts(r.updated_at),
  };
}
function toMessage(r: Row): Message {
  return { id: r.id, convId: r.conversation_id, fromId: r.sender_id, text: r.text ?? "", photo: r.photo_url ?? null, offer: r.offer ?? null, at: ts(r.created_at) };
}

function upsert<T extends { id: string }>(list: T[], item: T) {
  const i = list.findIndex((x) => x.id === item.id);
  if (i >= 0) list[i] = item; else list.unshift(item);
}

async function ensureProfiles(ids: string[]) {
  const s = S();
  const missing = [...new Set(ids)].filter((id) => id && !s.users.some((u) => u.id === id));
  if (!missing.length) return;
  const { data } = await sb!.from("profiles").select(PROFILE_COLS).in("id", missing);
  (data ?? []).forEach((p) => upsert(s.users, toUser(p)));
}

function fail(what: string, error: unknown) {
  console.warn(what, error);
  toast(`Couldn't ${what}. Check your internet and try again.`);
}

// ---------- loading ----------
/** Loads what a visitor who isn't logged in may see: active listings, their sellers and reviews. */
async function loadGuest() {
  const s = S();
  const [listingsRes, reviewsRes] = await Promise.all([
    sb!.from("listings").select("*").eq("status", "Active").order("created_at", { ascending: false }).limit(1000),
    sb!.from("reviews").select("*").order("created_at", { ascending: false }).limit(2000),
  ]);
  if (listingsRes.error) throw listingsRes.error;
  const rows = listingsRes.data ?? [];
  await ensureProfiles(rows.map((r) => r.seller_id));
  if (s.currentUserId) return; // logged in while this was loading: keep the account's data
  s.listings = rows.map(toListing);
  s.reviews = (reviewsRes.data ?? []).map(toReview);
  s.favorites = []; s.conversations = []; s.messages = [];
  ready.value = true;
  emit();
}

export async function loadAll() {
  const s = S();
  const uid = s.currentUserId;
  if (!uid) return loadGuest();
  const [listingsRes, reviewsRes, favsRes, convRes] = await Promise.all([
    sb!.from("listings").select("*").or(`status.eq.Active,seller_id.eq.${uid}`).order("created_at", { ascending: false }).limit(1000),
    sb!.from("reviews").select("*").order("created_at", { ascending: false }).limit(2000),
    sb!.from("favorites").select("listing_id").eq("user_id", uid),
    sb!.from("conversations").select("*").or(`buyer_id.eq.${uid},seller_id.eq.${uid}`).order("updated_at", { ascending: false }),
  ]);
  if (listingsRes.error) throw listingsRes.error;
  const listingRows = listingsRes.data ?? [];
  const convRows = convRes.data ?? [];
  await ensureProfiles([uid, ...listingRows.map((r) => r.seller_id), ...convRows.flatMap((c) => [c.buyer_id, c.seller_id])]);
  s.listings = listingRows.map(toListing);
  s.reviews = (reviewsRes.data ?? []).map(toReview);
  s.favorites = (favsRes.data ?? []).map((f) => `${uid}|${f.listing_id}`);
  s.conversations = convRows.map(toConversation);
  if (convRows.length) {
    const { data } = await sb!.from("messages").select("*").in("conversation_id", convRows.map((c) => c.id)).order("created_at").limit(5000);
    s.messages = (data ?? []).map(toMessage);
  } else s.messages = [];
  ready.value = true;
  emit();
}

let channel: RealtimeChannel | null = null;
let wasDisconnected = false;
let typingChannel: RealtimeChannel | null = null;
const typingUntil: Record<string, number> = {};
const lastTypingSent: Record<string, number> = {};
const outChannels = new Map<string, RealtimeChannel>();

function subscribe() {
  channel?.unsubscribe();
  channel = sb!.channel("rackit-live")
    .on("postgres_changes", { event: "*", schema: "public", table: "listings" }, async (p) => {
      const s = S();
      if (p.eventType === "DELETE") { s.listings = s.listings.filter((l) => l.id !== (p.old as Row).id); emit(); return; }
      const r = p.new as Row;
      await ensureProfiles([r.seller_id]);
      if (r.status !== "Active" && r.seller_id !== s.currentUserId && !s.listings.some((l) => l.id === r.id)) return;
      upsert(s.listings, toListing(r));
      emit();
    })
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, async (p) => {
      const s = S();
      const m = toMessage(p.new as Row);
      if (!s.conversations.some((c) => c.id === m.convId)) {
        const { data } = await sb!.from("conversations").select("*").eq("id", m.convId).maybeSingle();
        if (!data) return;
        await ensureProfiles([data.buyer_id, data.seller_id]);
        upsert(s.conversations, toConversation(data));
      }
      delete typingUntil[m.convId];
      if (!s.messages.some((x) => x.id === m.id)) s.messages.push(m);
      const c = s.conversations.find((x) => x.id === m.convId);
      if (c) c.updatedAt = Math.max(c.updatedAt, m.at);
      emit();
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "conversations" }, async (p) => {
      if (p.eventType === "DELETE") return;
      const r = p.new as Row;
      const s = S();
      if (r.buyer_id !== s.currentUserId && r.seller_id !== s.currentUserId) return;
      await ensureProfiles([r.buyer_id, r.seller_id]);
      upsert(s.conversations, toConversation(r));
      emit();
    })
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "reviews" }, (p) => {
      const s = S();
      const r = toReview(p.new as Row);
      if (!s.reviews.some((x) => x.id === r.id)) { s.reviews.unshift(r); emit(); }
    })
    .subscribe((status) => {
      if (status === "SUBSCRIBED" && wasDisconnected) { wasDisconnected = false; loadAll().catch(() => {}); }
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") wasDisconnected = true;
    });

  typingChannel?.unsubscribe();
  typingChannel = sb!.channel(`typing:${S().currentUserId}`)
    .on("broadcast", { event: "typing" }, ({ payload }) => {
      const convId = payload?.convId as string;
      if (!convId || !S().conversations.some((c) => c.id === convId)) return;
      typingUntil[convId] = Date.now() + 4000;
      emit();
      setTimeout(emit, 4100);
    })
    .subscribe();
}

export function isTyping(convId: string) { return (typingUntil[convId] ?? 0) > Date.now(); }

export function sendTyping(convId: string, otherId: string) {
  const now = Date.now();
  if (!otherId || now - (lastTypingSent[convId] ?? 0) < 2500) return;
  lastTypingSent[convId] = now;
  let ch = outChannels.get(otherId);
  if (!ch) { ch = sb!.channel(`typing:${otherId}`); ch.subscribe(); outChannels.set(otherId, ch); }
  ch.send({ type: "broadcast", event: "typing", payload: { convId } });
}

// coming back to the app (phone was locked): refresh
let wasBackground = false;
AppState.addEventListener("change", (st) => {
  if (st === "active" && sb && ctx && wasBackground) { wasBackground = false; loadAll().catch(() => {}); }
  if (st === "background") wasBackground = true;
});

/** Called once by the store. Restores a saved sign-in and loads data. */
export async function attach(c: { s: () => CloudState; emit: () => void }) {
  ctx = c;
  if (!sb) return;
  const { data } = await sb.auth.getSession();
  const uid = data.session?.user.id ?? null;
  S().currentUserId = uid;
  if (uid) {
    try { await loadAll(); setOwnPhone(data.session?.user.email); subscribe(); } catch (e) { fail("load RackIt", e); ready.value = true; emit(); }
  } else {
    try { await loadAll(); } catch (e) { fail("load RackIt", e); ready.value = true; emit(); }
  }
  sb.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT") { S().currentUserId = null; channel?.unsubscribe(); emit(); }
  });
}

// ---------- auth ----------
export const SECURITY_QUESTIONS = [
  "What is your mother's first name?",
  "What town or village were you born in?",
  "What was the name of your first school?",
  "What is your best friend's name?",
  "What is your favourite food?",
];

async function callFn<T = Record<string, unknown>>(name: string, body: Record<string, unknown>): Promise<[T | null, string | null]> {
  const { data, error } = await sb!.functions.invoke(name, { body });
  if (error) {
    let msg = "Something went wrong. Check your internet and try again.";
    try { const j = await (error as { context?: Response }).context?.json(); if (j?.error) msg = j.error; } catch { /* keep default */ }
    return [null, msg];
  }
  if (data?.error) return [null, data.error];
  return [data as T, null];
}

export async function recoveryQuestion(phone: string): Promise<[string | null, string | null]> {
  const [d, err] = await callFn<{ question: string }>("recover", { action: "question", phone: digits(phone) });
  return [d?.question ?? null, err];
}
export async function resetPassword(phone: string, answer: string, password: string): Promise<string | null> {
  const [, err] = await callFn("recover", { action: "reset", phone: digits(phone), answer, password });
  return err ?? login(phone, password);
}
export async function setRecovery(question: string, answer: string): Promise<string | null> {
  const [, err] = await callFn("recover", { action: "set", question, answer });
  return err;
}

export async function signUp(name: string, phone: string, pin: string, county: string, area: string, question = "", answer = ""): Promise<string | null> {
  const [, fnErr] = await callFn("signup", { name: name.trim(), phone: digits(phone), password: pin, county, area: area.trim() || county, question, answer });
  if (fnErr) return fnErr;
  return login(phone, pin);
}

export async function login(phone: string, pin: string): Promise<string | null> {
  const { data, error } = await sb!.auth.signInWithPassword({ email: loginEmail(phone), password: pin });
  if (error) return /invalid/i.test(error.message) ? "Wrong phone number or password." : error.message;
  S().currentUserId = data.user.id;
  try { await loadAll(); setOwnPhone(data.user.email); subscribe(); } catch (e) { fail("load RackIt", e); }
  return null;
}

function closeChannels() {
  channel?.unsubscribe();
  typingChannel?.unsubscribe();
  outChannels.forEach((c) => c.unsubscribe());
  outChannels.clear();
}

export async function logout() {
  closeChannels();
  await sb!.auth.signOut();
}

/** Permanently deletes the signed-in account and everything it owns (App Store requirement). */
export async function deleteAccount(): Promise<string | null> {
  const [, err] = await callFn("delete-account", {});
  if (err) return err;
  closeChannels();
  await sb!.auth.signOut();
  return null;
}

// ---------- profile ----------
export function updateProfile(u: User) {
  sb!.from("profiles").update({ name: u.name, county: u.county, area: u.area }).eq("id", u.id).then(({ error }) => error && fail("save your profile", error));
}
export function setProfilePhoto(uid: string, ref: string | null) {
  sb!.from("profiles").update({ photo_url: ref }).eq("id", uid).then(({ error }) => error && fail("save your photo", error));
}

// ---------- listings ----------
const listingRow = (l: Listing) => ({
  id: l.id, seller_id: l.sellerId, title: l.title, category_id: l.categoryId, price: l.price, negotiable: l.negotiable,
  condition: l.condition, description: l.description, county: l.county, area: l.area, photos: l.photos, status: l.status,
  delivery: l.delivery, boosted_at: l.boostedAt ? new Date(l.boostedAt).toISOString() : null,
});
export function insertListing(l: Listing) {
  sb!.from("listings").insert(listingRow(l)).then(({ error }) => {
    if (error) { fail("post your item", error); S().listings = S().listings.filter((x) => x.id !== l.id); emit(); }
  });
}
export function saveListing(l: Listing) {
  const { id, seller_id: _s, ...rest } = listingRow(l);
  sb!.from("listings").update(rest).eq("id", id).then(({ error }) => error && fail("save the listing", error));
}
export function deleteListing(id: string) {
  sb!.from("listings").delete().eq("id", id).then(({ error }) => error && fail("delete the listing", error));
}
export function addView(id: string) {
  sb!.rpc("increment_listing_views", { listing: id }).then(() => {});
}

// ---------- favorites, reviews, reports ----------
export function setFavorite(uid: string, listingId: string, on: boolean) {
  const q = on
    ? sb!.from("favorites").insert({ user_id: uid, listing_id: listingId })
    : sb!.from("favorites").delete().eq("user_id", uid).eq("listing_id", listingId);
  q.then(({ error }) => error && fail("update your saved items", error));
}
export function addReview(r: SellerReview, authorId: string) {
  sb!.from("reviews").insert({ id: r.id, seller_id: r.sellerId, author_id: authorId, author_name: r.author, rating: r.rating, text: r.text })
    .then(({ error }) => error && fail("post your review", error));
}
/** Sends a report to the RackIt team (listing or user). */
export async function report(reporterId: string, target: { listingId?: string; userId?: string }, reason: string): Promise<boolean> {
  const { error } = await sb!.from("reports").insert({
    reporter_id: reporterId, listing_id: target.listingId ?? null, reported_user_id: target.userId ?? null, reason,
  });
  if (error) { fail("send your report", error); return false; }
  return true;
}

// ---------- chat ----------
const pendingConv = new Map<string, PromiseLike<unknown>>();
export function insertConversation(c: Conversation) {
  const p = sb!.from("conversations").insert({ id: c.id, listing_id: c.listingId, buyer_id: c.userA, seller_id: c.userB, title: c.title })
    .then(({ error }) => { if (error && !/duplicate/i.test(error.message)) fail("start the chat", error); });
  pendingConv.set(c.id, p);
}
export async function insertMessage(m: Message) {
  await pendingConv.get(m.convId);
  const { error } = await sb!.from("messages").insert({ id: m.id, conversation_id: m.convId, sender_id: m.fromId, text: m.text, photo_url: m.photo, offer: m.offer });
  if (error) { fail("send your message", error); S().messages = S().messages.filter((x) => x.id !== m.id); emit(); }
}
export function markRead(c: Conversation, uid: string) {
  const col = c.userA === uid ? "buyer_read_at" : "seller_read_at";
  sb!.from("conversations").update({ [col]: new Date().toISOString() }).eq("id", c.id).then(() => {});
}

// ---------- photos ----------
/** Uploads JPEG bytes to the public "photos" bucket and returns its URL. */
export async function uploadPhoto(bytes: ArrayBuffer): Promise<string | null> {
  const uid = S().currentUserId;
  if (!uid) return null;
  const path = `${uid}/${randomUUID()}.jpg`;
  const { error } = await sb!.storage.from("photos").upload(path, bytes, { contentType: "image/jpeg", cacheControl: "31536000" });
  if (error) { fail("upload the photo", error); return null; }
  return sb!.storage.from("photos").getPublicUrl(path).data.publicUrl;
}
export function removePhoto(publicUrl: string) {
  const marker = "/object/public/photos/";
  const i = publicUrl.indexOf(marker);
  if (i < 0) return;
  sb!.storage.from("photos").remove([publicUrl.slice(i + marker.length)]).then(() => {});
}
