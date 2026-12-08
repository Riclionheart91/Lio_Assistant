/* Lio - schermata Casa (modulo ES, nessuna dipendenza). Stile "app Casa": tessere 2 colonne per stanza,
   selettore stanze come controllo segmentato iOS, foglio con slider, conferma per le entita' sensibili.
   Uso: disegnaCasa(h, contenitore, call, { onImpostazioni }) -> { ricarica(), chiudiFoglio() }. CSS: CSS_CASA. */

const NS = "http://www.w3.org/2000/svg";
/* Una tapparella a questa posizione o meno (es. 10% «per la notte») e' CHIUSA: non va mostrata come «Aperta». */
export const SOGLIA_CHIUSA = 15;
let NOTTE = false;   // segnale notte, se Lio lo espone (dati.notte o attributo notte/notte_tapparelle/dormendo): «Chiusa per la notte»
const vero = (v) => v === true || /^(on|true|si|sì|1)$/i.test(String(v === null || v === undefined ? "" : v));
const notteDi = (e) => NOTTE || vero(att(e).notte) || vero(att(e).notte_tapparelle) || vero(att(e).dormendo);
const ICONE = {
  luce: ["M9 18h6", "M10 21h4", "M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"],
  presa: ["M8 3v4", "M16 3v4", "M6 7h12v4a6 6 0 0 1-12 0z", "M12 17v4"],
  tapparella: ["M4 3h16", "M5 7h14", "M5 11h14", "M5 15h14", "M12 15v6"],
  clima: ["M10 14.8V5a2 2 0 0 1 4 0v9.8a4 4 0 1 1-4 0z", "M12 9v7"],
  media: ["M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z", "M8 21h8", "M12 17v4"],
  ventilatore: ["M12 12c0-5 1-8 4-8 2 0 2 3-1 5l-3 3z", "M12 12c5 0 8 1 8 4 0 2-3 2-5-1l-3-3z", "M12 12c0 5-1 8-4 8-2 0-2-3 1-5l3-3z", "M12 12c-5 0-8-1-8-4 0-2 3-2 5 1l3 3z"],
  serratura: ["M6 11h12v10H6z", "M8 11V7a4 4 0 0 1 8 0v4"],
  porta: ["M6 3h12v18H6z", "M14.5 12h.01"],
  finestra: ["M4 4h16v16H4z", "M12 4v16", "M4 12h16"],
  garage: ["M3 21V9l9-6 9 6v12", "M7 21v-8h10v8", "M7 16h10"],
  allarme: ["M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"],
  sensore: ["M3 12h4l2-5 4 10 2-5h6"],
};
const NOMI_TIPO = { luce: "Luce", presa: "Presa", tapparella: "Tapparella", clima: "Clima", media: "Media", ventilatore: "Ventilatore", serratura: "Serratura", porta: "Porta", finestra: "Finestra", garage: "Garage", allarme: "Allarme", sensore: "Sensore" };

function icona(tipo) {
  const s = document.createElementNS(NS, "svg");
  const att = { viewBox: "0 0 24 24", width: "28", height: "28", fill: "none", stroke: "currentColor", "stroke-width": "1.7", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true", focusable: "false" };
  for (const k of Object.keys(att)) s.setAttribute(k, att[k]);
  for (const d of ICONE[tipo] || ICONE.sensore) { const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); s.appendChild(p); }
  return s;
}

/* ---- Interpretazione dell'entita' ---------------------------------------------------------- */
const num = (v) => { if (v === null || v === undefined || v === "") return null; const n = typeof v === "number" ? v : parseFloat(String(v).replace(",", ".")); return Number.isFinite(n) ? n : null; };
const primo = (a, ...chiavi) => { for (const k of chiavi) { const n = num(a && a[k]); if (n !== null) return n; } return null; };
const fmt = (n) => (Math.round(n * 10) / 10).toString().replace(".", ",");
const st = (e) => String(e.stato === null || e.stato === undefined ? "" : e.stato).toLowerCase();
const att = (e) => e.attrs || {};

export function tipoDi(e) {
  const d = String(e.dominio || "").toLowerCase(), c = String(att(e).classe || att(e).device_class || "").toLowerCase();
  if (d === "light") return "luce";
  if (d === "switch" || d === "input_boolean") return "presa";
  if (d === "cover") return /garage|gate|cancello/.test(c) ? "garage" : "tapparella";
  if (d === "climate") return "clima";
  if (d === "media_player") return "media";
  if (d === "fan") return "ventilatore";
  if (d === "lock") return "serratura";
  if (d === "alarm_control_panel" || d === "alarm") return "allarme";
  if (d === "binary_sensor") return /window|finestra/.test(c) ? "finestra" : /door|opening|porta/.test(c) ? "porta" : "sensore";
  return "sensore";
}
export const soloLettura = (e) => e.lettura === true || e.dominio === "sensor" || e.dominio === "binary_sensor";
const luminosita = (e) => { const a = att(e); const p = primo(a, "luminosita"); if (p !== null) return p; const b = primo(a, "brightness"); return b === null ? null : Math.round(b / 2.55); };
const posizione = (e) => primo(att(e), "posizione", "current_position");
const volume = (e) => { const a = att(e); const p = primo(a, "volume"); if (p !== null) return p; const v = primo(a, "volume_level"); return v === null ? null : Math.round(v * 100); };
const velocita = (e) => primo(att(e), "percentuale", "percentage");
const tempAttuale = (e) => primo(att(e), "temperatura", "current_temperature");
const tempImposta = (e) => primo(att(e), "imposta", "temperature");

export function attiva(e) {
  const t = tipoDi(e), s = st(e);
  if (/^(unavailable|unknown|non disponibile)$/.test(s)) return false;
  if (t === "tapparella" || t === "garage") {
    if (/^(closed|closing|chiusa|chiuso)$/.test(s)) return false;
    const p = posizione(e);
    if (t === "tapparella" && p !== null) return p > SOGLIA_CHIUSA;      // posizione nota: vince sullo stato (10% = chiusa)
    if (p !== null && !/^(open|opening|aperta|aperto)$/.test(s)) return p > 0;
    return /^(open|opening|aperta|aperto)$/.test(s) || (p !== null && p > 0);
  }
  if (t === "serratura") return /^(unlocked|unlocking|open|sbloccata|aperta)$/.test(s);
  if (t === "allarme") return /^(armed|arming|triggered|pending|attivo)/.test(s);
  if (t === "clima") return !/^(off|spento|)$/.test(s);
  if (t === "media") return !/^(off|spento|standby|)$/.test(s);
  if (t === "porta" || t === "finestra") return /^(on|open|aperta)$/.test(s);
  return /^(on|acceso|playing)$/.test(s);
}

