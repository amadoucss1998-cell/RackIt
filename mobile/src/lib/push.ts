// Push notifications on iPhone and Android (Expo): new messages and new listings.
// The "push" Edge Function sends them; this file registers the phone and handles taps.
import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { sb } from "./cloud";

/** The chat currently on screen: don't pop a banner for messages in it. */
export const openChat: { id: string | null } = { id: null };

Notifications.setNotificationHandler({
  handleNotification: async (n) => {
    const d = (n.request.content.data ?? {}) as { type?: string; convId?: string };
    const hide = d.type === "message" && !!d.convId && d.convId === openChat.id;
    return { shouldShowBanner: !hide, shouldShowList: !hide, shouldPlaySound: !hide, shouldSetBadge: false };
  },
});

let token: string | null = null;
const projectId = () =>
  (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId ?? Constants.easConfig?.projectId;

async function channels() {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync("messages", { name: "Messages", importance: Notifications.AndroidImportance.HIGH, sound: "default", vibrationPattern: [0, 200, 120, 200], lightColor: "#E11D3C" });
  await Notifications.setNotificationChannelAsync("listings", { name: "New listings", importance: Notifications.AndroidImportance.DEFAULT, sound: "default" });
}

/** Asks for permission if needed (ask = true) and links this phone to the signed-in account. Returns an error message or null. */
export async function registerPush(ask: boolean): Promise<string | null> {
  if (!sb || !Device.isDevice) return "Notifications only work on a real phone.";
  try {
    await channels();
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted" && ask) status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== "granted") return "Notifications are off. Turn them on for RackIt in your phone's Settings.";
    const id = projectId();
    if (!id) return "Notifications aren't set up in this build yet.";
    token = (await Notifications.getExpoPushTokenAsync({ projectId: id })).data;
    const { error } = await sb.rpc("claim_push_token", { p_kind: "expo", p_token: token, p_p256dh: null, p_auth: null, p_platform: Platform.OS });
    return error ? "Couldn't turn on notifications. Try again." : null;
  } catch (e) {
    console.warn("push register", e);
    return "Couldn't turn on notifications. Try again.";
  }
}

/** Before logout: stop sending this account's notifications to this phone. */
export async function unlinkPush() {
  if (sb && token) await sb.from("push_subscriptions").delete().eq("token", token);
}

export interface PushPrefs { on: boolean; messages: boolean; listings: boolean }
export async function getPrefs(): Promise<PushPrefs> {
  const { status } = await Notifications.getPermissionsAsync();
  if (!sb || !token || status !== "granted") return { on: false, messages: true, listings: true };
  const { data } = await sb.from("push_subscriptions").select("notify_messages,notify_listings").eq("token", token).maybeSingle();
  return { on: !!data, messages: data?.notify_messages ?? true, listings: data?.notify_listings ?? true };
}
export async function setPrefs(p: { messages?: boolean; listings?: boolean }) {
  if (!sb || !token) return;
  const patch: Record<string, boolean> = {};
  if (p.messages !== undefined) patch.notify_messages = p.messages;
  if (p.listings !== undefined) patch.notify_listings = p.listings;
  await sb.from("push_subscriptions").update(patch).eq("token", token);
}

/** Calls `open(url)` when the person taps a notification (also the one that launched the app). */
export function listenTaps(open: (url: string) => void) {
  const handle = (r: Notifications.NotificationResponse | null) => {
    const url = (r?.notification.request.content.data as { url?: string } | undefined)?.url;
    if (url && /^\/(chat|listing)\/[0-9a-f-]{36}$/i.test(url)) open(url);
  };
  handle(Notifications.getLastNotificationResponse());
  const sub = Notifications.addNotificationResponseReceivedListener(handle);
  return () => sub.remove();
}
