/* Notifiche push di Lio. Uso: import { montaPush } from "./lio_extra_push.js"; montaPush(contenitore, (cmd, args) => this.call(cmd, args));
   Il permesso si chiede solo dopo un tocco su "Attiva notifiche" (iOS lo richiede, e vale solo per la PWA sulla Home). */
function b64urlToBytes(s) {
  const p = "=".repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + p).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export function pushSupportato() {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

export async function attivaPush(call, swUrl = "./sw.js") {
  if (!pushSupportato()) throw new Error("Questo browser non supporta le notifiche: apri Lio dalla Home di iPhone.");
  const st = await call("push_stato");
  if (!st || !st.chiave) throw new Error("Il motore non ha una chiave per le notifiche.");
  const perm = await Notification.requestPermission();  // chiamato dentro un tocco
  if (perm !== "granted") throw new Error("Permesso negato nelle Impostazioni di iPhone.");
  const reg = await navigator.serviceWorker.register(swUrl);
  await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64urlToBytes(st.chiave) });
  await call("push_iscrivi", { sub: sub.toJSON(), ua: navigator.userAgent.slice(0, 120) });
  return true;
}

export async function disattivaPush(call) {
  let endpoint = null;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = reg && await reg.pushManager.getSubscription();
    if (sub) { endpoint = sub.endpoint; await sub.unsubscribe(); }
  } catch (e) { /* si toglie comunque dal motore */ }
  await call("push_disattiva", { endpoint, conferma: true });
}

/* Disegna riga di stato + bottone dentro `contenitore`. Nessun permesso richiesto finche' non si tocca. */
export async function montaPush(contenitore, call) {
  const riga = document.createElement("div");
  const msg = document.createElement("div");
  const btn = document.createElement("button");
  btn.className = "btn";
  riga.append(msg, btn);
  contenitore.appendChild(riga);
  async function aggiorna() {
    let st = {};
    try { st = (await call("push_stato")) || {}; } catch (e) { /* motore non raggiungibile */ }
    let locale = false;
    if (pushSupportato()) {
      try { const reg = await navigator.serviceWorker.getRegistration(); locale = !!(reg && await reg.pushManager.getSubscription()); } catch (e) { /* ignora */ }
    }
    const attive = locale && st.iscritti > 0;
    msg.textContent = !pushSupportato() ? "Notifiche disponibili solo dalla app sulla Home di iPhone."
      : attive ? "Notifiche attive su questo dispositivo." : "Notifiche non attive.";
    btn.textContent = attive ? "Disattiva notifiche" : "Attiva notifiche";
    btn.disabled = !pushSupportato();
    btn.onclick = async () => {
      btn.disabled = true;
      try { if (attive) await disattivaPush(call); else await attivaPush(call); }
      catch (e) { msg.textContent = e.message || "Non riuscito."; btn.disabled = false; return; }
      await aggiorna();
    };
  }
  await aggiorna();
}