export function testoStato(e) {
  const t = tipoDi(e), s = st(e), on = attiva(e);
  if (/^(unavailable|unknown)$/.test(s) || s === "non disponibile") return "Non disponibile";
  if (t === "luce") { const l = luminosita(e); return on ? (l !== null && l > 0 && l < 100 ? "Acceso " + Math.round(l) + "%" : "Acceso") : "Spento"; }
  if (t === "presa") return on ? "Accesa" : "Spenta";
  if (t === "ventilatore") { const v = velocita(e); return on ? (v !== null && v > 0 && v < 100 ? "Acceso " + Math.round(v) + "%" : "Acceso") : "Spento"; }
  if (t === "tapparella") {
    const p = posizione(e);
    if (!on) return notteDi(e) ? "Chiusa per la notte" : (p !== null && p > 0 ? "Chiusa (" + Math.round(p) + "%)" : "Chiusa");
    return p !== null && p > 0 && p < 100 ? "Aperta " + Math.round(p) + "%" : "Aperta";
  }
  if (t === "garage") return on ? "Aperto" : "Chiuso";
  if (t === "serratura") return on ? "Sbloccata" : "Bloccata";
  if (t === "allarme") return s === "triggered" ? "Scattato" : on ? "Attivo" : "Disattivato";
  if (t === "clima") { const a = tempAttuale(e); if (!on) return "Spento"; return a !== null ? fmt(a) + " °C" : (tempImposta(e) !== null ? "Imposta " + fmt(tempImposta(e)) + " °C" : "Acceso"); }
  if (t === "media") { if (s === "playing") return "In riproduzione"; if (s === "paused") return "In pausa"; return on ? "Acceso" : "Spento"; }
  if (t === "porta") return on ? "Aperta" : "Chiusa";
  if (t === "finestra") return on ? "Aperta" : "Chiusa";
  /* sensore */
  const n = num(e.stato), u = att(e).unita || att(e).unit_of_measurement || "";
  if (n !== null) return fmt(n) + (u ? (u === "%" ? "%" : " " + u) : "");
  if (s === "on") return "Rilevato"; if (s === "off") return "Nessun rilevamento";
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "—";
}

/* Cosa si puo' regolare con lo slider: {etichetta, min, max, passo, valore, testo(v)} oppure null. */
export function regolazione(e) {
  if (soloLettura(e) || e.sensibile) return null;
  const t = tipoDi(e), pc = (v) => Math.round(v) + "%";
  if (t === "luce") return { etichetta: "Luminosità", min: 0, max: 100, passo: 1, valore: luminosita(e) !== null ? luminosita(e) : (attiva(e) ? 100 : 0), testo: pc };
  if (t === "tapparella") return { etichetta: "Posizione", min: 0, max: 100, passo: 1, valore: posizione(e) !== null ? posizione(e) : (attiva(e) ? 100 : 0), testo: pc };
  if (t === "ventilatore") return { etichetta: "Velocità", min: 0, max: 100, passo: 1, valore: velocita(e) !== null ? velocita(e) : (attiva(e) ? 100 : 0), testo: pc };
  if (t === "media") return { etichetta: "Volume", min: 0, max: 100, passo: 1, valore: volume(e) !== null ? volume(e) : 0, testo: pc };
  if (t === "clima") return { etichetta: "Temperatura impostata", min: 10, max: 30, passo: 0.5, valore: tempImposta(e) !== null ? tempImposta(e) : 20, testo: (v) => fmt(v) + " °C" };
  return null;
}

/* Comando di tocco: null se non c'e' nulla da fare (sola lettura, clima). */
export function comandoTocco(e) {
  if (soloLettura(e)) return null;
  const t = tipoDi(e), on = attiva(e);
  if (t === "clima") return null;
  if (t === "tapparella" || t === "garage" || t === "serratura") return on ? "chiudi" : "apri";
  return on ? "spegni" : "accendi";
}

/* Effetto atteso (aggiornamento ottimistico). */
function effetto(e, cmd, valore) {
  const t = tipoDi(e), a = {};
  let stato = e.stato;
  if (cmd === "accendi") stato = t === "allarme" ? "armed_away" : "on";
  else if (cmd === "spegni") stato = t === "allarme" ? "disarmed" : "off";
  else if (cmd === "apri") { stato = t === "serratura" ? "unlocked" : "open"; if (t === "tapparella") a.posizione = 100; }
  else if (cmd === "chiudi") { stato = t === "serratura" ? "locked" : "closed"; if (t === "tapparella") a.posizione = 0; }
  else if (cmd === "imposta" && num(valore) !== null) {
    const v = num(valore);
    if (t === "luce") { a.luminosita = v; stato = v > 0 ? "on" : "off"; }
    else if (t === "tapparella") { a.posizione = v; stato = v > SOGLIA_CHIUSA ? "open" : "closed"; }
    else if (t === "ventilatore") { a.percentuale = v; stato = v > 0 ? "on" : "off"; }
    else if (t === "media") a.volume = v;
    else if (t === "clima") a.imposta = v;
  }
  return { stato, attrs: a };
}

const VERBI = { apri: "aprire", chiudi: "chiudere", accendi: "attivare", spegni: "disattivare", imposta: "modificare" };
const ETICHETTE_CMD = { apri: "Apri", chiudi: "Chiudi", accendi: "Accendi", spegni: "Spegni" };

/* ---- Schermata (Casa v2) ---------------------------------------------------------------------
   Intestazione compatta (titolo + una riga di pillole + «⋯» con le azioni rapide), stanze come sezioni piatte con
   tessere 2 colonne stile app Casa. Tocco = azione principale; la freccia (o la pressione lunga) apre il foglio con i
   controlli ricchi. I sensori non sono mai tessere: sono dati (temp/umidita' nell'intestazione stanza, il resto nel foglio). */
const testoPosizione = (e, v) => (v <= 0 ? "Chiusa" : v <= SOGLIA_CHIUSA ? (notteDi(e) ? "Chiusa per la notte" : "Chiusa (" + Math.round(v) + "%)") : v >= 100 ? "Aperta" : "Aperta " + Math.round(v) + "%");
const ETICHETTA_FOGLIO = { media: { accendi: "Riproduci", spegni: "Pausa" } };

