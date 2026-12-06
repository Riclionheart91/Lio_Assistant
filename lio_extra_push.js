/* Notifiche push di Lio (Web Push, iPhone con la app sulla Home, iOS 16.4+).
   - montaPush(contenitore, call): schermata Impostazioni > Notifiche (stato, attiva/disattiva, prova, categorie, silenzio).
   - installaNavigazione(p, W): al tocco su una notifica apre la schermata giusta (?vai=... o messaggio dal service worker).
   Il permesso si chiede SOLO dentro il tocco su "Attiva notifiche" (iOS lo vuole da un gesto, e solo dalla app sulla Home):
   per questo requestPermission e' la PRIMA cosa che attivaPush fa, prima di qualunque richiesta al motore. */
const SW_URL = typeof import.meta !== "undefined" && import.meta.url ? new URL("sw.js", import.meta.url).href : "./sw.js";

export const CATEGORIE = [
  ["scadenze", "Scadenze e bollette", "Pratiche in scadenza e bollette da pagare"],
  ["proposte", "Proposte di Lio", "Cose che Lio ti chiede di approvare"],
  ["mail", "Mail urgenti", "Mail importanti che aspettano una risposta"],
  ["casa", "Casa e sistema", "Solo i problemi urgenti"],
];

function b64urlToBytes(s) {
  const p = "=".repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + p).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}
const uguali = (a, b) => a && b && a.length === b.length && a.every((x, i) => x === b[i]);
const attesa = (p, ms, msg) => Promise.race([p, new Promise((_, rj) => setTimeout(() => rj(new Error(msg)), ms))]);

export function pushSupportato(W = globalThis) {
  return !!(W.navigator && "serviceWorker" in W.navigator && "PushManager" in W && "Notification" in W);
}
export function eInstallata(W = globalThis) {
  try { return !!(W.navigator && W.navigator.standalone) || !!(W.matchMedia && W.matchMedia("(display-mode: standalone)").matches); } catch (e) { return false; }
}
const eIphone = (W) => /iPhone|iPad|iPod/.test((W.navigator && W.navigator.userAgent) || "");

/* Indirizzo della pagina di Lio (senza query): il motore lo rimanda nella notifica per riaprire l'app giusta. */
function indirizzoApp(W) { try { return W.location.origin + W.location.pathname; } catch (e) { return ""; } }

async function registrazione(W, crea) {
  const scope = new URL("./", SW_URL).href;
  let reg = await W.navigator.serviceWorker.getRegistration(scope);
  if (!reg && crea) reg = await W.navigator.serviceWorker.register(SW_URL, { scope });
  if (!reg) return null;
  if (!reg.active) {
    const w = reg.installing || reg.waiting;
    if (w) await attesa(new Promise((ok) => { if (w.state === "activated") ok(); else w.addEventListener("statechange", () => { if (w.state === "activated") ok(); }); }), 15000, "Il service worker non parte.");
  }
  return reg;
}

/* Cosa dire all'utente e cosa offrirgli. Pura: la provano i test.
   dati: { supportato, installata, iphone, permesso, locale (iscritto su questo dispositivo), motore: {pronto, motivo, questo} } */
export function testoStato(d) {
  if (!d.supportato) {
    return { testo: d.iphone && !d.installata
      ? "Per le notifiche aggiungi Lio alla schermata Home (Condividi › Aggiungi alla schermata Home) e aprilo da lì."
      : "Questo browser non supporta le notifiche.", azione: null };
  }
  if (d.permesso === "denied") return { testo: "Notifiche bloccate: riattivale in Impostazioni di iPhone › Notifiche › Lio.", azione: null };
  if (d.motore && d.motore.pronto === false) return { testo: d.motore.motivo || "Il motore di Lio non è pronto per le notifiche.", azione: d.locale ? "disattiva" : null };
  if (d.locale) return { testo: "Attive su questo dispositivo.", azione: "disattiva" };
  return { testo: "Non attive su questo dispositivo.", azione: "attiva" };
}

