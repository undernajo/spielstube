// Einladen per Benachrichtigung (Web Push über den kleinen Push-Dienst in worker/)
// Gäste schalten in der Lobby „🔔 Bei Einladung benachrichtigen“ ein; der Gastgeber kann später alle
// so angemeldeten Geräte mit „🔔 Frühere Mitspieler benachrichtigen“ in die Stube rufen.
(function () {
  // Adresse des Push-Dienstes (Cloudflare Worker, siehe README). Leer = Funktion ist ausgeblendet.
  const PUSH_URL = "https://spielstube-push.halogen-during281.workers.dev";

  const enabled = () => !!PUSH_URL;
  const supported = () => enabled() && window.isSecureContext && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  // iPhone/iPad: Web Push gibt es nur für Seiten, die zum Home-Bildschirm hinzugefügt wurden (ab iOS 16.4)
  const needsHomescreen = () => enabled() && isIOS && !standalone() && !supported();

  const hex = (u8) => [...u8].map((b) => b.toString(16).padStart(2, "0")).join("");
  const roomKey = async (code) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("spielstube-push:" + code))));
  const fromB64u = (s) => { s = s.replace(/-/g, "+").replace(/_/g, "/"); return Uint8Array.from(atob(s + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0)); };

  async function call(path, body) {
    const r = await fetch(PUSH_URL.replace(/\/$/, "") + path, body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {});
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || "http " + r.status); e.info = j; throw e; }
    return j;
  }

  let regP = null;
  const reg = () => regP || (regP = navigator.serviceWorker.register("sw.js").then(() => navigator.serviceWorker.ready));
  const currentSub = async () => (supported() ? (await reg()).pushManager.getSubscription() : null);

  // Für welche Stuben dieses Gerät angemeldet ist (nur zur Anzeige)
  const KEY = "s10-push-rooms";
  const rooms = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  const setRooms = (l) => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch {} };
  const isOn = (code) => rooms().includes(code);

  async function subscribe(code, name) {
    if (!supported()) throw new Error("unsupported");
    if ((await Notification.requestPermission()) !== "granted") throw new Error("denied");
    const r = await reg();
    let sub = await r.pushManager.getSubscription();
    if (!sub) {
      const { key } = await call("/vapid");
      sub = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: fromB64u(key) });
    }
    await call("/subscribe", { room: await roomKey(code), sub: sub.toJSON(), name });
    setRooms([code, ...rooms().filter((c) => c !== code)].slice(0, 30));
  }

  async function unsubscribe(code) {
    setRooms(rooms().filter((c) => c !== code));
    const sub = await currentSub().catch(() => null);
    if (sub) await call("/unsubscribe", { room: await roomKey(code), endpoint: sub.endpoint });
    if (sub && !rooms().length) await sub.unsubscribe().catch(() => {});
  }

  const count = async (code) => call("/count?room=" + (await roomKey(code)));

  async function invite(code, msg) {
    const sub = await currentSub().catch(() => null);
    return call("/invite", { ...msg, room: await roomKey(code), skipEndpoint: sub ? sub.endpoint : undefined });
  }

  window.Einladen = { enabled, supported, needsHomescreen, isOn, subscribe, unsubscribe, count, invite };
})();