export function disegnaCasa(h, contenitore, call, opz) {
  opz = opz || {};
  let dati = null, filtro = null, errore = "", foglio = null; // foglio: {tipo:"dettagli"|"conferma"|"massa"|"menu"|"misure"|"vista", id?, cmd?, stanza?}
  const occupati = new Set();
  const svuota = (n) => { while (n.firstChild) n.removeChild(n.firstChild); };
  const stanzeDati = () => (dati && dati.stanze) || [];
  const trova = (id) => { for (const s of stanzeDati()) for (const e of s.entita || []) if (e.id === id) return e; return null; };
  const stanzaDi = (id) => stanzeDati().find((s) => (s.entita || []).some((e) => e.id === id)) || null;

  const radice = h("div", { class: "cs" });
  // dentro il pannello il titolo lo disegna l'intestazione standard (opz.senzaTitolo); da solo il modulo mostra il suo
  const testa = opz.senzaTitolo ? null : h("h1", { class: "cs-titolo", text: "Casa" });
  const pille = h("div", { class: "cs-pille", role: "group", "aria-label": "Riepilogo della casa" });
  const piu = h("button", { type: "button", class: "cs-piu", "aria-label": "Azioni rapide", text: "⋯", onclick: () => { foglio = { tipo: "menu" }; disegnaFoglio(); } });
  const barra = h("div", { class: "cs-barra", hidden: true });   // pillole e «⋯» ci entrano solo con dati (disegnaBarra)
  const avviso = h("div", { class: "cs-err", role: "alert", hidden: true });
  const guardaBox = h("div", { class: "cs-guarda" });
  const navBox = h("div", { class: "cs-segwrap" });
  const corpo = h("div", { class: "cs-corpo" });
  const livello = h("div", { class: "cs-livello" });
  svuota(contenitore);
  [testa, barra, avviso, guardaBox, navBox, corpo, livello].forEach((n) => { if (n) radice.appendChild(n); });
  contenitore.appendChild(radice);

  function mostraErrore(m) { errore = m || ""; avviso.hidden = !errore; avviso.textContent = errore; }

  /* Selettore stanze: chip bassi, scorrevoli. */
  let bottoniNav = [];
  function costruisciNav() {
    svuota(navBox); bottoniNav = [];
    const stanze = stanzeDati();
    if (stanze.length < 2) { navBox.hidden = true; return; }
    navBox.hidden = false;
    const striscia = h("div", { class: "cs-seg", role: "tablist", "aria-label": "Stanze" });
    const voci = [{ nome: "Tutte", k: null }].concat(stanze.map((s) => ({ nome: s.nome, k: s.nome })));
    for (const v of voci) {
      const b = h("button", { type: "button", class: "cs-segb", role: "tab", text: v.nome, "aria-label": v.k === null ? "Tutte le stanze" : "Stanza " + v.nome,
        onclick: () => { filtro = v.k; aggiornaNav(); render(); } });
      b.__k = v.k; bottoniNav.push(b); striscia.appendChild(b);
    }
    navBox.appendChild(striscia); aggiornaNav();
  }
  function aggiornaNav() {
    if (filtro !== null && !stanzeDati().some((s) => s.nome === filtro)) filtro = null;
    for (const b of bottoniNav) { const on = b.__k === filtro; b.classList.toggle("on", on); b.setAttribute("aria-selected", on ? "true" : "false"); }
  }

  function descrizione(e) {
    const t = tipoDi(e), s = testoStato(e), c = comandoTocco(e);
    let a = NOMI_TIPO[t] + " " + e.nome + ", " + s + ".";
    if (e.sensibile && c) a += " Richiede conferma: " + ETICHETTE_CMD[c].toLowerCase() + ".";
    else if (c) a += " Tocca per " + ETICHETTE_CMD[c].toLowerCase() + ".";
    else if (t === "clima") a += " Tocca per regolare.";
    if (regolazione(e)) a += " Tieni premuto per regolare.";
    return a;
  }
  const timerStep = new Map();        // id -> timer del +/- del clima (invio dopo una breve pausa)
  const valStep = new Map();          // id -> valore in attesa
  const plurale = (n, uno, molti) => n + " " + (n === 1 ? uno : molti);

  /* ---- Sensori = DATI, mai pulsanti: legati alla stanza o al dispositivo a cui appartengono ---- */
  const PAROLE_VUOTE = new Set(["sensore", "sensori", "temperatura", "umidita", "batteria", "consumo", "consumi", "potenza", "energia", "finestra", "porta", "contatto", "stato", "livello", "della", "dello", "delle", "del", "nel", "nella"]);
  const parole = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9]+/).filter((w) => (w.length >= 3 || w === "tv") && !PAROLE_VUOTE.has(w));
  const unitaDi = (e) => String(att(e).unita || att(e).unit_of_measurement || "");
  const classeDi = (e) => String(att(e).classe || att(e).device_class || "").toLowerCase();
  function genereDato(e) {
    const t = tipoDi(e), u = unitaDi(e), c = classeDi(e), n = String(e.nome || "").toLowerCase();
    if (t === "finestra") return "finestra";
    if (t === "porta") return "porta";
    if (c === "battery" || /batteria/.test(n)) return "batteria";
    if (c === "temperature" || /°c|celsius/i.test(u) || /temperatura/.test(n)) return "temperatura";
    if (c === "humidity" || /umidit/.test(n)) return "umidita";
    if (c === "power" || c === "energy" || /^(w|kw|kwh|wh)$/i.test(u) || /consum|potenza|energia/.test(n)) return "consumo";
    return "altro";
  }
  const ETICHETTA_DATO = { finestra: "Finestra", porta: "Porta", batteria: "Batteria", temperatura: "Temperatura", umidita: "Umidità", consumo: "Consumo" };
  const etichettaDato = (e, stanza, sulDispositivo) => {
    const g = genereDato(e);
    if (g === "temperatura" || g === "umidita") return ETICHETTA_DATO[g];
    if (g === "finestra" || g === "porta") return parole(e.nome).filter((w) => !parole(stanza).includes(w)).length ? e.nome : ETICHETTA_DATO[g];
    return sulDispositivo && ETICHETTA_DATO[g] ? ETICHETTA_DATO[g] : e.nome;
  };
  /* Divide le entita' di una stanza: dispositivi (con le loro misure), misure di stanza e misure senza padrone. */
  function misureDi(s) {
    const ent = s.entita || [], dispositivi = ent.filter((e) => !soloLettura(e)), misure = ent.filter(soloLettura);
    const perDisp = new Map(), stanza = [], libere = [];
    const nomiStanza = parole(s.nome);
    const aggiungi = (d, m) => { if (!perDisp.has(d.id)) perDisp.set(d.id, []); perDisp.get(d.id).push(m); };
    const tapp = dispositivi.filter((e) => tipoDi(e) === "tapparella"), clima = dispositivi.filter((e) => tipoDi(e) === "clima");
    for (const m of misure) {
      const g = genereDato(m);
      if (g === "temperatura" || g === "umidita") { stanza.push(m); if (clima.length === 1) aggiungi(clima[0], m); continue; }
      const pm = parole(m.nome).filter((w) => !nomiStanza.includes(w));
      let best = null, bs = 0;
      for (const d of dispositivi) { const c = parole(d.nome).filter((w) => pm.includes(w)).length; if (c > bs) { bs = c; best = d; } }
      if (best) { aggiungi(best, m); continue; }
      if ((g === "finestra" || g === "porta") && tapp.length === 1) { aggiungi(tapp[0], m); continue; }
      libere.push(m);
    }
    return { perDisp, stanza, libere };
  }
  /* «24,6° · 52%» per l'intestazione della stanza (temperatura del sensore, altrimenti quella del clima) */
  function metaStanza(s, md) {
    const t = md.stanza.find((m) => genereDato(m) === "temperatura"), u = md.stanza.find((m) => genereDato(m) === "umidita");
    let tv = t ? num(t.stato) : null;
    if (tv === null) { const c = (s.entita || []).find((e) => tipoDi(e) === "clima" && tempAttuale(e) !== null); if (c) tv = tempAttuale(c); }
    const uv = u ? num(u.stato) : null;
    const p = []; if (tv !== null) p.push(fmt(tv) + "°"); if (uv !== null) p.push(Math.round(uv) + "%");
    return { testo: p.join(" · "), aria: (tv !== null ? "Temperatura " + fmt(tv) + " gradi" : "") + (tv !== null && uv !== null ? ", " : "") + (uv !== null ? "umidità " + Math.round(uv) + "%" : "") };
  }
  const rigaDato = (m, stanzaNome, sulDispositivo) => {
    const l = etichettaDato(m, stanzaNome, sulDispositivo), v = testoStato(m), g = genereDato(m);
    const aperto = (g === "finestra" || g === "porta") && attiva(m);
    return h("div", { class: "cs-dato" + (aperto ? " att" : ""), role: "group", "aria-label": l + ": " + v }, h("span", { class: "cs-d-l", text: l }), h("span", { class: "cs-d-v", text: v }));
  };

  /* ---- Intestazione: UNA riga di pillole ---- */
  function riepilogoCasa() {
    const tutte = []; for (const s of stanzeDati()) tutte.push(...(s.entita || []));
    const luci = tutte.filter((e) => tipoDi(e) === "luce" && !soloLettura(e)), lAcc = luci.filter(attiva).length;
    const fin = tutte.filter((e) => tipoDi(e) === "finestra" && attiva(e)).length;
    const temps = tutte.map((e) => (tipoDi(e) === "clima" ? tempAttuale(e) : (genereDato(e) === "temperatura" && soloLettura(e) ? num(e.stato) : null))).filter((v) => v !== null && v !== undefined);
    const voci = [];
    if (luci.length) voci.push({ t: lAcc ? plurale(lAcc, "luce accesa", "luci accese") : "luci spente", on: lAcc > 0 });
    if (fin) voci.push({ t: plurale(fin, "finestra aperta", "finestre aperte"), warn: true });
    if (temps.length) voci.push({ t: fmt(temps.reduce((x, y) => x + y, 0) / temps.length) + "°" });
    const chi = dati && Array.isArray(dati.in_casa) ? dati.in_casa : null;
    if (chi) voci.push({ t: chi.length ? chi.slice(0, 2).join(", ") + (chi.length > 2 ? "…" : "") + " in casa" : "nessuno in casa", on: chi.length > 0 });
    return voci;
  }
  const bersagli = (tipo, cmd) => {
    const out = []; for (const s of stanzeDati()) for (const e of s.entita || []) {
      if (tipoDi(e) !== tipo || soloLettura(e) || e.sensibile) continue;
      if ((cmd === "spegni" || cmd === "chiudi") && attiva(e)) out.push(e.id);
    }
    return out;
  };
  function disegnaBarra() {
    svuota(pille); svuota(barra);
    if (!dati || !stanzeDati().length) { barra.hidden = true; return; }
    barra.hidden = false; barra.appendChild(pille); barra.appendChild(piu);
    for (const x of riepilogoCasa()) pille.appendChild(h("span", { class: "cs-pill" + (x.on ? " on" : "") + (x.warn ? " warn" : ""), text: x.t }));
  }

  /* ---- Tessera ---- */
  function tessera(e, misure) {
    const t = tipoDi(e), on = attiva(e), sola = soloLettura(e);
    const apertaF = (misure || []).some((m) => (tipoDi(m) === "finestra" || tipoDi(m) === "porta") && attiva(m));
    const cls = "cs-tess" + (on ? " on" : "") + (sola ? " lettura" : "") + (occupati.has(e.id) ? " occ" : "");
    const pos = posizione(e);
    const fill = t === "tapparella" && !sola ? h("span", { class: "cs-fill", "aria-hidden": "true", style: "height:" + Math.max(0, Math.min(100, pos !== null ? pos : (on ? 100 : 0))) + "%" }) : null;
    const dot = apertaF ? h("span", { class: "cs-dot", role: "img", "aria-label": "Finestra aperta" }) : null;
    const ico = h("span", { class: "cs-t-ico" }, icona(t));
    const testi = h("span", { class: "cs-t-testi" }, h("span", { class: "cs-nome", text: e.nome }), h("span", { class: "cs-stato", text: testoStato(e) }));
    if (sola) return h("div", { class: cls, role: "group", "aria-label": NOMI_TIPO[t] + " " + e.nome + ", " + testoStato(e) }, h("span", { class: "cs-t-main" }, ico, testi));
    const reg = regolazione(e), cmd = comandoTocco(e);
    const haDettagli = !e.sensibile && !!(reg || (misure && misure.length));
    const azione = () => {
      const x = trova(e.id); if (!x || occupati.has(x.id)) return;
      if (!cmd) { if (regolazione(x)) apriDettagli(x.id); return; }
      if (x.sensibile) apriConferma(x.id, comandoTocco(x)); else esegui(x.id, comandoTocco(x));
    };
    const main = h("button", { type: "button", class: "cs-t-main", "aria-label": descrizione(e), "aria-pressed": cmd ? (on ? "true" : "false") : null }, ico, testi);
    let tm = null, lungo = false;
    const ferma = () => { if (tm) { clearTimeout(tm); tm = null; } };
    main.addEventListener("pointerdown", () => { lungo = false; ferma(); if (haDettagli) tm = setTimeout(() => { tm = null; lungo = true; apriDettagli(e.id); }, 500); });
    ["pointerup", "pointercancel", "pointerleave"].forEach((n) => main.addEventListener(n, ferma));
    main.addEventListener("contextmenu", (ev) => { if (ev && ev.preventDefault) ev.preventDefault(); });
    main.addEventListener("click", () => { if (lungo) { lungo = false; return; } azione(); });
    const freccia = haDettagli ? h("button", { type: "button", class: "cs-t-piu", "aria-label": "Dettagli di " + e.nome, text: "›", onclick: () => apriDettagli(e.id) }) : null;
    return h("div", { class: cls }, fill, main, dot, freccia);
  }

  function render() {
    svuota(corpo);
    const stanze = stanzeDati().filter((s) => (s.entita || []).length && (filtro === null || s.nome === filtro));
    for (const s of stanze) {
      const md = misureDi(s), meta = metaStanza(s, md);
      const disp = (s.entita || []).filter((e) => !soloLettura(e));
      const testaS = h("div", { class: "cs-sez-testa" }, h("h2", { class: "cs-stanza", text: s.nome }),
        meta.testo ? h("span", { class: "cs-meta", role: "group", "aria-label": meta.aria, text: meta.testo }) : null,
        md.libere.length ? h("button", { type: "button", class: "cs-sez-piu", "aria-label": "Misure di " + s.nome + " (" + md.libere.length + ")", text: "⋯", onclick: () => { foglio = { tipo: "misure", stanza: s.nome }; disegnaFoglio(); } }) : null);
      corpo.appendChild(h("section", { class: "cs-sez", "aria-label": s.nome }, testaS,
        disp.length ? h("div", { class: "cs-griglia" }, ...disp.map((e) => tessera(e, md.perDisp.get(e.id)))) : null));
    }
    disegnaBarra(); disegnaFoglio();
  }

  function vuoto() {
    svuota(corpo); navBox.hidden = true; svuota(barra); barra.hidden = true;
    corpo.appendChild(h("div", { class: "cs-vuoto", role: "status" },
      h("div", { class: "cs-vuoto-ico" }, icona("luce")),
      h("p", { class: "cs-vuoto-t", text: "Nessun dispositivo in Casa" }),
      h("p", { class: "cs-vuoto-s", text: "Abilita le entità da mostrare in Impostazioni › Casa, poi riprova." }),
      h("button", { type: "button", class: "cs-btn", text: "Riprova", onclick: () => { dati = null; ricarica(); } })));
  }

  /* ---- Da guardare: proposte dei controlli (regole, frigo, clima). Le approvi o le ignori tu, con la stessa conferma del Centro di Lio. ---- */
  async function caricaGuarda() {
    let voci = [];
    try { const r = await call("controlli_elenco"); voci = (r && Array.isArray(r.voci)) ? r.voci : []; } catch (e) { voci = []; }
    svuota(guardaBox);
    if (!voci.length) { guardaBox.hidden = true; return; }
    guardaBox.hidden = false;
    guardaBox.appendChild(h("h2", { class: "cs-stanza", text: "Da guardare" }));
    /* Il Centro di Lio e' l'unico posto dove si approva: qui solo il contatore, che lo apre. */
    if (opz && opz.apriCentro) {
      guardaBox.appendChild(h("div", { class: "cs-guarda-c" },
        h("div", { class: "cs-guarda-t", text: voci.length + (voci.length === 1 ? " proposta per la casa" : " proposte per la casa") }),
        h("div", { class: "cs-guarda-s", text: voci[0].titolo + (voci.length > 1 ? " e altre" : "") }),
        h("div", { class: "cs-guarda-b" },
          h("button", { type: "button", class: "cs-btn", text: "Apri il Centro di Lio", onclick: () => opz.apriCentro() }))));
      return;
    }
    for (const v of voci) {
      const decidi = async (cmd, btn) => {
        if (opz && opz.approva && opz.ignora) { await (cmd === "controlli_approva" ? opz.approva(v, cmd, btn, caricaGuarda) : opz.ignora(v, cmd, btn, caricaGuarda)); return; }
        try { await call(cmd, { id: v.id, conferma: true }); } catch (e) { mostraErrore("Non riesco adesso."); } caricaGuarda();
      };
      guardaBox.appendChild(h("div", { class: "cs-guarda-c" },
        h("div", { class: "cs-guarda-t", text: v.titolo }),
        h("div", { class: "cs-guarda-s", text: v.motivo + (v.nota ? " Suggerimento: " + v.nota + "." : "") }),
        h("div", { class: "cs-guarda-b" },
          h("button", { type: "button", class: "cs-btn", text: "Approva", onclick: (ev) => decidi("controlli_approva", ev.currentTarget) }),
          h("button", { type: "button", class: "cs-btn cs-btn-sec", text: "Ignora", onclick: (ev) => decidi("controlli_rifiuta", ev.currentTarget) }))));
    }
  }

  /* ---- Comandi con aggiornamento ottimistico ---- */
  async function esegui(id, cmd, valore, conferma) {
    const e = trova(id); if (!e || occupati.has(id)) return;
    const prima = { stato: e.stato, attrs: Object.assign({}, e.attrs || {}) };
    const o = effetto(e, cmd, valore);
    e.stato = o.stato; e.attrs = Object.assign({}, prima.attrs, o.attrs);
    occupati.add(id); mostraErrore(""); render();
    try {
      const args = { id, comando: cmd };
      if (valore !== undefined) args.valore = valore;
      if (conferma) args.conferma = true;
      const r = await call("casa_comando", args);
      if (r && (r.ok === false || r.errore)) throw new Error(String(r.errore || r.testo || "Comando non riuscito"));
      if (r && typeof r === "object") {
        if (r.stato !== undefined && r.stato !== null) e.stato = r.stato;
        if (r.attrs && typeof r.attrs === "object") e.attrs = Object.assign({}, prima.attrs, r.attrs);
      }
    } catch (err) {
      e.stato = prima.stato; e.attrs = prima.attrs;
      mostraErrore("Non riuscito: " + e.nome + (err && err.message ? " — " + err.message : "."));
    }
    occupati.delete(id); render();
  }

  /* ---- Fogli dal basso ---- */
  function chiudiFoglio() { foglio = null; disegnaFoglio(); }
  function apriDettagli(id) { foglio = { id, tipo: "dettagli" }; disegnaFoglio(); }
  function apriConferma(id, cmd) { foglio = { id, tipo: "conferma", cmd }; disegnaFoglio(); }

  const pintaRange = (inp, reg) => { if (inp.style && inp.style.setProperty) { const p = reg.max > reg.min ? ((num(inp.value) - reg.min) / (reg.max - reg.min)) * 100 : 0; inp.style.setProperty("--p", Math.max(0, Math.min(100, p)) + "%"); } };
  const chiudi = () => h("button", { type: "button", class: "cs-f-x", "aria-label": "Chiudi", text: "✕", onclick: chiudiFoglio });
  const montaFoglio = (corpoF, etichetta, primo) => {
    const f = h("div", { class: "cs-foglio", role: "dialog", "aria-modal": "true", "aria-label": etichetta }, h("div", { class: "cs-maniglia" }), ...corpoF);
    livello.appendChild(h("div", { class: "cs-vela", onclick: chiudiFoglio })); livello.appendChild(f);
    if (primo && primo.focus) primo.focus();
  };
  const intestazioneF = (ico, on, nome, stato) => h("div", { class: "cs-f-testa" },
    h("span", { class: "cs-f-ico" + (on ? " on" : "") }, ico), h("div", { class: "cs-f-tt" }, h("div", { class: "cs-f-nome", text: nome }), stato ? h("div", { class: "cs-f-stato", text: stato }) : null), chiudi());

  function disegnaFoglio() {
    svuota(livello);
    if (!foglio) return;
    if (foglio.tipo === "massa") { disegnaFoglioMassa(); return; }
    if (foglio.tipo === "menu") { disegnaFoglioMenu(); return; }
    if (foglio.tipo === "misure") { disegnaFoglioMisure(); return; }
    if (foglio.tipo === "vista") { disegnaFoglioVista(); return; }
    const e = trova(foglio.id); if (!e) { foglio = null; return; }
    const t = tipoDi(e), on = attiva(e), stato = testoStato(e);
    const testa = intestazioneF(icona(t), on, e.nome, stato);
    if (foglio.tipo === "conferma") {
      const cmd = foglio.cmd;
      const ok = h("button", { type: "button", class: "cs-btn", text: "Conferma", "aria-label": "Conferma: " + ETICHETTE_CMD[cmd].toLowerCase() + " " + e.nome, onclick: () => { chiudiFoglio(); esegui(e.id, cmd, undefined, true); } });
      montaFoglio([testa, h("p", { class: "cs-f-testo", text: "Vuoi " + VERBI[cmd] + " «" + e.nome + "»? È un’azione che richiede conferma." }), ok, h("button", { type: "button", class: "cs-btn sec", text: "Annulla", onclick: chiudiFoglio })], e.nome, ok);
      return;
    }
    const reg = regolazione(e), cmd = comandoTocco(e), corpoF = [testa];
    let primo = null;
    if (t === "tapparella" && reg) {
      const lab = h("span", { class: "cs-f-val", text: stato });
      const inp = h("input", { type: "range", class: "cs-range cs-range-grande", min: reg.min, max: reg.max, step: reg.passo, "aria-label": "Posizione " + e.nome });
      inp.value = String(reg.valore); pintaRange(inp, reg);
      inp.addEventListener("input", () => { const v = num(inp.value); if (v !== null) { lab.textContent = testoPosizione(e, v); pintaRange(inp, reg); } });
      inp.addEventListener("change", () => { const v = num(inp.value); if (v !== null) esegui(e.id, "imposta", v); });   // si invia al rilascio, non a ogni pixel
      const pre = (testo, aria, fn) => h("button", { type: "button", class: "cs-preset", text: testo, "aria-label": aria, onclick: fn });
      corpoF.push(h("div", { class: "cs-f-riga" }, h("span", { class: "cs-f-et", text: "Altezza" }), lab), inp,
        h("div", { class: "cs-presets" }, pre("Chiusa", "Chiudi " + e.nome + " del tutto", () => esegui(e.id, "chiudi")), pre("50%", "Porta " + e.nome + " al 50%", () => esegui(e.id, "imposta", 50)), pre("Aperta", "Apri " + e.nome + " del tutto", () => esegui(e.id, "apri"))));
      primo = inp;
    } else if (t === "clima" && reg) {
      const cur = () => (valStep.has(e.id) ? valStep.get(e.id) : reg.valore);
      const val = h("span", { class: "cs-step-v", text: reg.testo(cur()) });
      const cambia = (d) => {
        const nv = Math.min(reg.max, Math.max(reg.min, Math.round((cur() + d) * 2) / 2));
        valStep.set(e.id, nv); val.textContent = reg.testo(nv);
        if (timerStep.has(e.id)) clearTimeout(timerStep.get(e.id));
        timerStep.set(e.id, setTimeout(() => { timerStep.delete(e.id); const v = valStep.get(e.id); valStep.delete(e.id); if (v !== undefined) esegui(e.id, "imposta", v); }, 700));
      };
      const meno = h("button", { type: "button", class: "cs-preset cs-step-b", text: "−", "aria-label": "Diminuisci la temperatura di " + e.nome, onclick: () => cambia(-0.5) });
      corpoF.push(h("div", { class: "cs-f-riga" }, h("span", { class: "cs-f-et", text: "Temperatura impostata" })),
        h("div", { class: "cs-step", role: "group", "aria-label": "Temperatura impostata " + e.nome }, meno, val, h("button", { type: "button", class: "cs-preset cs-step-b", text: "+", "aria-label": "Aumenta la temperatura di " + e.nome, onclick: () => cambia(0.5) })));
      primo = meno;
    } else if (reg) {
      const lab = h("span", { class: "cs-f-val", text: reg.testo(reg.valore) });
      const inp = h("input", { type: "range", class: "cs-range cs-range-grande", min: reg.min, max: reg.max, step: reg.passo, "aria-label": reg.etichetta });
      inp.value = String(reg.valore); pintaRange(inp, reg);
      inp.addEventListener("input", () => { const v = num(inp.value); if (v !== null) { lab.textContent = reg.testo(v); pintaRange(inp, reg); } });
      inp.addEventListener("change", () => { const v = num(inp.value); if (v !== null) esegui(e.id, "imposta", v); });
      corpoF.push(h("div", { class: "cs-f-riga" }, h("span", { class: "cs-f-et", text: reg.etichetta }), lab), inp);
      primo = inp;
    }
    if (cmd && t !== "tapparella") {
      const et = (ETICHETTA_FOGLIO[t] && ETICHETTA_FOGLIO[t][cmd]) || ETICHETTE_CMD[cmd];
      corpoF.push(h("button", { type: "button", class: "cs-btn sec", text: et, "aria-label": et + " " + e.nome, onclick: () => esegui(e.id, cmd) }));
    }
    const s = stanzaDi(e.id), misure = s ? (misureDi(s).perDisp.get(e.id) || []) : [];
    if (misure.length) corpoF.push(h("div", { class: "cs-dati-lista", role: "group", "aria-label": "Misure di " + e.nome }, ...misure.map((m) => rigaDato(m, s.nome, true))));
    corpoF.push(h("button", { type: "button", class: "cs-btn sec", text: "Nascondi da Casa", "aria-label": "Nascondi " + e.nome + " da Casa",
      onclick: async () => { chiudiFoglio(); await impostaVista(e.id, false); } }));
    montaFoglio(corpoF, e.nome, primo);
  }

  /* Vista: cosa si vede in Casa. Le nascoste restano attive per notifiche e controlli; qui l'utente sceglie. */
  async function impostaVista(id, mostra) {
    mostraErrore("");
    try { await call("casa_vista_imposta", { id, mostra, conferma: true }); }
    catch (err) { mostraErrore("Non riesco a cambiare la vista adesso."); return false; }
    await ricarica(); return true;
  }

  async function disegnaFoglioVista() {
    const testaV = h("div", { class: "cs-f-testa" }, h("div", { class: "cs-f-tt" }, h("div", { class: "cs-f-nome", text: "Gestisci vista" }), h("div", { class: "cs-f-stato", text: "Nascosti da Casa, ancora attivi per notifiche e controlli" })), chiudi());
    const lista = h("div", { class: "cs-dati-lista", role: "group", "aria-label": "Elementi nascosti" });
    montaFoglio([testaV, lista], "Gestisci vista", null);
    lista.appendChild(h("p", { class: "cs-msg", role: "status", text: "Caricamento…" }));
    let r = null;
    try { r = await call("casa_vista"); } catch (err) { r = null; }
    if (!foglio || foglio.tipo !== "vista") return;
    svuota(lista);
    const nas = r && Array.isArray(r.nascoste) ? r.nascoste : null;
    if (!nas) { lista.appendChild(h("p", { class: "cs-msg", role: "alert", text: "Non riesco a leggere l’elenco adesso." })); return; }
    if (!nas.length) { lista.appendChild(h("p", { class: "cs-msg", role: "status", text: "Niente di nascosto: Casa mostra già tutto ciò che serve." })); return; }
    for (const n of nas) {
      const inp = h("input", { type: "checkbox", class: "cs-sw", "aria-label": "Mostra in Casa: " + n.nome });
      inp.checked = false;
      inp.addEventListener("change", async () => {
        inp.disabled = true;
        const ok = await impostaVista(n.id, inp.checked);
        if (!ok) { inp.checked = !inp.checked; inp.disabled = false; return; }
        if (foglio && foglio.tipo === "vista") disegnaFoglioVistaDi();
      });
      lista.appendChild(h("label", { class: "cs-vista-riga" }, h("span", { class: "cs-d-l", text: n.nome + (n.stanza ? " · " + n.stanza : "") }), h("span", { class: "cs-d-v" }, h("span", { text: "Mostra in Casa" }), inp)));
    }
  }
  function disegnaFoglioVistaDi() { disegnaFoglio(); }

  function disegnaFoglioMenu() {
    const voci = [["luce", "spegni", "Spegni tutte le luci"], ["tapparella", "chiudi", "Chiudi tutte le tapparelle"]];
    const righe = voci.map(([tipo, cmd, et]) => { const ids = bersagli(tipo, cmd);
      return h("button", { type: "button", class: "cs-f-voce", disabled: ids.length ? null : true, "aria-label": et + (ids.length ? " (" + ids.length + ")" : ": niente da fare"),
        onclick: () => { foglio = { tipo: "massa", ids, cmd, nomeTipo: tipo }; disegnaFoglio(); } },
        h("span", { text: et }), h("span", { class: "cs-f-n", text: ids.length ? String(ids.length) : "—" })); });
    const nn = dati && Number(dati.nascoste) > 0 ? Number(dati.nascoste) : 0;
    const vista = h("button", { type: "button", class: "cs-f-voce", "aria-label": "Gestisci vista" + (nn ? " (" + nn + " nascosti)" : ""),
      onclick: () => { foglio = { tipo: "vista" }; disegnaFoglio(); } }, h("span", { text: "Gestisci vista" }), h("span", { class: "cs-f-n", text: nn ? String(nn) : "" }));
    montaFoglio([h("div", { class: "cs-f-testa" }, h("div", { class: "cs-f-tt" }, h("div", { class: "cs-f-nome", text: "Azioni rapide" })), chiudi()), ...righe, vista], "Azioni rapide", righe.find((r) => !r.disabled));
  }

  function disegnaFoglioMisure() {
    const s = stanzeDati().find((x) => x.nome === foglio.stanza); if (!s) { foglio = null; return; }
    const md = misureDi(s);
    montaFoglio([h("div", { class: "cs-f-testa" }, h("div", { class: "cs-f-tt" }, h("div", { class: "cs-f-nome", text: "Misure · " + s.nome })), chiudi()),
      h("div", { class: "cs-dati-lista", role: "group", "aria-label": "Misure di " + s.nome }, ...md.libere.map((m) => rigaDato(m, s.nome, false)))], "Misure di " + s.nome, null);
  }

  function disegnaFoglioMassa() {
    const { ids, cmd, nomeTipo } = foglio;
    const nome = nomeTipo === "luce" ? (ids.length === 1 ? "luce" : "luci") : (ids.length === 1 ? "tapparella" : "tapparelle");
    const q = (cmd === "spegni" ? "Spegnere " : "Chiudere ") + (ids.length === 1 ? "1 " : ids.length + " ") + nome + "?";
    const conf = h("button", { type: "button", class: "cs-btn", text: "Conferma", "aria-label": "Conferma: " + q,
      onclick: async () => { const lista = ids.slice(); chiudiFoglio(); for (const id of lista) await esegui(id, cmd); } });
    montaFoglio([h("p", { class: "cs-f-testo", text: q }), conf, h("button", { type: "button", class: "cs-btn sec", text: "Annulla", onclick: chiudiFoglio })], q, conf);
  }

  /* ---- Caricamento ---- */
  async function ricarica() {
    mostraErrore("");
    if (!dati) { svuota(corpo); corpo.appendChild(h("p", { class: "cs-msg", role: "status", text: "Caricamento…" })); }
    try {
      const r = await call("casa_home");
      dati = r && typeof r === "object" ? r : { vuota: true, stanze: [] };
      NOTTE = vero(dati.notte);
      if (!Array.isArray(dati.stanze)) dati.stanze = [];
      if (opz.salvaCopia && !dati.vuota) { try { opz.salvaCopia(dati); } catch (e) { /* ignora */ } }
    } catch (err) {
      if (!dati) {
        svuota(corpo);
        corpo.appendChild(h("div", { class: "cs-vuoto" }, h("p", { class: "cs-vuoto-t", role: "alert", text: "Casa non raggiungibile" }),
          h("p", { class: "cs-vuoto-s", text: "Controlla la connessione e riprova." }),
          h("button", { type: "button", class: "cs-btn", text: "Riprova", onclick: ricarica })));
      } else mostraErrore("Aggiornamento non riuscito.");
      return;
    }
    if (dati.vuota || !dati.stanze.some((s) => (s.entita || []).length)) { vuoto(); return; }
    costruisciNav(); render();
  }
  /* ultimo stato noto (da una copia locale recente): si vede subito, poi ricarica() porta quello fresco */
  if (opz.copia && typeof opz.copia === "object" && Array.isArray(opz.copia.stanze) && opz.copia.stanze.some((s) => (s.entita || []).length)) {
    dati = opz.copia; costruisciNav(); render();
  }
  ricarica();
  caricaGuarda();
  return { ricarica, chiudiFoglio };
}

