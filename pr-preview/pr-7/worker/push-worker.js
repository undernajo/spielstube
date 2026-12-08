// Spielstube – Push-Dienst für Einladungen (Cloudflare Worker, der Gratis-Tarif reicht)
//
// Die Seite selbst bleibt statisch. Dieser kleine Dienst macht nur zwei Dinge:
//   1. Er merkt sich, welche Geräte bei Einladungen zu einer Stube benachrichtigt werden wollen.
//   2. Lädt der Gastgeber ein, schickt er an diese Geräte eine Web-Push-Nachricht.
// Eine Stube kennt er nur als SHA-256-Wert ihres Codes. Der Code selbst steht nur im Inhalt der
// Benachrichtigung, und der ist für das jeweilige Gerät verschlüsselt.
//
// Braucht eine KV-Bindung namens SUBS. Den VAPID-Schlüssel erzeugt er beim ersten Aufruf selbst und legt
// ihn in SUBS ab (alternativ als Secret VAPID_PRIVATE_JWK). Einrichtung: README, „Einladen per Benachrichtigung“.
//
//   GET  /vapid                       → { key }          öffentlicher Schlüssel für pushManager.subscribe
//   GET  /count?room=<hash>           → { n, names }     wie viele Geräte, welche Namen
//   POST /subscribe   { room, sub, name }                Gerät anmelden (oder Namen aktualisieren)
//   POST /unsubscribe { room, endpoint }                 Gerät abmelden
//   POST /invite      { room, title, body, url, skipNames, skipEndpoint } → { sent, gone, n }

const SITE = "https://undernajo.github.io";
const PUSH_HOSTS = [/\.googleapis\.com$/, /\.mozilla\.com$/, /\.push\.apple\.com$/, /\.notify\.windows\.com$/];
const MAX_SUBS = 40;              // Geräte pro Stube
const KEEP = 60 * 60 * 24 * 365;  // Anmeldungen verfallen nach einem Jahr ohne Einladung
const INVITE_PAUSE = 60;          // Sekunden zwischen zwei Einladungen derselben Stube

const te = (s) => new TextEncoder().encode(s);
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const b64u = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = (s) => { s = String(s).replace(/-/g, "+").replace(/_/g, "/"); return Uint8Array.from(atob(s + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0)); };
const clip = (s, n) => String(s == null ? "" : s).slice(0, n);
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const extra = (env.ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
    const okOrigin = origin === SITE || extra.includes(origin) || LOCAL.test(origin);
    const cors = {
      "Access-Control-Allow-Origin": okOrigin ? origin : SITE, "Vary": "Origin",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "content-type", "Access-Control-Max-Age": "86400",
    };
    const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, "content-type": "application/json" } });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const url = new URL(req.url);
    try {
      if (url.pathname === "/vapid") return json({ key: rawPublic(await vapidJwk(env)) });
      if (req.method === "POST" && !okOrigin) return json({ error: "origin" }, 403);
      const body = req.method === "POST" ? await req.json() : {};
      const room = String(body.room || url.searchParams.get("room") || "");
      if (!/^[0-9a-f]{64}$/.test(room)) return json({ error: "room" }, 400);
      const k = "r:" + room;
      // KV hält gelesene Werte am Standort bis zu 60 s vor; 30 s ist das Minimum
      let list = (await env.SUBS.get(k, { type: "json", cacheTtl: 30 })) || [];

      if (url.pathname === "/count") return json({ n: list.length, names: [...new Set(list.map((e) => e.name).filter(Boolean))] });

      if (url.pathname === "/subscribe" && req.method === "POST") {
        const s = body.sub || {};
        if (!okEndpoint(s.endpoint, env) || !s.keys || !s.keys.p256dh || !s.keys.auth) return json({ error: "sub" }, 400);
        const e = { sub: { endpoint: s.endpoint, keys: { p256dh: clip(s.keys.p256dh, 200), auth: clip(s.keys.auth, 100) } }, name: clip(body.name, 20), t: Date.now() };
        list = [e, ...list.filter((x) => x.sub.endpoint !== s.endpoint)].slice(0, MAX_SUBS);
        await env.SUBS.put(k, JSON.stringify(list), { expirationTtl: KEEP });
        return json({ ok: true, n: list.length });
      }

      if (url.pathname === "/unsubscribe" && req.method === "POST") {
        const n = list.length;
        list = list.filter((x) => x.sub.endpoint !== body.endpoint);
        if (list.length !== n) await (list.length ? env.SUBS.put(k, JSON.stringify(list), { expirationTtl: KEEP }) : env.SUBS.delete(k));
        return json({ ok: true, n: list.length });
      }

      if (url.pathname === "/invite" && req.method === "POST") {
        const link = String(body.url || "");
        const linkOrigin = (() => { try { return new URL(link).origin; } catch { return ""; } })();
        if (!(linkOrigin === SITE || extra.includes(linkOrigin) || LOCAL.test(linkOrigin))) return json({ error: "url" }, 400);
        const last = Number(await env.SUBS.get("t:" + room)) || 0;
        const wait = Math.ceil(INVITE_PAUSE - (Date.now() - last) / 1000);
        if (wait > 0) return json({ error: "wait", wait }, 429);
        await env.SUBS.put("t:" + room, String(Date.now()), { expirationTtl: 120 });
        const payload = JSON.stringify({ title: clip(body.title, 80) || "Spielstube", body: clip(body.body, 160), url: link, tag: "stube-" + room.slice(0, 16) });
        const skip = new Set((body.skipNames || []).map((n) => String(n).toLowerCase()));
        const jwk = await vapidJwk(env);
        const targets = list.filter((e) => e.sub.endpoint !== body.skipEndpoint && !skip.has(String(e.name || "").toLowerCase()));
        const out = await Promise.all(targets.map((e) => sendPush(e.sub, payload, jwk, env, room).catch((err) => ({ status: 0, reason: String((err && err.message) || err) }))));
        const res = out.map((o) => o.status);
        const gone = new Set(targets.filter((_, i) => res[i] === 404 || res[i] === 410).map((e) => e.sub.endpoint));
        if (gone.size) list = list.filter((e) => !gone.has(e.sub.endpoint));
        if (list.length) await env.SUBS.put(k, JSON.stringify(list), { expirationTtl: KEEP }); // eine Einladung hält die Anmeldungen frisch
        else await env.SUBS.delete(k);
        // Fehler mit Antwort des Push-Dienstes zurückgeben, damit man sieht, woran es lag
        const errors = targets.map((e, i) => ({ host: new URL(e.sub.endpoint).host, name: e.name, ...out[i] })).filter((o) => !(o.status >= 200 && o.status < 300));
        return json({ sent: res.filter((s) => s >= 200 && s < 300).length, gone: gone.size, n: list.length, targets: targets.length, errors });
      }
      return json({ error: "not found" }, 404);
    } catch (e) {
      return json({ error: String((e && e.message) || e) }, 500);
    }
  },
};

