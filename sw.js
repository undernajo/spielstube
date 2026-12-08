// Service Worker nur für Einladungs-Benachrichtigungen (js/einladen.js).
// Er speichert nichts zwischen – die Seite lädt also immer frisch wie bisher.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch {}
  e.waitUntil(self.registration.showNotification(d.title || "Spielstube", {
    body: d.body || "Du bist eingeladen – komm mitspielen!",
    icon: "img/icon-192.png?v=3",
    // kein tag: jede Einladung ist eine eigene Benachrichtigung. Mit gleichem tag ersetzt Chrome am Mac
    // die alte teils still, ohne Banner.
    data: { url: d.url || "./" },
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope).href;
  e.waitUntil((async () => {
    // Ist die Stube schon in einem Fenster offen, dorthin wechseln – sonst neu öffnen
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const same = wins.find((w) => w.url === url);
    if (same) return same.focus();
    return self.clients.openWindow(url);
  })());
});
