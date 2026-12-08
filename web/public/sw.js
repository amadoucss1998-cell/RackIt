// RackIt service worker: shows push notifications for new messages and new listings.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch { d = { title: "RackIt", body: event.data && event.data.text() }; }
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const visible = wins.find((w) => w.visibilityState === "visible");
    // The app is open on screen: let it show its own in-app banner instead of a system notification.
    if (visible) { visible.postMessage({ type: "rackit-push", ...d }); return; }
    await self.registration.showNotification(d.title || "RackIt", {
      body: d.body || "",
      icon: "/icon-192.png",
      badge: "/badge-96.png",
      image: d.image || undefined,
      tag: d.tag || undefined,
      renotify: !!d.tag,
      data: { url: d.url || "/" },
    });
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const w of wins) {
      if (new URL(w.url).origin === self.location.origin) {
        await w.focus();
        w.postMessage({ type: "rackit-open", url });
        return;
      }
    }
    await self.clients.openWindow(url);
  })());
});