/* ---- Stili ---------------------------------------------------------------------------------- */
export const CSS_CASA = `
.cs-guarda{margin:8px 0 12px}.cs-guarda-c{background:var(--card);border-radius:16px;padding:12px 14px;margin:8px 0}
.cs-guarda-t{font-weight:600}.cs-guarda-s{font-size:14px;opacity:.75;margin:4px 0 10px}.cs-guarda-b{display:flex;gap:8px}
.cs-btn-sec{background:transparent;color:var(--accent)}
.cs{padding:0 16px 24px;color:var(--text);position:relative;-webkit-user-select:none;user-select:none}
.cs *{box-sizing:border-box}
.cs-corpo{padding-bottom:88px}
.cs-titolo{margin:0;padding:8px 0 2px;font-size:calc(34px * var(--ts,1));line-height:1.15;font-weight:800;letter-spacing:-.025em}
.cs-err{margin:8px 0;padding:10px 12px;border-radius:12px;background:color-mix(in srgb,var(--danger-fg) 14%,var(--card));color:var(--danger-fg);font-size:calc(14px * var(--ts,1))}
.cs-barra{display:flex;align-items:center;gap:6px;margin:4px 0 2px}
.cs-pille{display:flex;flex:1;min-width:0;flex-wrap:nowrap;gap:6px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.cs-pille::-webkit-scrollbar{display:none}
.cs-pille{-webkit-mask-image:linear-gradient(to right,black calc(100% - 18px),transparent);mask-image:linear-gradient(to right,black calc(100% - 18px),transparent)}
.cs-pill{flex:0 0 auto;padding:5px 10px;border-radius:12px;background:var(--card);color:var(--sub);font-size:calc(13px * var(--ts,1));font-weight:600;line-height:1.2;white-space:nowrap}
.cs-pill.on{background:var(--tint-bg);color:var(--tint-fg)}
.cs-pill.warn{background:var(--warn-bg);color:var(--warn-fg)}
.cs-piu,.cs-sez-piu{flex:0 0 auto;width:44px;height:44px;border:0;border-radius:22px;background:transparent;color:var(--accent);font:inherit;font-size:calc(24px * var(--ts,1));font-weight:700;line-height:1;-webkit-tap-highlight-color:transparent}
.cs-segwrap{overflow-x:auto;overflow-y:hidden;padding:4px 16px;margin:2px -16px 0;-webkit-overflow-scrolling:touch;scrollbar-width:none}
.cs-segwrap::-webkit-scrollbar{display:none}
.cs-seg{display:inline-flex;flex-wrap:nowrap;gap:6px;min-width:min-content}
.cs-segb{position:relative;flex:0 0 auto;height:30px;padding:0 13px;border:0;border-radius:15px;background:color-mix(in srgb,var(--sub) 16%,var(--bg));color:var(--text);font:inherit;font-size:calc(13px * var(--ts,1));font-weight:500;line-height:30px;white-space:nowrap;-webkit-tap-highlight-color:transparent}
.cs-segb::before{content:"";position:absolute;left:0;right:0;top:-7px;bottom:-7px}
.cs-segb.on{background:var(--accent);color:var(--card);font-weight:600}
.cs-sez{margin:12px 0 0}
.cs-sez-testa{display:flex;align-items:center;gap:8px;min-height:32px;padding:0 2px 4px}
.cs-stanza{margin:0;flex:1;min-width:0;font-size:calc(19px * var(--ts,1));font-weight:700;letter-spacing:-.01em}
.cs-meta{flex:0 0 auto;font-size:calc(13px * var(--ts,1));color:var(--sub);font-weight:500}
.cs-sez-piu{margin:-6px -8px -6px -4px}
.cs-griglia{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.cs-tess{position:relative;min-height:84px;overflow:hidden;border-radius:18px;background:color-mix(in srgb,var(--card) 55%,var(--bg));color:var(--sub)}
.cs-tess.on{background:var(--card);color:var(--text);box-shadow:0 0 0 .5px var(--sep)}
.cs-tess.occ{opacity:.65}
.cs-fill{position:absolute;left:0;right:0;bottom:0;background:var(--tint-bg);transition:height .2s}
.cs-tess button{margin:0;font:inherit;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none}
.cs-t-main{position:relative;z-index:1;display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;gap:6px;width:100%;min-height:84px;padding:11px 12px;border:0;background:transparent;color:inherit;text-align:left}
.cs-t-ico{display:inline-flex;color:var(--sub)}
.cs-t-ico svg{width:26px;height:26px}
.cs-tess.on .cs-t-ico{color:var(--accent)}
.cs-t-testi{display:flex;flex-direction:column;gap:1px;min-width:0;width:100%}
.cs-nome{font-size:calc(14px * var(--ts,1));font-weight:600;line-height:1.25;color:var(--text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cs-stato{font-size:calc(12px * var(--ts,1));color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cs-tess.on .cs-stato{color:var(--tint-fg)}
.cs-t-piu{position:absolute;top:0;right:0;z-index:2;width:44px;height:44px;border:0;background:transparent;color:var(--sub);font-size:calc(24px * var(--ts,1));line-height:1}
.cs-dot{position:absolute;z-index:2;top:17px;right:36px;width:9px;height:9px;border-radius:50%;background:var(--warn-fg)}
.cs-vuoto{text-align:center;padding:48px 16px}
.cs-vuoto-ico{display:inline-flex;color:var(--accent);margin-bottom:8px}
.cs-vuoto-t{margin:0 0 6px;font-size:calc(18px * var(--ts,1));font-weight:700}
.cs-vuoto-s,.cs-msg{margin:0 0 16px;color:var(--sub);font-size:calc(15px * var(--ts,1))}
.cs-msg{text-align:center;padding:48px 16px}
.cs-btn{display:block;width:100%;min-height:48px;margin:8px 0 0;border:0;border-radius:14px;background:var(--accent);color:var(--card);font:inherit;font-size:calc(16px * var(--ts,1));font-weight:700}
.cs-btn.sec{background:var(--tint-bg);color:var(--tint-fg)}
.cs-vuoto .cs-btn{display:inline-block;width:auto;padding:0 22px}
.cs-vela{position:fixed;inset:0;background:color-mix(in srgb,var(--bg) 65%,transparent);z-index:20}
.cs-foglio{position:fixed;left:0;right:0;bottom:0;z-index:21;max-height:88vh;overflow-y:auto;padding:8px 20px calc(20px + env(safe-area-inset-bottom,0px));border-radius:22px 22px 0 0;background:var(--card);color:var(--text);max-width:560px;margin:0 auto;box-shadow:0 0 0 .5px var(--sep),0 -8px 30px color-mix(in srgb,var(--text) 18%,transparent)}
.cs-maniglia{width:40px;height:5px;border-radius:3px;background:var(--sep);margin:0 auto 10px}
.cs-f-testa{display:flex;align-items:center;gap:12px;margin-bottom:10px}
.cs-f-ico{display:inline-flex;align-items:center;justify-content:center;flex:0 0 48px;width:48px;height:48px;border-radius:14px;background:color-mix(in srgb,var(--sub) 16%,var(--bg));color:var(--sub)}
.cs-f-ico.on{background:var(--tint-bg);color:var(--accent)}
.cs-f-tt{flex:1;min-width:0}
.cs-f-nome{font-size:calc(18px * var(--ts,1));font-weight:700}
.cs-f-stato{font-size:calc(14px * var(--ts,1));color:var(--sub)}
.cs-f-x{flex:0 0 auto;width:44px;height:44px;margin:0 -8px 0 0;border:0;border-radius:22px;background:transparent;color:var(--sub);font:inherit;font-size:calc(18px * var(--ts,1))}
.cs-f-testo{margin:4px 0 8px;font-size:calc(16px * var(--ts,1));line-height:1.4}
.cs-f-riga{display:flex;justify-content:space-between;align-items:baseline;margin:8px 0 2px;font-size:calc(15px * var(--ts,1))}
.cs-f-et{color:var(--sub)}
.cs-f-val{font-weight:700}
.cs-vista-riga{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:44px;padding:8px 2px;border-bottom:.5px solid var(--sep);font-size:calc(15px * var(--ts,1))}.cs-vista-riga .cs-d-l{flex:1;min-width:0}.cs-vista-riga .cs-d-v{white-space:nowrap;font-size:calc(13px * var(--ts,1));flex:none;display:flex;align-items:center;gap:8px;color:var(--sub)}.cs-sw{width:44px;height:26px;accent-color:var(--accent)}
.cs-f-voce{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:52px;padding:0 4px;border:0;border-top:.5px solid var(--sep);background:transparent;color:var(--text);font:inherit;font-size:calc(16px * var(--ts,1));text-align:left}
.cs-f-voce:disabled{color:var(--sub);opacity:.6}
.cs-f-n{color:var(--sub);font-size:calc(14px * var(--ts,1))}
.cs-range{display:block;width:100%;height:44px;margin:0 0 6px;accent-color:var(--accent)}
.cs-range-grande{-webkit-appearance:none;appearance:none;height:52px;background:transparent;margin:2px 0 8px}
.cs-range-grande::-webkit-slider-runnable-track{height:18px;border-radius:9px;background:linear-gradient(to right,var(--accent) var(--p,50%),var(--field) var(--p,50%))}
.cs-range-grande::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:34px;height:34px;margin-top:-8px;border-radius:50%;border:0;background:var(--card);box-shadow:0 0 0 1px var(--sep),0 2px 6px color-mix(in srgb,var(--text) 30%,transparent)}
.cs-range-grande::-moz-range-track{height:18px;border-radius:9px;background:var(--field)}
.cs-range-grande::-moz-range-progress{height:18px;border-radius:9px;background:var(--accent)}
.cs-range-grande::-moz-range-thumb{width:34px;height:34px;border-radius:50%;border:0;background:var(--card);box-shadow:0 0 0 1px var(--sep)}
.cs-presets{display:flex;gap:8px;margin-top:4px}
.cs-preset{flex:1;min-height:48px;padding:0 12px;border:0;border-radius:14px;background:var(--tint-bg);color:var(--tint-fg);font:inherit;font-size:calc(15px * var(--ts,1));font-weight:600}
.cs-step{display:flex;align-items:center;gap:8px}
.cs-step-v{flex:1;text-align:center;font-size:calc(22px * var(--ts,1));font-weight:700}
.cs-step-b{flex:0 0 64px;font-size:calc(26px * var(--ts,1));line-height:1}
.cs-dati-lista{margin-top:12px;border-top:.5px solid var(--sep)}
.cs-dato{display:flex;justify-content:space-between;align-items:baseline;gap:12px;min-height:40px;padding:10px 2px;border-bottom:.5px solid var(--sep);font-size:calc(15px * var(--ts,1));pointer-events:none}
.cs-d-l{color:var(--sub)}
.cs-d-v{font-weight:600;color:var(--text)}
.cs-dato.att .cs-d-v{color:var(--warn-fg)}
`;
