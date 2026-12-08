// Web push notifications for new messages and new listings.
// The service worker (public/sw.js) shows them; the "push" Edge Function sends them.
import { sb } from "./cloud";
import { toast } from "./notify";

const FN = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/push`;
export const pushSupported = () =>
  typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
export const permission = () => (pushSupported() ? Notification.permission : "denied");
/** iPhone/iPad Safari only allows web push for sites added to the Home Screen. */
export const needsHomeScreen = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) && !(window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone);

let reg: ServiceWorkerRegistration | null = null;
async function registration() {
  if (reg) return reg;
  reg = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  return reg;
}

const toBytes = (b64: string) => {
  const s = atob(b64.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((b64.length + 3) % 4));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
};

async function save(sub: PushSubscription) {
  const j = sub.toJSON() as { endpoint: string; keys?: { p256dh?: string; auth?: string } };
  const { error } = await sb!.rpc("claim_push_token", {
    p_kind: "web", p_token: j.endpoint, p_p256dh: j.keys?.p256dh ?? null, p_auth: j.keys?.auth ?? null, p_platform: navigator.userAgent.slice(0, 120),
  });
  if (error) console.error("push save", error);
  return !error;
}

/** Asks for permission (call from a tap) and subscribes this browser. */
export async function enablePush(): Promise<string | null> {
  if (!pushSupported()) return "This browser doesn't support notifications.";
  if (needsHomeScreen()) return "On iPhone, first add RackIt to your Home Screen (Share → Add to Home Screen), then open it from there.";
  const p = await Notification.requestPermission();
  if (p !== "granted") return "Notifications are blocked. Allow them for this site in your browser settings.";
  try {
    const r = await registration();
    let sub = await r.pushManager.getSubscription();
    if (!sub) {
      const { publicKey } = await (await fetch(FN)).json();
      sub = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(publicKey) });
    }
    return (await save(sub)) ? null : "Couldn't turn on notifications. Try again.";
  } catch (e) {
    console.error(e);
    return "Couldn't turn on notifications. Try again.";
  }
}

/** After login: if this browser already allowed notifications, make sure it is linked to this account. */
export async function syncPush() {
  if (!pushSupported() || Notification.permission !== "granted") return;
  try {
    const r = await registration();
    const sub = await r.pushManager.getSubscription();
    if (sub) await save(sub);
    else await enablePush();
  } catch { /* ignore */ }
}

/** Before logout: stop sending this account's notifications to this browser. */
export async function unlinkPush() {
  if (!pushSupported()) return;
  try {
    const sub = await (await registration()).pushManager.getSubscription();
    if (sub) await sb!.from("push_subscriptions").delete().eq("token", sub.endpoint);
  } catch { /* ignore */ }
}

export interface PushPrefs { messages: boolean; listings: boolean; on: boolean }
export async function getPrefs(): Promise<PushPrefs> {
  if (!pushSupported() || Notification.permission !== "granted") return { on: false, messages: true, listings: true };
  const sub = await (await registration()).pushManager.getSubscription();
  if (!sub) return { on: false, messages: true, listings: true };
  const { data } = await sb!.from("push_subscriptions").select("notify_messages,notify_listings").eq("token", sub.endpoint).maybeSingle();
  return { on: !!data, messages: data?.notify_messages ?? true, listings: data?.notify_listings ?? true };
}
export async function setPrefs(p: { messages?: boolean; listings?: boolean }) {
  const sub = await (await registration()).pushManager.getSubscription();
  if (!sub) return;
  const patch: Record<string, boolean> = {};
  if (p.messages !== undefined) patch.notify_messages = p.messages;
  if (p.listings !== undefined) patch.notify_listings = p.listings;
  await sb!.from("push_subscriptions").update(patch).eq("token", sub.endpoint);
}

/** The chat currently on screen (set by ChatScreen). */
export const openChat: { id: string | null } = { id: null };

/** Messages from the service worker: in-app banners and taps on notifications. */
export function listenPush(open: (url: string) => void) {
  if (!pushSupported()) return () => {};
  registration().catch(() => {});
  const onMsg = (e: MessageEvent) => {
    const d = e.data || {};
    if (d.type === "rackit-open" && d.url) open(d.url);
    if (d.type === "rackit-push" && d.title) {
      // don't announce a chat message if that chat is already on screen
      if (d.url && openChat.id && d.url === `/chat/${openChat.id}`) return;
      toast(`🔔 ${d.title}: ${d.body ?? ""}`.slice(0, 120));
    }
  };
  navigator.serviceWorker.addEventListener("message", onMsg);
  return () => navigator.serviceWorker.removeEventListener("message", onMsg);
}
