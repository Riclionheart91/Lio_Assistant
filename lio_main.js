/* Lio, app a se': si apre direttamente sull'assistente (niente menu di Home Assistant) e ricorda l'accesso.
 * Funziona sia servita da Home Assistant (/local/assistente/lio.html) sia da un altro sito (es. GitHub Pages):
 * in quel caso la prima volta chiede l'indirizzo di Home Assistant e lo ricorda. */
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
  await import("./panel_main.js?v=" + Date.now());
  const el = document.createElement("assistente-panel");
  document.body.appendChild(el);
  el.narrow = window.innerWidth < 870;
  window.addEventListener("resize", () => { el.narrow = window.innerWidth < 870; });
  el.hass = hass;
  // tornando all'app il telefono puo' aver chiuso il collegamento: lo riapro subito
  document.addEventListener("visibilitychange", () => { if (!document.hidden) hass.riconnetti(); });
  window.addEventListener("pageshow", () => hass.riconnetti());
}
parti();