function okEndpoint(ep, env) {
  try {
    const u = new URL(ep);
    const extra = (env.EXTRA_PUSH_HOSTS || "").split(",").map((s) => s.trim()).filter(Boolean); // nur für Tests
    if (extra.includes(u.host)) return true;
    return u.protocol === "https:" && PUSH_HOSTS.some((r) => r.test(u.hostname));
  } catch { return false; }
}

// ---------- VAPID (RFC 8292) ----------
async function vapidJwk(env) {
  if (env.VAPID_PRIVATE_JWK) return JSON.parse(env.VAPID_PRIVATE_JWK);
  const have = await env.SUBS.get("vapid", "json");
  if (have) return have;
  const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const { kty, crv, x, y, d } = await crypto.subtle.exportKey("jwk", kp.privateKey);
  const jwk = { kty, crv, x, y, d };
  await env.SUBS.put("vapid", JSON.stringify(jwk));
  return jwk;
}
const rawPublic = (jwk) => b64u(cat(new Uint8Array([4]), unb64u(jwk.x), unb64u(jwk.y)));

export async function vapidAuth(endpoint, jwk, env) {
  const { kty, crv, x, y, d } = jwk;
  const key = await crypto.subtle.importKey("jwk", { kty, crv, x, y, d }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const head = b64u(te(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = b64u(te(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: env.VAPID_SUBJECT || SITE + "/spielstube/" })));
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, te(head + "." + claims)));
  return `vapid t=${head}.${claims}.${b64u(sig)}, k=${rawPublic(jwk)}`;
}

// ---------- Inhalt verschlüsseln (RFC 8291, aes128gcm) ----------
async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, len * 8));
}
export async function encryptPayload(sub, text) {
  const uaPub = unb64u(sub.keys.p256dh), auth = unb64u(sub.keys.auth);
  const as = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", as.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, as.privateKey, 256));
  const ikm = await hkdf(auth, shared, cat(te("WebPush: info\0"), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, te("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, te("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, cat(te(text), new Uint8Array([2]))));
  const head = new Uint8Array(21); head.set(salt); new DataView(head.buffer).setUint32(16, 4096); head[20] = asPub.length;
  return cat(head, asPub, ct);
}

async function sendPush(sub, text, jwk, env, room) {
  const r = await fetch(sub.endpoint, {
    method: "POST",
    headers: {
      Authorization: await vapidAuth(sub.endpoint, jwk, env),
      // kein Topic-Header: Apple lehnt ihn ab (400 BadWebPushTopic); ersetzt wird über das tag der Benachrichtigung
      TTL: String(6 * 3600), Urgency: "high",
      "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream",
    },
    body: await encryptPayload(sub, text),
  });
  return { status: r.status, reason: r.ok ? "" : clip(await r.text().catch(() => ""), 300) };
}
