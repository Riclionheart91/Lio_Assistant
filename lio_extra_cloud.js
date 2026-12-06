/* Cloud di Lio: collega Google Drive e OneDrive in SOLA LETTURA con un popup di autorizzazione, guarda lo spazio e propone dove risparmiare.
   iCloud Drive non ha un accesso ufficiale: qui si spiega e basta.
   Il Raspberry fa lo scambio del codice e tiene i token: qui non passano mai (si vede solo "collegato").
   Su iPhone con l'app a schermo intero il popup puo' essere bloccato o aprirsi fuori dall'app: si puo' sempre incollare il codice a mano.
   Nessuna scrittura parte senza un tocco di conferma. Solo variabili del tema nei colori.
   Uso: import { apriCloud } from "./lio_extra_cloud.js"; apriCloud(p, h, opzioni?)  (opzioni per i test: apri, ascolta, redirect, origine) */

export const CSS = `
.cl-sec{display:flex;flex-direction:column;gap:6px;margin:0 0 18px}
.cl-sec>.eyebrow{font-size:calc(13px * var(--ts,1));font-weight:400;letter-spacing:0;padding:0 16px;color:var(--sub);text-transform:none}
.cl-lista{border-radius:12px;background:var(--bg);overflow:hidden}
.cl-card{display:flex;flex-direction:column;gap:8px;padding:12px 16px;background:var(--bg);border-bottom:1px solid var(--sep)}
.cl-card:last-child{border-bottom:none}
.cl-t{font-size:max(15px,calc(17px * var(--ts,1)));font-weight:600;color:var(--text);overflow-wrap:anywhere}
.cl-s{font-size:calc(14px * var(--ts,1));line-height:19px;color:var(--sub);overflow-wrap:anywhere}
.cl-riga{display:flex;align-items:center;gap:12px;min-height:44px}
.cl-riga>.m{flex:1;min-width:0}
.cl-btns{display:flex;flex-wrap:wrap;gap:8px}
.cl-btns .btn{min-height:44px;flex:1 1 130px}
.cl-barra{height:8px;border-radius:4px;background:var(--field);overflow:hidden}
.cl-barra>i{display:block;height:100%;border-radius:4px;background:var(--accent)}
.cl-barra.alta>i{background:var(--warn-fg)}
.cl-vuoto{padding:14px 16px;font-size:calc(15px * var(--ts,1));color:var(--sub);background:var(--bg);border-radius:12px}
.cl-piede{padding:0 16px;font-size:calc(13px * var(--ts,1));line-height:18px;color:var(--sub)}
.cl-campo{width:100%;min-height:44px;box-sizing:border-box;font-size:max(16px,calc(17px * var(--ts,1)));color:var(--text);background:var(--field);border:none;border-radius:10px;padding:10px 12px}
.cl-cod{font-size:max(22px,calc(28px * var(--ts,1)));font-weight:700;letter-spacing:.12em;color:var(--text);text-align:center;padding:8px 0}
.cl-link{display:flex;align-items:center;justify-content:center;min-height:44px;color:var(--accent);font-weight:600;text-decoration:none}
`;

const NON_DISP = "Questa parte non è ancora disponibile sul tuo Lio.";
const vuota = (n) => { while (n && n.firstChild) n.removeChild(n.firstChild); };

export function bytes(n) {
  const v = Number(n);
  if (!isFinite(v) || v < 0) return "—";
  if (v >= 1024 ** 4) return (v / 1024 ** 4).toFixed(1).replace(".", ",") + " TB";
  if (v >= 1024 ** 3) return (v / 1024 ** 3).toFixed(1).replace(".", ",") + " GB";
  if (v >= 1024 ** 2) return Math.round(v / 1024 ** 2) + " MB";
  return Math.round(v / 1024) + " KB";
}

const STATI = {
  collegato: ["Collegato", "ok"], non_collegato: ["Non collegato", ""], da_configurare: ["Da configurare", "warn"],
  da_ricollegare: ["Da ricollegare", "warn"], non_supportato: ["Non collegabile", ""],
};

/* Indirizzo di ritorno del popup: la pagina cloud_redirect.html accanto all'app. Va registrato uguale nella console del provider. */
export function indirizzoRitorno(opz) {
  if (opz && opz.redirect) return opz.redirect;
  try { return new URL("cloud_redirect.html", location.href).href; } catch (e) { return ""; }
}

