/* Lio, app a se': si apre direttamente sull'assistente (niente menu di Home Assistant) e ricorda l'accesso.
 * Funziona sia servita da Home Assistant (/local/assistente/lio.html) sia da un altro sito (es. GitHub Pages):
 * in quel caso la prima volta chiede l'indirizzo di Home Assistant e lo ricorda. */
/* iPhone (app dalla schermata Home): porta l'app fino al bordo fisico e tiene la barra a pillola dentro lo schermo.
 * Sta qui (file versionato) e non in lio.html, che il service worker serve dalla cache anche dopo un aggiornamento. */
(function altezzaApp() {
  const f = () => {
    try {
      /* niente test su "standalone": sull'iPhone non è affidabile (la finestra può risultare più alta di 70 pt dello schermo);
         su touch in verticale l'altezza vera è quella dello schermo */
      const touch = matchMedia("(pointer:coarse)").matches || navigator.maxTouchPoints > 0;
      let h = innerHeight;
      h = Math.round((window.visualViewport && window.visualViewport.height) || innerHeight); /* area realmente visibile: si adatta a qualunque schermo (la finestra parte sotto la barra di stato) */
      document.documentElement.style.setProperty("--app-h", h + "px");
    } catch (e) { /* ignora */ }
  };
  f(); addEventListener("resize", f); addEventListener("orientationchange", () => setTimeout(f, 200)); addEventListener("pageshow", f); if (window.visualViewport) window.visualViewport.addEventListener("resize", f); addEventListener("visibilitychange", f);
})();
/* DIAGNOSTICA TEMPORANEA (dbg2): mostra le misure reali dello schermo in alto; si chiude toccandola. */
(function diagnostica() {
  try {
    const d = document.createElement("div");
    d.style.cssText = "position:fixed;top:2px;left:8px;right:8px;z-index:99999;font:10px/1.25 monospace;color:#9fe;background:rgba(0,0,0,.75);padding:2px 4px;border-radius:6px;white-space:pre-wrap;pointer-events:auto";
    d.addEventListener("click", () => d.remove());
    document.body.appendChild(d);
    const sa = document.createElement("div");
    sa.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;padding-bottom:env(safe-area-inset-bottom,0px);padding-top:env(safe-area-inset-top,0px);visibility:hidden";
    document.body.appendChild(sa);
    const r = (el) => { if (!el) return "-"; const b = el.getBoundingClientRect(); return Math.round(b.top) + "→" + Math.round(b.bottom) + " h" + Math.round(b.height); };
    const t = () => {
      const pn = document.querySelector("assistente-panel");
      const sr = pn && pn.shadowRoot;
      const cs = getComputedStyle(sa);
      d.textContent = "dbg3 inner " + innerWidth + "x" + innerHeight + " scr " + screen.width + "x" + screen.height + " vv " + Math.round((visualViewport || {}).height || 0) +
        " app-h " + document.documentElement.style.getPropertyValue("--app-h") + " sa " + cs.paddingTop + "/" + cs.paddingBottom + " sta " + (navigator.standalone ? 1 : 0) + "\n" +
        "html " + r(document.documentElement) + " panel " + r(pn) + " app " + r(sr && sr.querySelector(".app")) + " bar " + r(sr && sr.querySelector(".tabbar"));
    };
    t(); setInterval(t, 1000);
  } catch (e) { /* ignora */ }
})();
const v = new URL(import.meta.url).search;
const { creaAuth, creaHass } = await import("./lio_ha.js" + v);

const pagina = location.origin + location.pathname;
const daHA = location.pathname.startsWith("/local/");   // servita da Home Assistant: stesso sito
const CH_URL = "lio_ha_url";
const login = document.getElementById("login");
const err = document.getElementById("err");
const campoUrl = document.getElementById("url");

