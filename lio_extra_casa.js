/* Lio - schermata Casa (modulo ES, nessuna dipendenza). Stile "app Casa": tessere 2 colonne per stanza,
   selettore stanze come controllo segmentato iOS, foglio con slider, conferma per le entita' sensibili.
   Uso: disegnaCasa(h, contenitore, call, { onImpostazioni }) -> { ricarica(), chiudiFoglio() }. CSS: CSS_CASA. */

const NS = "http://www.w3.org/2000/svg";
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
    const p = posizione(e); if (p !== null && !/^(open|opening|aperta|aperto)$/.test(s)) return p > 0;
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
  if (t === "tapparella") { const p = posizione(e); if (!on) return "Chiusa"; return p !== null && p > 0 && p < 100 ? "Aperta " + Math.round(p) + "%" : "Aperta"; }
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
    else if (t === "tapparella") { a.posizione = v; stato = v > 0 ? "open" : "closed"; }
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
  const navBox = h("div", { class: "cs-segwrap" });
  const corpo = h("div", { class: "cs-corpo" });
  const livello = h("div", { class: "cs-livello" });
  svuota(contenitore);
  [testa, avviso, guardaBox, navBox, corpo, livello].forEach((n) => { if (n) radice.appendChild(n); });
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

  function tessera(e) {
    const t = tipoDi(e), on = attiva(e), sola = soloLettura(e);
    const cls = "cs-tessera" + (on ? " on" : "") + (sola ? " lettura" : "") + (occupati.has(e.id) ? " occ" : "");
    const testoBlocco = [h("span", { class: "cs-nome", text: e.nome }), h("span", { class: "cs-stato", text: testoStato(e) })];
    if (sola) {
      return h("div", { class: cls, role: "group", "aria-label": NOMI_TIPO[t] + " " + e.nome + ", " + testoStato(e) },
        h("span", { class: "cs-ico" }, icona(t)), h("span", { class: "cs-testi" }, ...testoBlocco));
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
    return h("div", { class: cls }, bIco, bTesto);
  }

  function render() {
    svuota(corpo);
    const stanze = ((dati && dati.stanze) || []).filter((s) => (s.entita || []).length && (filtro === null || s.nome === filtro));
    for (const s of stanze) {
      corpo.appendChild(h("section", { class: "cs-sez", "aria-label": s.nome },
        h("h2", { class: "cs-stanza", text: s.nome }),
        h("div", { class: "cs-griglia" }, ...s.entita.map(tessera))));
    }
    disegnaFoglio();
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

  /* ---- Caricamento ---- */
  async function ricarica() {
    mostraErrore("");
    if (!dati) { svuota(corpo); corpo.appendChild(h("p", { class: "cs-msg", role: "status", text: "Caricamento…" })); }
    try {
      const r = await call("casa_home");
      dati = r && typeof r === "object" ? r : { vuota: true, stanze: [] };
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
.cs-stanza{margin:18px 0 10px;font-size:calc(20px * var(--ts,1));font-weight:700;letter-spacing:-.01em}
.cs-griglia{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.cs-tessera{--t-fg:var(--text);--t-sub:var(--sub);display:flex;flex-direction:column;justify-content:space-between;min-height:108px;padding:10px 12px 12px;border-radius:20px;background:color-mix(in srgb,var(--sub) 16%,var(--bg));color:var(--t-fg);-webkit-touch-callout:none}
.cs-tessera.on{background:var(--card);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--accent) 45%,transparent)}
.cs-tessera.lettura,.cs-tessera.lettura.on{background:color-mix(in srgb,var(--sub) 10%,var(--bg));box-shadow:none}
.cs-tessera.occ{opacity:.7}
.cs-tessera button{border:0;background:transparent;color:inherit;text-align:left;padding:0;margin:0;font:inherit;-webkit-tap-highlight-color:transparent}
.cs-ico{display:flex;align-items:center;justify-content:flex-start;min-width:44px;min-height:44px;width:44px;height:44px;color:var(--sub)}
.cs-tessera.on .cs-ico{color:var(--accent)}
.cs-testi{display:flex;flex-direction:column;gap:2px;min-height:44px;justify-content:flex-end;width:100%}
.cs-nome{font-size:calc(15px * var(--ts,1));font-weight:600;line-height:1.2;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.cs-stato{font-size:calc(13px * var(--ts,1));color:var(--t-sub)}
.cs-tessera.on .cs-stato{color:var(--tint-fg)}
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