const due = (n) => String(n).padStart(2, "0");
export function quando(iso) {
  const t = new Date(iso);
  return isNaN(t) ? "" : due(t.getDate()) + "/" + due(t.getMonth() + 1) + " " + due(t.getHours()) + ":" + due(t.getMinutes());
}
/* Riga "ultimo invio" dallo stato del motore: { ok: {quando}, errore: {quando, codice, dettaglio} }. */
export function testoUltimo(u) {
  u = u || {};
  const ok = u.ok && u.ok.quando, er = u.errore && u.errore.quando;
  if (!ok && !er) return "Nessun invio ancora.";
  const errRecente = er && (!ok || er > ok);
  if (errRecente) return "Ultimo invio non riuscito (" + quando(er) + "): " + ((u.errore.codice ? u.errore.codice + " " : "") + (u.errore.dettaglio || "")).trim();
  return "Ultimo invio riuscito: " + quando(ok) + ".";
}

/* Attiva le notifiche su questo dispositivo. Va chiamata direttamente dal tocco su un bottone. */
export async function attivaPush(call, W = globalThis) {
  if (!pushSupportato(W)) throw new Error("Questo browser non supporta le notifiche: apri Lio dalla Home di iPhone.");
  // PRIMA di ogni await: iOS accetta la richiesta solo mentre il tocco e' ancora "caldo"
  const perm = W.Notification.permission === "granted" ? "granted" : await W.Notification.requestPermission();
  if (perm !== "granted") throw new Error("Permesso negato: riattivalo in Impostazioni di iPhone › Notifiche › Lio.");
  const st = await call("push_stato");
  if (!st || !st.pronto || !st.chiave) throw new Error((st && st.motivo) || "Il motore non ha una chiave per le notifiche.");
  const reg = await registrazione(W, true);
  const chiave = b64urlToBytes(st.chiave);
  let sub = await reg.pushManager.getSubscription();
  if (sub && !uguali(sub.options && sub.options.applicationServerKey && new Uint8Array(sub.options.applicationServerKey), chiave)) {
    await sub.unsubscribe();   // iscrizione fatta con un'altra chiave (motore reinstallato): non riceverebbe piu' nulla
    sub = null;
  }
  if (!sub) sub = await attesa(reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chiave }), 20000, "Il telefono non risponde: riprova.");
  await call("push_iscrivi", { sub: sub.toJSON(), ua: String((W.navigator && W.navigator.userAgent) || "").slice(0, 120), app: indirizzoApp(W) });
  return true;
}

export async function disattivaPush(call, W = globalThis) {
  let endpoint = null;
  try {
    const reg = await registrazione(W, false);
    const sub = reg && await reg.pushManager.getSubscription();
    if (sub) { endpoint = sub.endpoint; await sub.unsubscribe(); }
  } catch (e) { /* si toglie comunque dal motore */ }
  await call("push_disattiva", { endpoint, conferma: true });
}