function origineSalvata() {
  if (daHA) return location.origin;
  try { return localStorage.getItem(CH_URL) || ""; } catch (e) { return ""; }
}
function normalizza(t) {
  let u = (t || "").trim().replace(/\/+$/, "");
  if (u && !/^https?:\/\//i.test(u)) u = "https://" + u;
  try { return new URL(u).origin; } catch (e) { return ""; }
}
const creaAutenticazione = (origine) => creaAuth({ origine, pagina, storage: localStorage,
  fetchFn: (u, o) => fetch(u, o), vai: (u) => location.assign(u) });

function mostraLogin(msg, origine) {
  err.textContent = msg || "";
  if (campoUrl) { campoUrl.style.display = daHA ? "none" : "block"; if (origine && !campoUrl.value) campoUrl.value = origine; }
  login.style.display = "flex";
}

document.getElementById("entra").addEventListener("click", () => {
  let origine = origineSalvata();
  if (!daHA) {
    origine = normalizza(campoUrl && campoUrl.value);
    if (!origine) { err.textContent = "Scrivi l'indirizzo di Home Assistant, per esempio https://casa.example.net"; return; }
    try { localStorage.setItem(CH_URL, origine); } catch (e) { /* niente */ }
  }
  creaAutenticazione(origine).iniziaAccesso();
});

/* Avvio veloce: con una versione nota (versione.json, solo app pubblicata) il codice si carica con ?v=<versione>, cosi' il browser
 * e il service worker lo tengono in cache; la versione nuova si scopre in background (banner "Nuova versione"). Dove versione.json
 * non c'e' (Home Assistant) resta il vecchio comportamento: indirizzo diverso a ogni avvio. */
const CH_VER = "lio_versione_codice";
const VER_OK = /^[0-9a-f]{12}$/;
async function leggiVersioneRete(attesaMs) {
  try {
    const ac = typeof AbortController !== "undefined" ? new AbortController() : null;
    const t = ac ? setTimeout(() => ac.abort(), attesaMs) : null;
    const r = await fetch("versione.json?t=" + Date.now(), { cache: "no-store", signal: ac ? ac.signal : undefined });
    if (t) clearTimeout(t);
    if (!r.ok) return null;
    const d = await r.json();
    const v = String((d && (d.versione != null ? d.versione : d.version)) || "");
    return VER_OK.test(v) ? v : null;
  } catch (e) { return null; }
}
async function suffissoCodice() {
  let nota = null;
  try { nota = localStorage.getItem(CH_VER); } catch (e) { /* niente */ }
  if (nota && !VER_OK.test(nota)) nota = null;
  if (nota) {
    // parto subito con quella nota; se in rete ce n'e' una nuova la ricordo per il prossimo avvio (e il banner la segnala)
    leggiVersioneRete(8000).then((v) => { if (v && v !== nota) { try { localStorage.setItem(CH_VER, v); } catch (e) { /* niente */ } } });
    return "?v=" + nota;
  }
  const v = await leggiVersioneRete(3000);
  if (v) { try { localStorage.setItem(CH_VER, v); } catch (e) { /* niente */ } return "?v=" + v; }
  return "?v=" + Date.now();
}
function registraServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  const vai = () => navigator.serviceWorker.register("./sw.js").catch(() => {});
  if (document.readyState === "complete") setTimeout(vai, 1500); else window.addEventListener("load", () => setTimeout(vai, 1500), { once: true });
}

async function parti() {
  const origine = origineSalvata();
  if (!origine) { mostraLogin("", ""); return; }
  const auth = creaAutenticazione(origine);
  try {
    if (await auth.completaAccesso(location.search)) history.replaceState(null, "", pagina);
  } catch (e) { history.replaceState(null, "", pagina); mostraLogin(e.message || "Accesso non riuscito.", origine); return; }
  if (!auth.haToken()) { mostraLogin("", origine); return; }
  try { await auth.ottieniToken(); } catch (e) {
    if (!auth.haToken()) { mostraLogin("L'accesso è scaduto: rifallo.", origine); return; }
    // senza rete il gettone si rinnova al prossimo tentativo: apro lo stesso
  }
  const u = new URL(origine);
  const hass = creaHass({ wsUrl: (u.protocol === "https:" ? "wss://" : "ws://") + u.host + "/api/websocket",
    ottieniToken: auth.ottieniToken, WS: WebSocket });
  await import("./panel_main.js" + (await suffissoCodice()));
  const el = document.createElement("assistente-panel");
  document.body.appendChild(el);
  el.narrow = window.innerWidth < 870;
  window.addEventListener("resize", () => { el.narrow = window.innerWidth < 870; });
  el.hass = hass;
  // tornando all'app il telefono puo' aver chiuso il collegamento: lo riapro subito
  document.addEventListener("visibilitychange", () => { if (!document.hidden) hass.riconnetti(); });
  window.addEventListener("pageshow", () => hass.riconnetti());
  registraServiceWorker();
}
parti();
