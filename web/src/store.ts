// Data store and auth, ported from the Android app's Repo.kt. Saved in localStorage (photos in IndexedDB).
import { useSyncExternalStore } from "react";
import {
  Conversation, Listing, Message, SellerReview, User, categories, seedListings, seedReviews, sellers,
} from "./seed";
import { deletePhoto, getLocalBlob } from "./photos";
import * as C from "./cloud";

const CLOUD = C.CLOUD;
const newId = (prefix: string) => (CLOUD ? crypto.randomUUID() : prefix + Date.now());

const KEY = "rackit_web_v1";

interface State {
  users: User[];
  listings: Listing[];
  reviews: SellerReview[];
  favorites: string[]; // "userId|listingId"
  conversations: Conversation[];
  messages: Message[];
  lastRead: Record<string, number>;
  recentSearches: string[];
  currentUserId: string | null;
  currency: "LRD" | "USD";
  lrdRate: number;
  onboarded: boolean;
}

function fresh(): State {
  return {
    users: [], listings: CLOUD ? [] : seedListings(Date.now()), reviews: CLOUD ? [] : [...seedReviews], favorites: [], conversations: [],
    messages: [], lastRead: {}, recentSearches: [], currentUserId: null, currency: "LRD", lrdRate: 185, onboarded: false,
  };
}

const PREFS = ["currency", "lrdRate", "onboarded", "recentSearches"] as const;

function load(): State {
  try {
    if (CLOUD) {
      // Cloud mode: only this browser's preferences are kept locally; data comes from Supabase.
      const p = JSON.parse(localStorage.getItem(KEY + "_prefs") || "{}");
      return { ...fresh(), ...p };
    }
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    return { ...fresh(), ...JSON.parse(raw) };
  } catch {
    return fresh();
  }
}

let s: State = load();
if (!CLOUD && s.currentUserId && !s.users.some((u) => u.id === s.currentUserId)) s.currentUserId = null;
export const typing: Record<string, boolean> = {};

let version = 0;
const listeners = new Set<() => void>();
function emit() {
  version++;
  listeners.forEach((l) => l());
}
function save() {
  try {
    if (CLOUD) localStorage.setItem(KEY + "_prefs", JSON.stringify(Object.fromEntries(PREFS.map((k) => [k, s[k]]))));
    else localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage full or blocked: keep working in memory */
  }
  emit();
}

/** Re-renders the calling component whenever the store changes. */
export function useStore() {
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => version,
  );
  return R;
}

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
const digits = (p: string) => p.replace(/\D/g, "");

export interface SellerInfo {
  id: string; name: string; phone: string; area: string; county: string; photo: string | null;
  memberSince: string; replies: string; verified: boolean;
}

const demoReplies = [
  "Hello! Yes, it's still available 👍🏾",
  "The price is fair, but I can reduce small for you.",
  "We can meet at a busy place in daytime. Where are you?",
  "Okay, I'll keep it for you until evening.",
  "Thank you! I'll call you when I'm close.",
];