/* ---- schermata ---- */
function el(doc, tag, cls, text) {
  const e = doc.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
function riga(doc, titolo, sotto, ctrl) {
  const m = el(doc, "div", "m");
  m.appendChild(el(doc, "div", "tt", titolo));
  const ss = el(doc, "div", "ss", sotto || "");
  m.appendChild(ss);
  const r = el(doc, "div", "sw-row");
  r.appendChild(m);
  if (ctrl) r.appendChild(ctrl);
  return { riga: r, sotto: ss };
}
function interruttore(doc, nome, acceso, onCambia) {
  const sw = el(doc, "button", "sw");
  sw.setAttribute("role", "switch"); sw.setAttribute("aria-label", nome); sw.setAttribute("aria-checked", acceso ? "true" : "false");
  sw.addEventListener("click", async () => {
    const nuovo = sw.getAttribute("aria-checked") !== "true";
    sw.disabled = true;
    try { await onCambia(nuovo); sw.setAttribute("aria-checked", nuovo ? "true" : "false"); } catch (e) { /* l'errore lo mostra onCambia */ }
    sw.disabled = false;
  });
  return sw;
}

/* Disegna la schermata in testa a `contenitore`. Nessun permesso richiesto finche' non si tocca "Attiva". */
export async function montaPush(contenitore, call, W = globalThis) {
  const doc = W.document || document;
  const host = contenitore.getRootNode && contenitore.getRootNode().host;   // il pannello: ha _conferma e _toast
  const dire = (t) => { try { if (host && host._toast) host._toast(t); } catch (e) { /* ignora */ } };
  const radice = el(doc, "div", "push-notifiche");
  if (contenitore.insertBefore && contenitore.firstChild) contenitore.insertBefore(radice, contenitore.firstChild); else contenitore.appendChild(radice);
  let stato = null;      // ultimo push_stato
  let locale = null;     // iscrizione di questo dispositivo

  async function leggi() {
    let endpoint = "";
    locale = false;
    if (pushSupportato(W)) {
      try { const reg = await registrazione(W, false); const s = reg && await reg.pushManager.getSubscription(); locale = !!s; endpoint = s ? s.endpoint : ""; } catch (e) { /* ignora */ }
    }
    try { stato = (await call("push_stato", { endpoint })) || {}; } catch (e) { stato = null; }
    // il motore non conosce piu' questo dispositivo (database ripristinato): lo ri-iscrivo in silenzio
    if (locale && stato && stato.pronto && !stato.questo) {
      try {
        const reg = await registrazione(W, false); const s = await reg.pushManager.getSubscription();
        await call("push_iscrivi", { sub: s.toJSON(), ua: String((W.navigator && W.navigator.userAgent) || "").slice(0, 120), app: indirizzoApp(W) });
        stato.questo = true;
      } catch (e) { /* resta com'e' */ }
    }
  }

  function disegna() {
    while (radice.firstChild) radice.removeChild(radice.firstChild);
    const d = { supportato: pushSupportato(W), installata: eInstallata(W), iphone: eIphone(W),
      permesso: pushSupportato(W) ? W.Notification.permission : "default", locale, motore: stato || undefined };
    const s = testoStato(d);
    const motoreGiu = !stato && d.supportato;
    const lista = el(doc, "div", "list");
    // 1. stato e bottone principale
    let bt = null;
    if (s.azione) {
      bt = el(doc, "button", "btn " + (s.azione === "attiva" ? "primary" : ""), s.azione === "attiva" ? "Attiva notifiche" : "Disattiva");
      bt.addEventListener("click", async () => {
        bt.disabled = true;
        try {
          if (s.azione === "attiva") await attivaPush(call, W);
          else {
            const si = host && host._conferma ? await host._conferma({ titolo: "Spegnere le notifiche?", conferma: "Spegni", pericolo: true,
              testo: "Su questo dispositivo non riceverai più avvisi da Lio. Puoi riattivarli quando vuoi." }) : true;
            if (!si) { bt.disabled = false; return; }
            await disattivaPush(call, W);
          }
        } catch (e) { dire(e.message || "Non riuscito."); bt.disabled = false; return; }
        await leggi(); disegna();
      });
    }
    lista.appendChild(riga(doc, "Notifiche su questo dispositivo", motoreGiu ? "Il motore di Lio non risponde: riprova tra poco." : s.testo, bt).riga);
    if (stato) {
      const n = stato.iscritti || 0;
      lista.appendChild(riga(doc, "Dispositivi collegati", n === 0 ? "Nessuno" : n === 1 ? "1 dispositivo" : n + " dispositivi").riga);
      lista.appendChild(riga(doc, "Ultimo invio", testoUltimo(stato.ultimo)).riga);
    }
    // 2. prova
    if (s.azione === "disattiva" && stato && stato.pronto) {
      const pr = el(doc, "button", "btn", "Invia notifica di prova");
      const r = riga(doc, "Prova", "Arriva subito, anche se è l'orario di silenzio.", pr);
      pr.addEventListener("click", async () => {
        pr.disabled = true; r.sotto.textContent = "Invio…";
        try { await call("push_prova", {}); r.sotto.textContent = "Inviata: guarda se compare sul telefono."; }
        catch (e) { r.sotto.textContent = e.message || "Non riuscito."; }
        pr.disabled = false;
        try { await leggi(); } catch (e) { /* ignora */ }
      });
      lista.appendChild(r.riga);
    }
    const sec1 = el(doc, "section", "sec");
    sec1.appendChild(lista);
    radice.appendChild(sec1);
    if (!stato || !stato.prefs) return;
    const pf = stato.prefs;
    const salva = async (patch) => { try { const r = await call("push_prefs_set", Object.assign({ conferma: true }, patch)); if (r && r.prefs) stato.prefs = r.prefs; } catch (e) { dire(e.message || "Non riuscito."); throw e; } };
    // 3. categorie
    const cat = el(doc, "div", "list");
    for (const [k, nome, desc] of CATEGORIE) cat.appendChild(riga(doc, nome, desc, interruttore(doc, nome, pf.categorie[k], (v) => salva({ categorie: { [k]: v } }))).riga);
    const sec2 = el(doc, "section", "sec");
    sec2.appendChild(el(doc, "div", "xs-gl", "Cosa ti avviso"));
    sec2.appendChild(cat);
    sec2.appendChild(el(doc, "div", "imp-foot", "Un solo avviso per tipo alla volta, al massimo " + (stato.tetto || 8) + " al giorno. Briefing del mattino e riepilogo serale arrivano dall'app Home Assistant."));
    radice.appendChild(sec2);
    // 4. silenzio e testo
    const sil = el(doc, "div", "list");
    const campo = (chiave, nome) => {
      const i = el(doc, "input", "search"); i.type = "time"; i.value = pf.silenzio[chiave]; i.setAttribute("aria-label", nome);
      i.style.width = "110px"; i.style.minHeight = "40px";
      i.addEventListener("change", async () => { try { await salva({ silenzio: { [chiave]: i.value } }); } catch (e) { i.value = pf.silenzio[chiave]; } });
      return i;
    };
    sil.appendChild(riga(doc, "Orari di silenzio", "Niente avvisi in questa fascia: restano in attesa.", interruttore(doc, "Orari di silenzio", pf.silenzio.attivo, (v) => salva({ silenzio: { attivo: v } }))).riga);
    sil.appendChild(riga(doc, "Dalle", "", campo("da", "Silenzio dalle")).riga);
    sil.appendChild(riga(doc, "Alle", "", campo("a", "Silenzio fino alle")).riga);
    sil.appendChild(riga(doc, "Mostra il testo", "Spento: la notifica dice solo «Apri Lio per i dettagli».", interruttore(doc, "Mostra il testo", pf.dettagli, (v) => salva({ dettagli: v }))).riga);
    const sec3 = el(doc, "section", "sec");
    sec3.appendChild(sil);
    sec3.appendChild(el(doc, "div", "imp-foot", "Nelle notifiche non metto mai importi, IBAN o nomi di persone. Su iPhone le notifiche funzionano solo dalla app aggiunta alla schermata Home, e l'iPhone può ritardarle."));
    radice.appendChild(sec3);
  }

  await leggi();
  disegna();
}

/* ---- tocco su una notifica: apre la schermata giusta ---- */
const VAI_TAB = ["oggi", "posta", "agenda", "wallet", "casa"];
export function vaiA(p, vai) {
  if (!p || typeof p._go !== "function") return false;
  if (vai === "centro" && p._apriCentro) { p._showSettings = false; p._detailId = null; p._apriCentro("proposte"); return true; }
  if (vai === "impostazioni" && p._impApri) { p._impApri("notifiche"); return true; }
  if (VAI_TAB.includes(vai)) {
    p._showSettings = false; p._detailId = null;
    if (vai === "posta") p._postaElenco = false;
    p._go(vai); return true;
  }
  return false;
}
/* Da chiamare una volta all'avvio del pannello: legge ?vai=... dall'indirizzo e ascolta il service worker. */
export function installaNavigazione(p, W = globalThis) {
  if (!W.location || !W.navigator) return;
  const vaiOra = (vai) => setTimeout(() => { try { vaiA(p, vai); } catch (e) { /* ignora */ } }, 700);
  try {
    const u = new URL(W.location.href);
    const vai = u.searchParams.get("vai");
    if (vai) {
      u.searchParams.delete("vai");
      if (W.history && W.history.replaceState) W.history.replaceState(null, "", u.pathname + u.search + u.hash);
      vaiOra(vai);
    }
  } catch (e) { /* ignora */ }
  try {
    if (W.navigator.serviceWorker && W.navigator.serviceWorker.addEventListener) {
      W.navigator.serviceWorker.addEventListener("message", (ev) => { const d = ev && ev.data; if (d && d.tipo === "lio-vai") vaiOra(d.vai); });
    }
  } catch (e) { /* ignora */ }
}