export function apriCloud(p, h, opz) {
  opz = opz || {};
  const call = (c, a) => p.call(c, a);
  const redirect = indirizzoRitorno(opz);
  const apriPopup = opz.apri || ((url) => (typeof window !== "undefined" ? window.open(url, "lio_cloud", "popup,width=520,height=720") : null));
  const ascolta = opz.ascolta || ((fn) => { if (typeof window === "undefined") return () => {}; window.addEventListener("message", fn); return () => window.removeEventListener("message", fn); });
  const origine = opz.origine || (typeof location !== "undefined" ? location.origin : "");

  const sezione = (titolo, piede) => {
    const corpo = h("div", { class: "cl-lista" });
    return { el: h("section", { class: "cl-sec", "aria-label": titolo }, h("div", { class: "eyebrow", text: titolo }), corpo, piede ? h("div", { class: "cl-piede", text: piede }) : null), corpo };
  };
  const msg = (corpo, t) => { vuota(corpo); corpo.appendChild(h("div", { class: "cl-vuoto", role: "status", text: t })); };
  const badge = (t, cls) => h("span", { class: "badge " + (cls || ""), text: t });

  p._foglio("Cloud", (cp, chiudi) => {
    const S1 = sezione("I tuoi cloud", "Lio legge soltanto: non scrive, non sposta e non cancella niente. I permessi si tolgono quando vuoi.");
    const S2 = sezione("Spazio e risparmio", "Stime da rivedere: Lio propone, decidi tu. Niente viene cancellato.");
    cp.appendChild(S1.el); cp.appendChild(S2.el);
    let chiudiAscolto = () => {};
    const ricarica = () => { chiudiAscolto(); carica(); };

    /* ---- collegamento: popup + ripiego "incolla il codice" */
    const fineCodice = (pr, st, code, btn) => p._azione(btn, async () => {
      await call("cloud_collega_completa", { provider: pr.id, state: st, code: String(code || "").trim(), conferma: true });
    }, pr.nome + " collegato.", ricarica);

    const fogliaCodice = (pr, d) => p._foglio("Collega " + pr.nome, (c2, chiudi2) => {
      const campo = h("input", { class: "cl-campo", type: "text", "aria-label": "Codice di autorizzazione", placeholder: "Incolla qui il codice", autocomplete: "off", autocapitalize: "off", spellcheck: "false" });
      const vai = h("button", { class: "btn primary" }, "Completa il collegamento");
      const nota = h("div", { class: "cl-s", role: "status", text: "Autorizza nella finestra che si apre. Se non si apre, o si apre fuori dall'app, tocca il link qui sotto e poi incolla qui il codice che vedi." });
      const link = h("a", { class: "cl-link", href: d.url, target: "_blank", rel: "noopener", "aria-label": "Apri la pagina di autorizzazione" }, "Apri la pagina di autorizzazione");
      vai.addEventListener("click", () => {
        if (!campo.value.trim()) { p._toast("Incolla prima il codice."); return; }
        fineCodice(pr, d.state, campo.value, vai).then(() => { if (chiudi2) chiudi2(); });
      });
      c2.appendChild(h("div", { class: "cl-card" }, nota, link, campo, h("div", { class: "cl-btns" }, vai)));
      const w = apriPopup(d.url);
      if (!w) nota.textContent = "Il popup è stato bloccato: tocca il link, autorizza, poi incolla qui il codice.";
      chiudiAscolto = ascolta((ev) => {
        const m = ev && ev.data && ev.data.lioCloud;
        if (!m || m.state !== d.state || !m.code) return;
        if (origine && ev.origin && ev.origin !== origine) return;   // solo dalla pagina di ritorno della stessa app
        campo.value = m.code;
        fineCodice(pr, d.state, m.code, vai).then(() => { if (chiudi2) chiudi2(); });
      });
    });

    const fogliaDevice = (pr, d) => p._foglio("Collega " + pr.nome, (c2, chiudi2) => {
      const ho = h("button", { class: "btn primary" }, "Ho inserito il codice");
      ho.addEventListener("click", () => {
        ho.disabled = true;
        call("cloud_collega_completa", { provider: pr.id, state: d.state, conferma: true }).then((r) => {
          if (r && r.pronto === false) { ho.disabled = false; p._toast("Non ancora: finisci su Microsoft e riprova."); return; }
          p._toast(pr.nome + " collegato."); if (chiudi2) chiudi2(); ricarica();
        }, (e) => { ho.disabled = false; p._toast(e.message || "Non riesco adesso."); });
      });
      c2.appendChild(h("div", { class: "cl-card" },
        h("div", { class: "cl-s", text: "Apri la pagina Microsoft e scrivi questo codice:" }),
        h("div", { class: "cl-cod", role: "status", text: d.user_code || "" }),
        h("a", { class: "cl-link", href: d.url, target: "_blank", rel: "noopener" }, "Apri la pagina di Microsoft"),
        h("div", { class: "cl-btns" }, ho)));
    });

    const collega = async (pr, btn, metodo) => {
      const si = await p._conferma({ titolo: "Collegare " + pr.nome + "?", conferma: "Collega", testo: "Si apre la pagina di " + pr.nome + " per autorizzare.",
        dettagli: ["Lio potrà solo LEGGERE i tuoi file.", "Non scrive, non sposta e non cancella niente.", "Le chiavi restano nel tuo Raspberry."] });
      if (!si) return;
      btn.disabled = true;
      try {
        const args = { provider: pr.id, conferma: true, redirect_uri: redirect };
        if (metodo) args.metodo = metodo;
        const d = await call("cloud_collega_avvia", args);
        btn.disabled = false;
        if (d && d.metodo === "device") fogliaDevice(pr, d); else fogliaCodice(pr, d);
      } catch (e) { btn.disabled = false; p._toast(e.message || "Non riesco ad avviare il collegamento."); }
    };

    const scollega = async (pr, btn) => {
      const si = await p._conferma({ titolo: "Scollegare " + pr.nome + "?", conferma: "Scollega", pericolo: true,
        testo: "Lio non potrà più leggere " + pr.nome + ". I tuoi file non vengono toccati.", dettagli: ["Le chiavi vengono cancellate dal Raspberry."] });
      if (!si) return;
      p._azione(btn, async () => { await call("cloud_scollega", { provider: pr.id, conferma: true }); }, pr.nome + " scollegato.", ricarica);
    };

    const impostazioni = (btn) => p._foglio("ID client", (c2, chiudi2) => {
      const g = h("input", { class: "cl-campo", type: "text", "aria-label": "ID client Google", placeholder: "ID client Google", autocomplete: "off", autocapitalize: "off", spellcheck: "false" });
      const m = h("input", { class: "cl-campo", type: "text", "aria-label": "ID applicazione Microsoft", placeholder: "ID applicazione Microsoft", autocomplete: "off", autocapitalize: "off", spellcheck: "false" });
      const salva = h("button", { class: "btn primary" }, "Salva");
      salva.addEventListener("click", async () => {
        const args = { conferma: true, redirect_uri: redirect };
        if (g.value.trim()) args.google_client_id = g.value.trim();
        if (m.value.trim()) args.ms_client_id = m.value.trim();
        if (!args.google_client_id && !args.ms_client_id) { p._toast("Scrivi almeno un ID."); return; }
        const si = await p._conferma({ titolo: "Salvare gli ID?", conferma: "Salva", testo: "Gli ID non sono segreti. Il segreto di Google va in secrets.yaml, non qui." });
        if (!si) return;
        p._azione(salva, async () => { await call("cloud_collega_config", args); }, "Salvato.", () => { if (chiudi2) chiudi2(); ricarica(); });
      });
      c2.appendChild(h("div", { class: "cl-card" },
        h("div", { class: "cl-s", text: "Indirizzo di ritorno da registrare nella console del provider (uguale, lettera per lettera):" }),
        h("div", { class: "cl-t", text: redirect || "(non disponibile)" }), g, m,
        h("div", { class: "cl-s", text: "Il segreto client di Google non si scrive qui: mettilo in secrets.yaml come cloud_google_client_secret." }),
        h("div", { class: "cl-btns" }, salva)));
    });

    /* ---- una scheda per provider */
    const scheda = (pr) => {
      const [et, cls] = STATI[pr.stato] || [pr.stato, ""];
      const sp = pr.spazio;
      const card = h("div", { class: "cl-card" },
        h("div", { class: "cl-riga" }, h("div", { class: "m" }, h("div", { class: "cl-t", text: pr.nome })), badge(et, cls)),
        pr.nota ? h("div", { class: "cl-s", text: pr.nota }) : null);
      if (sp && sp.totale) {
        const pc = Math.max(0, Math.min(100, Number(sp.percentuale) || 0));
        card.appendChild(h("div", { class: "cl-barra" + (pc >= 85 ? " alta" : ""), role: "progressbar", "aria-label": "Spazio usato di " + pr.nome, "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(pc) },
          h("i", { style: "width:" + pc + "%" })));
        card.appendChild(h("div", { class: "cl-s", text: "Usati " + bytes(sp.usato) + " di " + bytes(sp.totale) + " (liberi " + bytes(sp.libero) + ")" + (sp.cestino ? " · cestino " + bytes(sp.cestino) : "") }));
      } else if (sp) {
        card.appendChild(h("div", { class: "cl-s", text: "Usati " + bytes(sp.usato) + " (senza limite dichiarato)" }));
      }
      (pr.istruzioni || []).forEach((s, i) => card.appendChild(h("div", { class: "cl-s", text: (pr.stato === "non_supportato" ? "" : (i + 1) + ". ") + s })));
      const btns = h("div", { class: "cl-btns" });
      if (pr.stato === "non_collegato" || pr.stato === "da_ricollegare") {
        const b = h("button", { class: "btn primary" }, pr.stato === "da_ricollegare" ? "Ricollega" : "Collega");
        b.addEventListener("click", () => collega(pr, b));
        btns.appendChild(b);
        if (pr.id === "onedrive") {
          const bd = h("button", { class: "btn plain", "aria-label": "Collega " + pr.nome + " con un codice" }, "Collega con un codice");
          bd.addEventListener("click", () => collega(pr, bd, "device"));
          btns.appendChild(bd);
        }
      }
      if (pr.stato === "da_configurare") {
        const b = h("button", { class: "btn primary" }, "Imposta ID client");
        b.addEventListener("click", () => impostazioni(b));
        btns.appendChild(b);
      }
      if (pr.stato === "collegato" || pr.stato === "da_ricollegare") {
        const b = h("button", { class: "btn plain" }, "Scollega");
        b.addEventListener("click", () => scollega(pr, b));
        btns.appendChild(b);
      }
      if (btns.children.length) card.appendChild(btns);
      return card;
    };

    /* ---- analisi */
    const mostraAnalisi = (d) => {
      vuota(S2.corpo);
      if (!d.provider.length) { msg(S2.corpo, "Collega un cloud per vedere dove risparmiare."); return; }
      S2.corpo.appendChild(h("div", { class: "cl-card" },
        h("div", { class: "cl-t", text: "Risparmio potenziale: " + bytes(d.risparmio_potenziale) }),
        h("div", { class: "cl-s", text: d.proposte_nuove ? d.proposte_nuove + " proposte nel Centro di Lio." : (d.avviso || "") })));
      for (const r of d.provider) {
        if (r.errore) { S2.corpo.appendChild(h("div", { class: "cl-card" }, h("div", { class: "cl-t", text: r.nome }), h("div", { class: "cl-s", text: r.errore }))); continue; }
        const righe = [];
        if (r.cestino) righe.push("Cestino: " + bytes(r.cestino));
        if (r.duplicati_n) righe.push("Doppi: " + r.duplicati_n + " gruppi, " + bytes(r.duplicati_spreco) + " recuperabili" + (r.duplicati[0] ? " (es. " + r.duplicati[0].nomi[0] + ")" : ""));
        if (r.vecchi && r.vecchi.n) righe.push("Vecchi e grandi: " + r.vecchi.n + " file, " + bytes(r.vecchi.dimensione) + (r.vecchi.mai_aperti ? ", " + r.vecchi.mai_aperti + " mai aperti" : ""));
        if (r.grandi_n) righe.push("File da oltre 100 MB: " + r.grandi_n + " (" + bytes(r.grandi_totale) + ")" + (r.grandi[0] ? ", il più grande " + r.grandi[0].nome : ""));
        if (!righe.length) righe.push("Niente di particolare da liberare.");
        if (r.parziale) righe.push("Ho guardato solo i " + r.file_letti + " file più grandi: il resto è escluso.");
        if (r.nota_vecchi) righe.push(r.nota_vecchi);
        S2.corpo.appendChild(h("div", { class: "cl-card" }, h("div", { class: "cl-t", text: r.nome }), righe.map((t) => h("div", { class: "cl-s", text: t }))));
      }
      const cons = (d.confronto && d.confronto.consigli) || [];
      if (cons.length) S2.corpo.appendChild(h("div", { class: "cl-card" }, h("div", { class: "cl-t", text: "Quale usare" }), cons.map((t) => h("div", { class: "cl-s", text: t }))));
    };

    const analizza = h("button", { class: "btn primary" }, "Analizza lo spazio");
    analizza.addEventListener("click", async () => {
      analizza.disabled = true; vuota(S2.corpo); msg(S2.corpo, "Guardo i tuoi cloud, può volerci un po'…");
      try { mostraAnalisi(await call("cloud_spazio_analisi", {})); } catch (e) { msg(S2.corpo, e.message || NON_DISP); }
      analizza.disabled = false;
    });
    const attesa = () => { vuota(S2.corpo); S2.corpo.appendChild(h("div", { class: "cl-card" }, h("div", { class: "cl-s", text: "Lio guarda solo i nomi, le dimensioni e le date dei file." }), h("div", { class: "cl-btns" }, analizza))); };

    async function carica() {
      msg(S1.corpo, "Controllo…");
      let r;
      try { r = await call("cloud_collega_stato", { spazio: true, redirect_uri: redirect }); } catch (e) { msg(S1.corpo, NON_DISP); msg(S2.corpo, NON_DISP); return; }
      vuota(S1.corpo);
      for (const pr of (r && r.provider) || []) S1.corpo.appendChild(scheda(pr));
      if (!(r && r.provider && r.provider.length)) msg(S1.corpo, NON_DISP);
      attesa();
    }
    carica();
  });
}
