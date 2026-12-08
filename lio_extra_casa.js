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

/* ---- Schermata ------------------------------------------------------------------------------ */
export function disegnaCasa(h, contenitore, call, opz) {
  opz = opz || {};
  let dati = null, filtro = null, errore = "", foglio = null; // foglio: {id, tipo:"regola"|"conferma", cmd}
  const occupati = new Set();
  const svuota = (n) => { while (n.firstChild) n.removeChild(n.firstChild); };
  const trova = (id) => { for (const s of (dati && dati.stanze) || []) for (const e of s.entita || []) if (e.id === id) return e; return null; };

  const radice = h("div", { class: "cs" });
  // dentro il pannello il titolo lo disegna l'intestazione standard (opz.senzaTitolo); da solo il modulo mostra il suo
  const testa = opz.senzaTitolo ? null : h("div", { class: "cs-testa" }, h("h1", { class: "cs-titolo", text: "Casa" }));
  const avviso = h("div", { class: "cs-err", role: "alert", hidden: true });
  const guardaBox = h("div", { class: "cs-guarda" });
  const riepBox = h("div", { class: "cs-riepbox", hidden: true });
  const navBox = h("div", { class: "cs-segwrap" });
  const corpo = h("div", { class: "cs-corpo" });
  const livello = h("div", { class: "cs-livello" });
  svuota(contenitore);
  [testa, avviso, riepBox, guardaBox, navBox, corpo, livello].forEach((n) => { if (n) radice.appendChild(n); });
  contenitore.appendChild(radice);

  function mostraErrore(m) { errore = m || ""; avviso.hidden = !errore; avviso.textContent = errore; }

  /* Selettore stanze: controllo segmentato iOS (una striscia, segmento attivo in rilievo). */
  let bottoniNav = [];
  function costruisciNav() {
    svuota(navBox); bottoniNav = [];
    const stanze = (dati && dati.stanze) || [];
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
    if (filtro !== null && !((dati && dati.stanze) || []).some((s) => s.nome === filtro)) filtro = null;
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

  /* ---- Gruppi, riepiloghi, stanze comprimibili --------------------------------------------- */
  const aperte = new Map();           // stanza -> true/false scelto dall'utente (vince sul default)
  const timerStep = new Map();        // id -> timer del +/- del clima (invio dopo una breve pausa)
  const valStep = new Map();          // id -> valore in attesa
  const attivita = (s) => (s.entita || []).filter((e) => !soloLettura(e) && attiva(e)).length;
  const stanzaAperta = (s, ordinate) => {
    if (aperte.has(s.nome)) return aperte.get(s.nome);
    if (filtro !== null || ordinate.length <= 3) return true;
    return ordinate.slice(0, 2).includes(s);   // le due stanze piu' attive restano aperte, le altre si aprono con un tocco
  };
  const plurale = (n, uno, molti) => n + " " + (n === 1 ? uno : molti);

  function riepilogoStanza(s) {
    const ent = s.entita || [], parti = [];
    const luci = ent.filter((e) => tipoDi(e) === "luce");
    if (luci.length) { const n = luci.filter(attiva).length; parti.push(n ? (n === 1 ? "1 luce accesa" : n + " luci accese") : "luci spente"); }
    const temp = ent.map((e) => (tipoDi(e) === "clima" ? tempAttuale(e) : (tipoDi(e) === "sensore" && /°c|celsius/i.test(String(att(e).unita || att(e).unit_of_measurement || "")) ? num(e.stato) : null))).find((v) => v !== null && v !== undefined);
    if (temp !== undefined && temp !== null) parti.push(fmt(temp) + "°C");
    const tap = ent.filter((e) => tipoDi(e) === "tapparella");
    if (tap.length) {
      const ap = tap.filter(attiva);
      if (!ap.length) parti.push(tap.length === 1 ? "tapparella chiusa" : "tapparelle chiuse");
      else { const ps = ap.map(posizione).filter((v) => v !== null); const m = ps.length ? Math.round(ps.reduce((x, y) => x + y, 0) / ps.length) : 100;
        parti.push((tap.length === 1 ? "tapparella aperta" : "tapparelle aperte") + (m < 100 ? " al " + m + "%" : "")); }
    }
    const fin = ent.filter((e) => tipoDi(e) === "finestra" && attiva(e)).length;
    if (fin) parti.push(plurale(fin, "finestra aperta", "finestre aperte"));
    return parti.join(" · ") || plurale(ent.length, "dispositivo", "dispositivi");
  }

  const GRUPPI = [["luce", "Luci"], ["tapparella", "Tapparelle"], ["clima", "Clima"], ["media", "Media"], ["presa", "Prese e ventilatori"], ["ventilatore", "Prese e ventilatori"],
    ["serratura", "Sicurezza e aperture"], ["allarme", "Sicurezza e aperture"], ["garage", "Sicurezza e aperture"], ["porta", "Sicurezza e aperture"], ["finestra", "Sicurezza e aperture"], ["sensore", "Misure"]];
  function gruppiDi(s) {
    const out = [];
    for (const [tipo, nome] of GRUPPI) {
      const es = (s.entita || []).filter((e) => tipoDi(e) === tipo && !soloLettura(e)); if (!es.length) continue;
      let g = out.find((x) => x.nome === nome); if (!g) { g = { nome, entita: [] }; out.push(g); }
      g.entita.push(...es);
    }
    return out;
  }

  /* ---- Sensori = DATI (etichetta + valore, niente pulsanti), legati alla stanza o al dispositivo a cui appartengono ---- */
  const PAROLE_VUOTE = new Set(["sensore", "sensori", "temperatura", "umidita", "batteria", "consumo", "consumi", "potenza", "energia", "finestra", "porta", "contatto", "stato", "livello", "della", "dello", "delle", "del", "nel", "nella"]);
  const parole = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !PAROLE_VUOTE.has(w));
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
  const ETICHETTA_DATO = { finestra: "Finestra", porta: "Porta", batteria: "Batteria", temperatura: "Temp.", umidita: "Umidità", consumo: "Consumo" };
  const etichettaDato = (e, stanza, sulDispositivo) => {
    const g = genereDato(e);
    if (g === "temperatura" || g === "umidita") return ETICHETTA_DATO[g];
    if (g === "finestra" || g === "porta") return parole(e.nome).filter((w) => !parole(stanza).includes(w)).length ? e.nome : ETICHETTA_DATO[g];
    return sulDispositivo && ETICHETTA_DATO[g] ? ETICHETTA_DATO[g] : e.nome;   // sul dispositivo basta «Batteria»; tra le Misure serve il nome intero
  };
  /* Divide le entita' di una stanza: dispositivi (con le loro misure) + misure di stanza + misure senza padrone. */
  function misureDi(s) {
    const ent = s.entita || [], dispositivi = ent.filter((e) => !soloLettura(e)), misure = ent.filter(soloLettura);
    const perDisp = new Map(), stanza = [], libere = [];
    const nomiStanza = parole(s.nome);
    const aggiungi = (d, m) => { if (!perDisp.has(d.id)) perDisp.set(d.id, []); perDisp.get(d.id).push(m); };
    const tapp = dispositivi.filter((e) => tipoDi(e) === "tapparella"), clima = dispositivi.filter((e) => tipoDi(e) === "clima");
    for (const m of misure) {
      const g = genereDato(m);
      if (g === "temperatura" || g === "umidita") { stanza.push(m); if (clima.length === 1) aggiungi(clima[0], m); continue; }
      // dispositivo con lo stesso nome (prefisso/parole in comune, tolto il nome della stanza)
      const pm = parole(m.nome).filter((w) => !nomiStanza.includes(w));
      let best = null, bs = 0;
      for (const d of dispositivi) { const c = parole(d.nome).filter((w) => pm.includes(w)).length; if (c > bs) { bs = c; best = d; } }
      if (best) { aggiungi(best, m); continue; }
      if ((g === "finestra" || g === "porta") && tapp.length === 1) { aggiungi(tapp[0], m); continue; }
      libere.push(m);
    }
    return { perDisp, stanza, libere };
  }
  function valoreDato(m) { const v = testoStato(m); return /^(Aperta|Rilevato)$/.test(v) ? v : v; }
  function chipDato(m, stanzaNome, sulDispositivo) {
    const l = etichettaDato(m, stanzaNome, sulDispositivo), v = valoreDato(m), g = genereDato(m);
    const aperto = (g === "finestra" || g === "porta") && attiva(m);
    return h("span", { class: "cs-dato" + (aperto ? " att" : ""), role: "group", "aria-label": l + ": " + v },
      h("span", { class: "cs-d-l", text: l }), h("span", { class: "cs-d-v", text: v }));
  }
  const misureAperte = new Set();

  function riepilogoCasa() {
    const tutte = []; for (const s of (dati && dati.stanze) || []) tutte.push(...(s.entita || []));
    const luci = tutte.filter((e) => tipoDi(e) === "luce"), lAcc = luci.filter(attiva).length;
    const fin = tutte.filter((e) => tipoDi(e) === "finestra" && attiva(e)).length;
    const temps = tutte.map((e) => (tipoDi(e) === "clima" ? tempAttuale(e) : (tipoDi(e) === "sensore" && /°c|celsius/i.test(String(att(e).unita || att(e).unit_of_measurement || "")) ? num(e.stato) : null))).filter((v) => v !== null && v !== undefined);
    const voci = [];
    if (luci.length) voci.push({ v: lAcc + "/" + luci.length, l: "luci accese", on: lAcc > 0 });
    if (tutte.some((e) => tipoDi(e) === "finestra")) voci.push({ v: String(fin), l: fin === 1 ? "finestra aperta" : "finestre aperte", on: fin > 0 });
    if (temps.length) voci.push({ v: fmt(temps.reduce((x, y) => x + y, 0) / temps.length) + "°", l: "temp. media", on: false });
    const chi = dati && Array.isArray(dati.in_casa) ? dati.in_casa : null;
    if (chi) voci.push({ v: chi.length ? String(chi.length) : "0", l: chi.length ? (chi.length === 1 ? "in casa: " + chi[0] : "in casa: " + chi.slice(0, 2).join(", ") + (chi.length > 2 ? "…" : "")) : "nessuno in casa", on: chi.length > 0 });
    return voci;
  }
  const bersagli = (tipo, cmd) => {
    const out = []; for (const s of (dati && dati.stanze) || []) for (const e of s.entita || []) {
      if (tipoDi(e) !== tipo || soloLettura(e) || e.sensibile) continue;
      if (cmd === "spegni" && attiva(e)) out.push(e.id);
      if (cmd === "chiudi" && attiva(e)) out.push(e.id);
    }
    return out;
  };
  function disegnaRiepilogo() {
    svuota(riepBox);
    if (!dati || !dati.stanze.length) { riepBox.hidden = true; return; }
    riepBox.hidden = false;
    const voci = riepilogoCasa();
    if (voci.length) riepBox.appendChild(h("div", { class: "cs-riep", role: "group", "aria-label": "Riepilogo della casa" },
      ...voci.map((x) => h("div", { class: "cs-stat" + (x.on ? " on" : "") }, h("div", { class: "cs-stat-v", text: x.v }), h("div", { class: "cs-stat-l", text: x.l })))));
    const azioni = [["luce", "spegni", "Spegni tutte le luci"], ["tapparella", "chiudi", "Chiudi tutte le tapparelle"]];
    const bs = azioni.map(([tipo, cmd, et]) => { const ids = bersagli(tipo, cmd);
      return h("button", { type: "button", class: "cs-rapido", text: et, disabled: ids.length ? null : true, "aria-label": et + (ids.length ? " (" + ids.length + ")" : ": niente da fare"),
        onclick: () => { foglio = { tipo: "massa", ids, cmd, nomeTipo: tipo }; disegnaFoglio(); } }); });
    riepBox.appendChild(h("div", { class: "cs-rapidi" }, ...bs));
  }

  /* ---- Una riga per dispositivo: tocco = azione, tapparelle/luci con cursore, clima con +/- ---- */
  function cursore(e, reg, etichetta) {
    const lab = h("span", { class: "cs-sl-val", text: reg.testo(reg.valore) });
    const inp = h("input", { type: "range", class: "cs-range", min: reg.min, max: reg.max, step: reg.passo, "aria-label": etichetta + " " + e.nome });
    inp.value = String(reg.valore);
    inp.addEventListener("input", () => { const v = num(inp.value); if (v !== null) lab.textContent = reg.testo(v); });
    inp.addEventListener("change", () => { const v = num(inp.value); if (v !== null) esegui(e.id, "imposta", v); });   // si invia al rilascio, non a ogni pixel
    return { lab, inp };
  }
  const mini = (testo, aria, fn) => h("button", { type: "button", class: "cs-mini", text: testo, "aria-label": aria, onclick: fn });

  function extra(e, statoEl) {
    const t = tipoDi(e), reg = regolazione(e);
    if (!reg || soloLettura(e) || e.sensibile) return null;
    if (t === "tapparella") {
      const { lab, inp } = cursore(e, reg, "Posizione");
      inp.addEventListener("input", () => { const v = num(inp.value); if (v !== null && statoEl) statoEl.textContent = v <= 0 ? "Chiusa" : v <= SOGLIA_CHIUSA ? "Chiusa (" + Math.round(v) + "%)" : v >= 100 ? "Aperta" : "Aperta " + Math.round(v) + "%"; });
      return h("div", { class: "cs-extra" },
        h("div", { class: "cs-sl" }, h("span", { class: "cs-sl-et", text: "Chiusa" }), inp, h("span", { class: "cs-sl-et", text: "Aperta" })),
        h("div", { class: "cs-mini-riga" }, mini("Chiudi", "Chiudi " + e.nome + " del tutto", () => esegui(e.id, "chiudi")), mini("50%", "Porta " + e.nome + " al 50%", () => esegui(e.id, "imposta", 50)),
          mini("Apri", "Apri " + e.nome + " del tutto", () => esegui(e.id, "apri"))));
    }
    if (t === "luce") {
      if (!attiva(e)) return null;     // da spenta basta il tocco: il cursore compare quando e' accesa
      const { lab, inp } = cursore(e, reg, "Luminosità");
      return h("div", { class: "cs-extra" }, h("div", { class: "cs-sl" }, h("span", { class: "cs-sl-et", text: "Luminosità" }), inp, lab));
    }
    if (t === "clima") {
      const val = h("span", { class: "cs-step-v", text: "Imposta " + reg.testo(reg.valore) });
      const cambia = (d) => {
        const cur = valStep.has(e.id) ? valStep.get(e.id) : reg.valore;
        const nv = Math.min(reg.max, Math.max(reg.min, Math.round((cur + d) * 2) / 2));
        valStep.set(e.id, nv); val.textContent = "Imposta " + reg.testo(nv);
        if (timerStep.has(e.id)) clearTimeout(timerStep.get(e.id));
        timerStep.set(e.id, setTimeout(() => { timerStep.delete(e.id); const v = valStep.get(e.id); valStep.delete(e.id); if (v !== undefined) esegui(e.id, "imposta", v); }, 700));
      };
      return h("div", { class: "cs-extra" }, h("div", { class: "cs-step", role: "group", "aria-label": "Temperatura impostata " + e.nome },
        mini("−", "Diminuisci la temperatura di " + e.nome, () => cambia(-0.5)), val, mini("+", "Aumenta la temperatura di " + e.nome, () => cambia(0.5))));
    }
    return null;
  }

  function tessera(e, misure, stanzaNome) {
    const t = tipoDi(e), on = attiva(e), sola = soloLettura(e);
    const cls = "cs-riga" + (on ? " on" : "") + (sola ? " lettura" : "") + (occupati.has(e.id) ? " occ" : "");
    const statoEl = h("span", { class: "cs-stato", text: testoStato(e) });
    const testoBlocco = [h("span", { class: "cs-nome", text: e.nome }), statoEl];
    if (sola) {
      return h("div", { class: cls, role: "group", "aria-label": NOMI_TIPO[t] + " " + e.nome + ", " + testoStato(e) },
        h("div", { class: "cs-riga-t" }, h("span", { class: "cs-ico" }, icona(t)), h("span", { class: "cs-testi" }, ...testoBlocco)));
    }
    const reg = regolazione(e), cmd = comandoTocco(e);
    const azione = () => {
      const x = trova(e.id); if (!x || occupati.has(x.id)) return;
      if (!cmd) { if (regolazione(x)) apriRegola(x.id); return; }
      if (x.sensibile) apriConferma(x.id, comandoTocco(x)); else esegui(x.id, comandoTocco(x));
    };
    const apreFoglio = (t === "clima" || t === "media") && reg;
    const lega = (b, fn) => {
      let tm = null, lungo = false;
      const ferma = () => { if (tm) { clearTimeout(tm); tm = null; } };
      b.addEventListener("pointerdown", () => { lungo = false; ferma(); if (reg) tm = setTimeout(() => { tm = null; lungo = true; apriRegola(e.id); }, 500); });
      ["pointerup", "pointercancel", "pointerleave"].forEach((n) => b.addEventListener(n, ferma));
      b.addEventListener("contextmenu", (ev) => { if (ev && ev.preventDefault) ev.preventDefault(); });
      b.addEventListener("click", () => { if (lungo) { lungo = false; return; } fn(); });
    };
    const bIco = h("button", { type: "button", class: "cs-ico", "aria-label": apreFoglio ? "Regola " + e.nome : descrizione(e), "aria-pressed": apreFoglio || !cmd ? null : (on ? "true" : "false") }, icona(t));
    const bTesto = h("button", { type: "button", class: "cs-testi", "aria-label": descrizione(e), "aria-pressed": !cmd ? null : (on ? "true" : "false") }, ...testoBlocco);
    lega(bIco, apreFoglio ? () => apriRegola(e.id) : azione);
    lega(bTesto, azione);
    const ex = extra(e, statoEl);
    const dati_ = misure && misure.length ? h("div", { class: "cs-dati cs-dati-riga" }, ...misure.map((m) => chipDato(m, stanzaNome, true))) : null;
    return h("div", { class: cls }, h("div", { class: "cs-riga-t" }, bIco, bTesto), dati_, ex);
  }

  function render() {
    svuota(corpo);
    const tutte = ((dati && dati.stanze) || []).filter((s) => (s.entita || []).length);
    const ordinate = tutte.map((s, i) => ({ s, i, a: attivita(s) })).sort((x, y) => y.a - x.a || x.i - y.i).map((x) => x.s);
    for (const s of ordinate.filter((x) => filtro === null || x.nome === filtro)) {
      const aperta = stanzaAperta(s, ordinate), n = attivita(s);
      const id = "cs-st-" + s.nome.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
      const testa = h("button", { type: "button", class: "cs-st-testa", "aria-expanded": aperta ? "true" : "false", "aria-controls": id, "aria-label": s.nome + ", " + riepilogoStanza(s) + (aperta ? ". Tocca per comprimere." : ". Tocca per aprire."),
        onclick: () => { aperte.set(s.nome, !aperta); render(); } },
        h("span", { class: "cs-st-ico" + (n ? " on" : "") }, icona(stanzaIcona(s))),
        h("span", { class: "cs-st-tt" }, h("span", { class: "cs-stanza", text: s.nome }), h("span", { class: "cs-st-rie", text: riepilogoStanza(s) })),
        h("span", { class: "cs-chev" + (aperta ? " su" : ""), "aria-hidden": "true", text: "›" }));
      const md = misureDi(s);
      const card = h("section", { class: "cs-card", "aria-label": s.nome }, testa);
      if (md.stanza.length) card.appendChild(h("div", { class: "cs-dati cs-dati-testa" }, ...md.stanza.slice(0, 4).map((m) => chipDato(m, s.nome))));
      if (aperta) {
        const gr = gruppiDi(s);
        const corpoS = h("div", { class: "cs-st-corpo", id },
          ...gr.map((g) => h("div", { class: "cs-gruppo", role: "group", "aria-label": g.nome }, h("h3", { class: "cs-gr-t", text: g.nome }), h("div", { class: "cs-righe" }, ...g.entita.map((e) => tessera(e, md.perDisp.get(e.id), s.nome))))));
        if (md.libere.length) {
          const aperto = misureAperte.has(s.nome) || !gr.length;
          corpoS.appendChild(h("div", { class: "cs-gruppo cs-misure" },
            h("button", { type: "button", class: "cs-misure-t", "aria-expanded": aperto ? "true" : "false", "aria-label": "Misure di " + s.nome + ", " + md.libere.length + (aperto ? ". Tocca per comprimere." : ". Tocca per mostrare."),
              onclick: () => { if (misureAperte.has(s.nome)) misureAperte.delete(s.nome); else misureAperte.add(s.nome); render(); } },
              h("span", { class: "cs-gr-t", text: "Misure (" + md.libere.length + ")" }), h("span", { class: "cs-chev" + (aperto ? " su" : ""), "aria-hidden": "true", text: "›" })),
            aperto ? h("div", { class: "cs-dati cs-dati-elenco" }, ...md.libere.map((m) => chipDato(m, s.nome))) : null));
        }
        card.appendChild(corpoS);
      }
      corpo.appendChild(card);
    }
    disegnaRiepilogo(); disegnaFoglio();
  }
  function stanzaIcona(s) {
    const ts = (s.entita || []).map(tipoDi);
    return ts.includes("luce") ? "luce" : ts.includes("clima") ? "clima" : ts.includes("tapparella") ? "tapparella" : ts.includes("media") ? "media" : "finestra";
  }

  function vuoto() {
    svuota(corpo); navBox.hidden = true;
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

  /* ---- Fogli ---- */
  function chiudiFoglio() { foglio = null; disegnaFoglio(); }
  function apriRegola(id) { foglio = { id, tipo: "regola" }; disegnaFoglio(); }
  function apriConferma(id, cmd) { foglio = { id, tipo: "conferma", cmd }; disegnaFoglio(); }

  function disegnaFoglio() {
    svuota(livello);
    if (!foglio) return;
    if (foglio.tipo === "massa") { disegnaFoglioMassa(); return; }
    const e = trova(foglio.id); if (!e) { foglio = null; return; }
    const t = tipoDi(e);
    const intest = h("div", { class: "cs-f-testa" },
      h("span", { class: "cs-f-ico" + (attiva(e) ? " on" : "") }, icona(t)),
      h("div", { class: "cs-f-tt" }, h("div", { class: "cs-f-nome", text: e.nome }), h("div", { class: "cs-f-stato", text: testoStato(e) })));
    const vela = h("div", { class: "cs-vela", onclick: chiudiFoglio });
    let corpoF, primoBtn;
    if (foglio.tipo === "conferma") {
      const cmd = foglio.cmd;
      primoBtn = h("button", { type: "button", class: "cs-btn", text: "Conferma", "aria-label": "Conferma: " + ETICHETTE_CMD[cmd].toLowerCase() + " " + e.nome,
        onclick: () => { chiudiFoglio(); esegui(e.id, cmd, undefined, true); } });
      corpoF = [h("p", { class: "cs-f-testo", text: "Vuoi " + VERBI[cmd] + " «" + e.nome + "»? È un’azione che richiede conferma." }),
        primoBtn, h("button", { type: "button", class: "cs-btn sec", text: "Annulla", onclick: chiudiFoglio })];
    } else {
      const reg = regolazione(e), cmd = comandoTocco(e);
      corpoF = [];
      if (reg) {
        const lab = h("span", { class: "cs-f-val", text: reg.testo(reg.valore) });
        const inp = h("input", { type: "range", class: "cs-range", min: reg.min, max: reg.max, step: reg.passo, "aria-label": reg.etichetta });
        inp.value = String(reg.valore);
        inp.addEventListener("input", () => { const v = num(inp.value); if (v !== null) lab.textContent = reg.testo(v); });
        inp.addEventListener("change", () => { const v = num(inp.value); if (v !== null) esegui(e.id, "imposta", v); });
        corpoF.push(h("div", { class: "cs-f-riga" }, h("span", { class: "cs-f-et", text: reg.etichetta }), lab), inp);
      }
      if (cmd) corpoF.push(h("button", { type: "button", class: "cs-btn sec", text: ETICHETTE_CMD[cmd], "aria-label": ETICHETTE_CMD[cmd] + " " + e.nome, onclick: () => { esegui(e.id, cmd); } }));
      primoBtn = h("button", { type: "button", class: "cs-btn", text: "Fine", onclick: chiudiFoglio });
      corpoF.push(primoBtn);
    }
    const f = h("div", { class: "cs-foglio", role: "dialog", "aria-modal": "true", "aria-label": e.nome }, h("div", { class: "cs-maniglia" }), intest, ...corpoF);
    livello.appendChild(vela); livello.appendChild(f);
    if (primoBtn && primoBtn.focus) primoBtn.focus();
  }

  function disegnaFoglioMassa() {
    const { ids, cmd, nomeTipo } = foglio;
    const nome = nomeTipo === "luce" ? (ids.length === 1 ? "luce" : "luci") : (ids.length === 1 ? "tapparella" : "tapparelle");
    const q = (cmd === "spegni" ? "Spegnere " : "Chiudere ") + (ids.length === 1 ? "1 " : ids.length + " ") + nome + "?";
    const conf = h("button", { type: "button", class: "cs-btn", text: "Conferma", "aria-label": "Conferma: " + q,
      onclick: async () => { const lista = ids.slice(); chiudiFoglio(); for (const id of lista) await esegui(id, cmd); } });
    const f = h("div", { class: "cs-foglio", role: "dialog", "aria-modal": "true", "aria-label": q }, h("div", { class: "cs-maniglia" }),
      h("p", { class: "cs-f-testo", text: q }), conf, h("button", { type: "button", class: "cs-btn sec", text: "Annulla", onclick: chiudiFoglio }));
    livello.appendChild(h("div", { class: "cs-vela", onclick: chiudiFoglio })); livello.appendChild(f);
    if (conf.focus) conf.focus();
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
.cs-testa{padding:8px 0 4px}
.cs-corpo{padding-bottom:88px}
.cs-titolo{margin:0;font-size:calc(34px * var(--ts,1));line-height:1.15;font-weight:800;letter-spacing:-.025em}
.cs-err{margin:8px 0;padding:10px 12px;border-radius:12px;background:color-mix(in srgb,var(--danger-fg) 14%,var(--card));color:var(--danger-fg);font-size:calc(14px * var(--ts,1))}
.cs-segwrap{overflow-x:auto;overflow-y:hidden;padding:6px 16px;margin:4px -16px 6px;-webkit-overflow-scrolling:touch;scrollbar-width:none}
.cs-segwrap::-webkit-scrollbar{display:none}
.cs-seg{display:inline-flex;flex-wrap:nowrap;gap:0;height:32px;padding:2px;border-radius:9px;background:color-mix(in srgb,var(--sub) 20%,var(--bg));min-width:min-content}
.cs-segb{position:relative;flex:0 0 auto;height:28px;min-width:64px;padding:0 14px;border:0;border-radius:7px;background:transparent;color:var(--text);font:inherit;font-size:calc(13px * var(--ts,1));font-weight:500;line-height:28px;white-space:nowrap}
.cs-segb::before{content:"";position:absolute;left:0;right:0;top:-8px;bottom:-8px}
.cs-segb.on{background:var(--card);color:var(--text);font-weight:600;box-shadow:0 0 0 .5px var(--sep)}
.cs-riepbox{margin:8px 0 4px}
.cs-riep{display:grid;grid-template-columns:repeat(auto-fit,minmax(72px,1fr));gap:8px}
.cs-stat{padding:8px 10px}
.cs-stat{background:var(--card);border-radius:16px;padding:10px 12px;min-width:0}
.cs-stat-v{font-size:calc(22px * var(--ts,1));font-weight:800;letter-spacing:-.02em;line-height:1.1}
.cs-stat.on .cs-stat-v{color:var(--accent)}
.cs-stat-l{margin-top:2px;font-size:calc(12px * var(--ts,1));color:var(--sub);line-height:1.25;overflow:hidden;text-overflow:ellipsis}
.cs-rapidi{display:flex;gap:8px;margin-top:8px}
.cs-rapido{flex:1 1 0;min-height:44px;padding:8px 10px;border:0;border-radius:12px;background:var(--tint-bg);color:var(--tint-fg);font:inherit;font-size:calc(14px * var(--ts,1));font-weight:600;line-height:1.2}
.cs-rapido:disabled{opacity:.45}
.cs-card{background:var(--card);border-radius:20px;margin:12px 0;overflow:hidden}
.cs-st-testa{display:flex;align-items:center;gap:12px;width:100%;min-height:64px;padding:10px 14px;border:0;background:transparent;color:inherit;font:inherit;text-align:left;-webkit-tap-highlight-color:transparent}
.cs-st-ico{display:inline-flex;align-items:center;justify-content:center;flex:0 0 44px;width:44px;height:44px;border-radius:14px;background:color-mix(in srgb,var(--sub) 16%,var(--bg));color:var(--sub)}
.cs-st-ico.on{background:var(--tint-bg);color:var(--accent)}
.cs-st-ico svg{width:24px;height:24px}
.cs-st-tt{display:flex;flex-direction:column;gap:2px;flex:1;min-width:0}
.cs-stanza{font-size:calc(18px * var(--ts,1));font-weight:700;letter-spacing:-.01em}
.cs-st-rie{font-size:calc(13px * var(--ts,1));color:var(--sub);line-height:1.3}
.cs-chev{flex:0 0 auto;font-size:26px;line-height:1;color:var(--sub);transition:transform .15s}
.cs-chev.su{transform:rotate(90deg)}
.cs-st-corpo{padding:0 14px 8px}
.cs-gruppo{margin-top:4px}
.cs-gr-t{margin:10px 0 2px;font-size:calc(12px * var(--ts,1));font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--sub)}
.cs-riga{--t-fg:var(--text);--t-sub:var(--sub);padding:6px 0;border-top:.5px solid var(--sep);color:var(--t-fg)}
.cs-righe .cs-riga:first-child{border-top:0}
.cs-riga.occ{opacity:.7}
.cs-riga button{border:0;background:transparent;color:inherit;text-align:left;padding:0;margin:0;font:inherit;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none}
.cs-riga-t{display:flex;align-items:center;gap:10px}
.cs-ico{display:flex;align-items:center;justify-content:center;flex:0 0 44px;width:44px;height:44px;color:var(--sub)}
.cs-ico svg{width:26px;height:26px}
.cs-riga.on .cs-ico{color:var(--accent)}
.cs-testi{display:flex;flex-direction:column;gap:1px;min-height:44px;justify-content:center;flex:1;min-width:0}
.cs-nome{font-size:calc(15px * var(--ts,1));font-weight:600;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cs-stato{font-size:calc(13px * var(--ts,1));color:var(--t-sub)}
.cs-riga.on .cs-stato{color:var(--tint-fg)}
.cs-dati{display:flex;flex-wrap:wrap;gap:6px 8px}
.cs-dati-testa{padding:0 14px 10px 70px;margin-top:-2px}
.cs-dati-riga{padding:0 0 6px 54px}
.cs-dati-elenco{padding:2px 0 8px}
.cs-dato{display:inline-flex;align-items:baseline;gap:6px;font-size:calc(12px * var(--ts,1));color:var(--sub);background:color-mix(in srgb,var(--sub) 12%,var(--bg));border-radius:8px;padding:3px 8px;pointer-events:none;-webkit-user-select:none;user-select:none}
.cs-d-v{font-weight:700;color:var(--text)}
.cs-dato.att .cs-d-v{color:var(--warn-fg)}
.cs-misure-t{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:44px;padding:0;border:0;background:transparent;color:inherit;font:inherit;text-align:left}
.cs-misure-t .cs-gr-t{margin:0}
.cs-extra{padding:0 0 6px 54px}
.cs-sl{display:flex;align-items:center;gap:8px}
.cs-sl .cs-range{flex:1;min-width:0;margin:0}
.cs-sl-et,.cs-sl-val{flex:0 0 auto;font-size:calc(12px * var(--ts,1));color:var(--sub)}
.cs-sl-val{font-weight:700;color:var(--text);min-width:3.2em;text-align:right}
.cs-mini-riga{display:flex;gap:8px;align-items:center;margin-top:2px}
.cs-mini-riga .cs-sl-val{margin-left:auto}
.cs-riga .cs-mini{min-width:56px;min-height:44px;padding:0 12px;border-radius:12px;background:var(--tint-bg);color:var(--tint-fg);font-size:calc(14px * var(--ts,1));font-weight:600;text-align:center}
.cs-step{display:flex;align-items:center;gap:8px}
.cs-step-v{flex:1;text-align:center;font-size:calc(15px * var(--ts,1));font-weight:700}
.cs-step .cs-mini{min-width:56px;font-size:calc(22px * var(--ts,1));line-height:1}
.cs-vuoto{text-align:center;padding:48px 16px}
.cs-vuoto-ico{display:inline-flex;color:var(--accent);margin-bottom:8px}
.cs-vuoto-t{margin:0 0 6px;font-size:calc(18px * var(--ts,1));font-weight:700}
.cs-vuoto-s,.cs-msg{margin:0 0 16px;color:var(--sub);font-size:calc(15px * var(--ts,1))}
.cs-msg{text-align:center;padding:48px 16px}
.cs-btn{display:block;width:100%;min-height:48px;margin:8px 0 0;border:0;border-radius:14px;background:var(--accent);color:var(--card);font:inherit;font-size:calc(16px * var(--ts,1));font-weight:700}
.cs-btn.sec{background:var(--tint-bg);color:var(--tint-fg)}
.cs-vuoto .cs-btn{display:inline-block;width:auto;padding:0 22px}
.cs-vela{position:fixed;inset:0;background:color-mix(in srgb,var(--bg) 65%,transparent);z-index:20}
.cs-foglio{position:fixed;left:0;right:0;bottom:0;z-index:21;padding:8px 20px calc(20px + env(safe-area-inset-bottom,0px));border-radius:22px 22px 0 0;background:var(--card);color:var(--text);max-width:560px;margin:0 auto;box-shadow:0 0 0 .5px var(--sep)}
.cs-maniglia{width:40px;height:5px;border-radius:3px;background:var(--sep);margin:0 auto 14px}
.cs-f-testa{display:flex;align-items:center;gap:12px;margin-bottom:12px}
.cs-f-ico{display:inline-flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:14px;background:color-mix(in srgb,var(--sub) 16%,var(--bg));color:var(--sub)}
.cs-f-ico.on{background:var(--tint-bg);color:var(--accent)}
.cs-f-nome{font-size:calc(18px * var(--ts,1));font-weight:700}
.cs-f-stato{font-size:calc(14px * var(--ts,1));color:var(--sub)}
.cs-f-testo{margin:4px 0 8px;font-size:calc(16px * var(--ts,1));line-height:1.4}
.cs-f-riga{display:flex;justify-content:space-between;align-items:baseline;margin:6px 0 2px;font-size:calc(15px * var(--ts,1))}
.cs-f-et{color:var(--sub)}
.cs-f-val{font-weight:700}
.cs-range{display:block;width:100%;height:44px;margin:0 0 6px;accent-color:var(--accent)}
`;