export const R = {
  get state() { return s; },
  /** true when connected to Supabase (shared data); false in offline demo mode */
  get cloud() { return CLOUD; },
  /** false while the first cloud load is running */
  get ready() { return C.ready.value; },
  get currentUser(): User | null { return s.users.find((u) => u.id === s.currentUserId) ?? null; },
  get myId() { return s.currentUserId ?? ""; },

  // ---------- settings & money ----------
  finishOnboarding() { s.onboarded = true; save(); },
  toggleCurrency() { s.currency = s.currency === "LRD" ? "USD" : "LRD"; save(); },
  updateRate(rate: number) { if (rate >= 50 && rate <= 1000) { s.lrdRate = rate; save(); } },
  money(usd: number) { return s.currency === "LRD" ? "L$" + fmt(usd * s.lrdRate) : "$" + fmt(usd); },
  moneySymbol() { return s.currency === "LRD" ? "L$" : "$"; },
  toUsd(amount: number) { return s.currency === "LRD" ? Math.max(1, Math.round(amount / s.lrdRate)) : amount; },
  fromUsd(usd: number) { return s.currency === "LRD" ? usd * s.lrdRate : usd; },
  timeAgo(at: number) {
    const mins = Math.floor((Date.now() - at) / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    if (mins < 1440) return `${Math.floor(mins / 60)}h ago`;
    if (mins < 10080) return `${Math.floor(mins / 1440)}d ago`;
    return `${Math.floor(mins / 10080)}w ago`;
  },

  // ---------- auth ----------
  phoneTaken(phone: string) { return s.users.some((u) => u.phone === digits(phone)); },
  async signUp(name: string, phone: string, pin: string, county: string, area: string, photo: string | null): Promise<string | null> {
    if (CLOUD) {
      const err = await C.signUp(name, phone, pin, county, area, null);
      if (err || !photo) return err;
      // the photo was picked before the account existed: upload it now
      const blob = await getLocalBlob(photo);
      const urlRef = blob ? await C.uploadPhoto(blob) : null;
      if (urlRef) R.setProfilePhoto(urlRef);
      return null;
    }
    const ph = digits(phone);
    if (!name.trim()) return "Please enter your name";
    if (ph.length < 7) return "Please enter a valid phone number";
    if (pin.length !== 4) return "PIN must be 4 digits";
    if (s.users.some((u) => u.phone === ph)) return "This number already has an account. Log in instead.";
    const u: User = {
      id: "u" + Date.now(), name: name.trim(), phone: ph, pinHash: await sha256(`${ph}:${pin}:rackit`),
      county, area: area.trim() || county, photo, createdAt: Date.now(),
    };
    s.users.push(u);
    s.currentUserId = u.id;
    save();
    return null;
  },
  async login(phone: string, pin: string): Promise<string | null> {
    if (CLOUD) return C.login(phone, pin);
    const ph = digits(phone);
    const u = s.users.find((x) => x.phone === ph);
    if (!u) return "No account found for this number. Sign up first.";
    if (u.pinHash !== (await sha256(`${ph}:${pin}:rackit`))) return "Wrong PIN. Try again.";
    s.currentUserId = u.id;
    save();
    return null;
  },
  logout() {
    if (CLOUD) {
      C.logout();
      Object.assign(s, { listings: [], reviews: [], favorites: [], conversations: [], messages: [], lastRead: {} });
    }
    s.currentUserId = null;
    save();
  },
  updateProfile(name: string, county: string, area: string) {
    const u = R.currentUser;
    if (!u || !name.trim()) return;
    u.name = name.trim(); u.county = county; u.area = area.trim() || county;
    s.listings.forEach((l) => { if (l.sellerId === u.id) l.sellerName = u.name; });
    save();
    if (CLOUD) C.updateProfile(u);
  },
  setProfilePhoto(ref: string | null) {
    const u = R.currentUser;
    if (!u) return;
    u.photo = ref;
    save();
    if (CLOUD) C.setProfilePhoto(u.id, ref);
  },

  // ---------- sellers ----------
  seller(id: string): SellerInfo | null {
    const sd = sellers.find((x) => x.id === id);
    if (sd) return { ...sd, photo: null };
    const u = s.users.find((x) => x.id === id);
    if (!u) return null;
    return {
      id: u.id, name: u.name, phone: u.phone, area: u.area, county: u.county, photo: u.photo,
      memberSince: String(new Date(u.createdAt || Date.now()).getFullYear()), replies: "within a few hours", verified: !CLOUD,
    };
  },
  sellerRating(id: string): [number, number] {
    const r = s.reviews.filter((x) => x.sellerId === id);
    return r.length ? [r.reduce((a, b) => a + b.rating, 0) / r.length, r.length] : [0, 0];
  },
  reviewsFor(id: string) { return s.reviews.filter((x) => x.sellerId === id).sort((a, b) => b.at - a.at); },
  addReview(sellerId: string, rating: number, text: string) {
    const me = R.currentUser;
    if (!me) return;
    const r = { id: newId("r"), sellerId, author: me.name, rating, text: text || "Good seller!", at: Date.now() };
    s.reviews.unshift(r);
    save();
    if (CLOUD) C.addReview(r, me.id);
  },
  hasReviewed(sellerId: string) { return s.reviews.some((r) => r.sellerId === sellerId && r.author === R.currentUser?.name); },

  // ---------- listings ----------
  listing(id: string) { return s.listings.find((l) => l.id === id) ?? null; },
  category(id: string) { return categories.find((c) => c.id === id) ?? categories[categories.length - 1]; },
  ranked(list: Listing[]) { return [...list].sort((a, b) => Math.max(b.createdAt, b.boostedAt) - Math.max(a.createdAt, a.boostedAt)); },
  activeListings() { return R.ranked(s.listings.filter((l) => l.status === "Active")); },
  freshToday() { return R.activeListings().filter((l) => l.sellerId !== R.myId).slice(0, 10); },
  nearMe() {
    const c = R.currentUser?.county ?? "Montserrado";
    return R.activeListings().filter((l) => l.county === c && l.sellerId !== R.myId);
  },
  deals() { return R.activeListings().filter((l) => l.sellerId !== R.myId && l.price <= 50); },
  bySeller(id: string) { return R.ranked(s.listings.filter((l) => l.sellerId === id)); },
  myListings() { return R.bySeller(R.myId); },
  similar(l: Listing) { return R.activeListings().filter((x) => x.categoryId === l.categoryId && x.id !== l.id).slice(0, 8); },
  search(query: string, categoryId: string | null, county: string | null, condition: string | null,
    minUsd: number | null, maxUsd: number | null, sort: string) {
    const q = query.trim().toLowerCase();
    const base = R.activeListings().filter((l) =>
      (!q || l.title.toLowerCase().includes(q) || l.description.toLowerCase().includes(q) ||
        R.category(l.categoryId).name.toLowerCase().includes(q) || l.area.toLowerCase().includes(q)) &&
      (!categoryId || l.categoryId === categoryId) && (!county || l.county === county) &&
      (!condition || l.condition === condition) && (minUsd == null || l.price >= minUsd) && (maxUsd == null || l.price <= maxUsd));
    if (sort === "Lowest price") return base.sort((a, b) => a.price - b.price);
    if (sort === "Highest price") return base.sort((a, b) => b.price - a.price);
    if (sort === "Most viewed") return base.sort((a, b) => b.views - a.views);
    return base;
  },
  rememberSearch(q: string) {
    const t = q.trim();
    if (t.length < 2) return;
    s.recentSearches = [t, ...s.recentSearches.filter((x) => x !== t)].slice(0, 8);
    save();
  },
  clearSearches() { s.recentSearches = []; save(); },
  addView(id: string) {
    const l = R.listing(id);
    if (l && l.sellerId !== R.myId) { l.views++; save(); if (CLOUD) C.addView(id); }
  },
  postListing(d: Omit<Listing, "id" | "sellerId" | "sellerName" | "sellerPhone" | "emoji" | "status" | "views" | "createdAt" | "boostedAt">): Listing {
    const u = R.currentUser!;
    const l: Listing = {
      ...d, id: newId("l"), sellerId: u.id, sellerName: u.name, sellerPhone: u.phone, emoji: null,
      status: "Active", views: 0, createdAt: Date.now(), boostedAt: 0,
    };
    s.listings.unshift(l);
    save();
    if (CLOUD) C.insertListing(l);
    return l;
  },
  updateListing(l: Listing) {
    const i = s.listings.findIndex((x) => x.id === l.id);
    if (i >= 0) { s.listings[i] = l; save(); if (CLOUD) C.saveListing(l); }
  },
  markSold(id: string, sold: boolean) { const l = R.listing(id); if (l) { l.status = sold ? "Sold" : "Active"; save(); if (CLOUD) C.saveListing(l); } },
  boost(id: string) { const l = R.listing(id); if (l) { l.boostedAt = Date.now(); save(); if (CLOUD) C.saveListing(l); } },
  deleteListing(id: string) {
    R.listing(id)?.photos.forEach((p) => deletePhoto(p));
    s.listings = s.listings.filter((l) => l.id !== id);
    s.favorites = s.favorites.filter((f) => !f.endsWith("|" + id));
    save();
    if (CLOUD) C.deleteListing(id);
  },

  // ---------- favorites ----------
  isFavorite(id: string) { return s.favorites.includes(`${R.myId}|${id}`); },
  toggleFavorite(id: string) {
    const k = `${R.myId}|${id}`;
    const on = !s.favorites.includes(k);
    s.favorites = on ? [k, ...s.favorites] : s.favorites.filter((f) => f !== k);
    const l = R.listing(id);
    if (l && CLOUD) l.favCount = Math.max(0, (l.favCount ?? 0) + (on ? 1 : -1));
    save();
    if (CLOUD) C.setFavorite(R.myId, id, on);
  },
  myFavorites() {
    return s.favorites.filter((f) => f.startsWith(R.myId + "|")).map((f) => R.listing(f.split("|")[1])).filter(Boolean) as Listing[];
  },
  favoriteCount(id: string) { return CLOUD ? R.listing(id)?.favCount ?? 0 : s.favorites.filter((f) => f.endsWith("|" + id)).length; },

  // ---------- chat ----------
  openChat(l: Listing): string {
    const me = R.currentUser;
    if (!me) return "";
    const ex = s.conversations.find((c) => c.listingId === l.id && (c.userA === me.id || c.userB === me.id) && (c.userA === l.sellerId || c.userB === l.sellerId));
    if (ex) return ex.id;
    const c: Conversation = {
      id: newId("c"), listingId: l.id, title: l.title, userA: me.id, nameA: me.name, phoneA: me.phone,
      userB: l.sellerId, nameB: l.sellerName, phoneB: l.sellerPhone, updatedAt: Date.now(),
    };
    s.conversations.unshift(c);
    save();
    if (CLOUD) C.insertConversation(c);
    return c.id;
  },
  conversation(id: string) { return s.conversations.find((c) => c.id === id) ?? null; },
  myConversations() { return s.conversations.filter((c) => c.userA === R.myId || c.userB === R.myId).sort((a, b) => b.updatedAt - a.updatedAt); },
  otherName(c: Conversation) { return c.userA === R.myId ? c.nameB : c.nameA; },
  otherPhone(c: Conversation) { return c.userA === R.myId ? c.phoneB : c.phoneA; },
  otherId(c: Conversation) { return c.userA === R.myId ? c.userB : c.userA; },
  otherPhoto(c: Conversation) { return R.seller(R.otherId(c))?.photo ?? null; },
  messagesFor(convId: string) { return s.messages.filter((m) => m.convId === convId).sort((a, b) => a.at - b.at); },
  lastMessage(convId: string) { const m = R.messagesFor(convId); return m.length ? m[m.length - 1] : null; },
  unread(convId: string) {
    const since = s.lastRead[`${convId}|${R.myId}`] ?? 0;
    return s.messages.filter((m) => m.convId === convId && m.fromId !== R.myId && m.at > since).length;
  },
  totalUnread() { return R.myConversations().reduce((a, c) => a + R.unread(c.id), 0); },
  markRead(convId: string) {
    if (!R.myId) return;
    const k = `${convId}|${R.myId}`;
    const latest = R.lastMessage(convId)?.at ?? 0;
    if ((s.lastRead[k] ?? 0) >= latest) return;
    s.lastRead[k] = Date.now();
    save();
    const c = R.conversation(convId);
    if (CLOUD && c) C.markRead(c, R.myId);
  },
  isTyping(convId: string) { return !!typing[convId]; },
  sendMessage(convId: string, text: string, photo: string | null = null, offerUsd: number | null = null) {
    const c = R.conversation(convId);
    if (!c || (!text.trim() && !photo && offerUsd == null)) return;
    const now = Date.now();
    const msg: Message = { id: CLOUD ? crypto.randomUUID() : `m${now}_${s.messages.length}`, convId, fromId: R.myId, text: text.trim(), photo, offer: offerUsd, at: now };
    s.messages.push(msg);
    c.updatedAt = now;
    s.lastRead[`${convId}|${R.myId}`] = now;
    save();
    if (CLOUD) { C.insertMessage(msg); return; }
    const other = R.otherId(c);
    if (!s.users.some((u) => u.id === other)) {
      // Demo: sample sellers answer automatically, like in the app.
      let reply: string;
      if (offerUsd != null) {
        const l = R.listing(c.listingId);
        reply = l && offerUsd >= Math.floor(l.price * 0.85)
          ? `Deal! ${R.money(offerUsd)} is okay. When can we meet? 🤝🏾`
          : `Hmm, that's too low. My last price is ${R.money(l ? Math.floor(l.price * 0.9) : offerUsd)}.`;
      } else {
        reply = demoReplies[s.messages.filter((m) => m.convId === convId && m.fromId === other).length % demoReplies.length];
      }
      setTimeout(() => { typing[convId] = true; emit(); }, 900);
      setTimeout(() => {
        typing[convId] = false;
        const t = Date.now();
        s.messages.push({ id: `m${t}_${s.messages.length}`, convId, fromId: other, text: reply, photo: null, offer: null, at: t });
        const cc = R.conversation(convId);
        if (cc) cc.updatedAt = t;
        save();
      }, 2600);
    }
  },

  resetDemo() {
    if (CLOUD) return;
    s.listings = [...s.listings.filter((l) => !l.sellerId.startsWith("seed_")), ...seedListings(Date.now())];
    s.reviews = [...seedReviews];
    s.conversations = [];
    s.messages = [];
    s.lastRead = {};
    save();
  },
};

// Connect to Supabase when it is configured (restores a saved sign-in and loads live data).
if (CLOUD) C.attach({ s: () => s as unknown as C.CloudState, emit });
