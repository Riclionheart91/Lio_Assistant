/* Lio - layout condiviso: un solo set di spaziature, raggi e ombre per tutte le schermate. Solo stile (nessuna logica).
   Va caricato per ultimo: corregge le differenze lasciate dagli strati precedenti. Colori solo da variabili del tema. */
export const CSS = `
:host{--sp-1:4px;--sp-2:8px;--sp-3:12px;--sp-4:16px;--sp-5:20px;--sp-6:28px;
  --r-card:12px;--r-ctl:12px;--r-pill:999px;--tap:44px;
  --ombra:0 6px 22px var(--overlay);
  --fondo-barra:calc(68px + max(4px,calc(env(safe-area-inset-bottom,0px) - 26px)) + 8px)}
/* ritmo verticale e margini laterali: gli stessi in tutte le schermate */
.page{gap:var(--sp-5);padding:var(--sp-3) var(--sp-4) calc(var(--fondo-barra) + var(--sp-4))}
.sec,.dec{gap:var(--sp-2)}
.list,.card,.adesso,.drow,.tabella,.avviso,.blocco-c{border-radius:var(--r-card)}
/* titoli: stessa gerarchia (34 schermate principali, 28 sottoschermate, 17 sezioni) */
.head{min-height:60px;align-items:flex-end;padding:var(--sp-2) 0 var(--sp-1)}
.head h1:not(.sm),.posta .head h1{font-size:calc(34px * var(--ts,1));line-height:41px;font-weight:700;letter-spacing:.2px}
.page:has(> .navbar) .head h1:not(.sm),.page:has(> .back) .head h1:not(.sm),.page:has(> .navbar) h1.big-t{font-size:calc(28px * var(--ts,1));line-height:34px}
.posta .kv,.kv{font-size:calc(13px * var(--ts,1));line-height:18px}
.eyebrow,.sec>.eyebrow,.sec-h .eyebrow,.sec-h h2{font-size:calc(13px * var(--ts,1));line-height:18px;font-weight:400;letter-spacing:.01em;text-transform:uppercase;color:var(--sub)}
/* righe: un solo filetto (prima c'erano bordo e riga sovrapposti), stessa tipografia in Posta e nelle altre liste */
.list>.row{border-bottom:0}
.list>.row:not(:last-child)::after{content:"";position:absolute;left:var(--sp-4);right:0;bottom:0;height:.5px;background:var(--sep)}
.row::after{position:absolute;left:var(--sp-4);right:0;bottom:0}
.list>.row:last-child::after{display:none}
.list>.imp-row{border-bottom:.5px solid var(--sep)}
.list>.imp-row:last-child{border-bottom:0}
.posta .row{padding:var(--sp-3) var(--sp-4);gap:var(--sp-3);min-height:var(--tap)}
.posta .row .tt{font-size:calc(16px * var(--ts,1));line-height:21px;font-weight:500}
.posta .row .ss{font-size:calc(13px * var(--ts,1));line-height:18px}
.row>.m{flex:1 1 0;min-width:0}
.row .chev{flex:none;width:20px;justify-content:flex-end;margin-left:auto}
.row .imp+.chev{margin-left:0}
/* Oggi: le righe "Poi" stanno in piu' contenitori; il filetto tra un gruppo e l'altro e' uno sfondo, non una pseudo-riga */
.sec>.list[data-pos="primo"] .row:last-child::after,.sec>.list[data-pos="mezzo"] .row:last-child::after{display:none}
.sec>.list[data-pos="primo"] .row:last-child,.sec>.list[data-pos="mezzo"] .row:last-child{background:linear-gradient(var(--sep),var(--sep)) var(--sp-4) 100%/calc(100% - var(--sp-4)) .5px no-repeat}
.sec>.list[data-pos="primo"] .row:has(.tile):last-child,.sec>.list[data-pos="mezzo"] .row:has(.tile):last-child{background-position:68px 100%;background-size:calc(100% - 68px) .5px}
/* barra delle schede: voce attiva con un solo accento, etichette leggibili */
.tab{font-size:calc(12px * var(--ts,1))}
.tab[aria-current="page"],.app>.tabbar .tab[aria-current="page"]{background:var(--tint-bg);color:var(--tint-fg);font-weight:600}
/* quattro voci: etichette corte, badge delle proposte aperte sulla voce Oggi */
.tab{position:relative;min-width:0}
.tab-badge{position:absolute;top:4px;left:calc(50% + 6px);min-width:16px;height:16px;padding:0 4px;box-sizing:border-box;border-radius:8px;background:var(--danger-fg);color:var(--bg);font-size:11px;line-height:16px;font-weight:700;text-align:center}
/* righe distruttive dei menu */
.row.danger .tt{color:var(--danger-fg)}
/* bersagli >= 44px: dove il disegno e' piu' piccolo si allarga l'area sensibile */
.row .btn,.drow .btn,.posta .pill,.chip-b{min-height:var(--tap)}
.clearx,.composer .icon-btn,.pillfield .send,.sheet.chatsheet .ch-h .icon-btn,.sheet.chatsheet .ch-h .link{position:relative}
.clearx::after,.composer .icon-btn::after,.pillfield .send::after,.sheet.chatsheet .ch-h .icon-btn::after,.sheet.chatsheet .ch-h .link::after{content:"";position:absolute;inset:-8px}
.toast-btn{min-height:var(--tap)}
/* azioni: la distruttiva sta staccata dalle normali, il primario e' sempre pieno */
.btn-row>.btn.danger:not(:first-child){margin-inline-start:var(--sp-3)}
.btn.primary{background:var(--accent);color:var(--on-accent)}
.btn.plain{background:var(--field);color:var(--accent)}
.btn.danger{background:var(--danger-bg);color:var(--danger-fg)}
/* barre fisse: restano dentro l'area che scorre */
.abar{box-shadow:var(--ombra)}
.selbar{bottom:0;background:var(--bg);padding:var(--sp-3) 0;border-top:.5px solid var(--sep)}
.selbar .n{flex:1 1 100%}
.selbar .btn{flex:1 1 auto}
.tabbar{box-shadow:var(--ombra)}
.abar button{font-size:calc(11px * var(--ts,1))}
/* blocchi a scomparsa (Strumenti, Altro da decidere): stessa scheda delle liste */
.page>.blocco>.blocco-h{background:var(--card);border-radius:var(--r-card);padding:var(--sp-2) var(--sp-4)}
.page>.blocco{gap:var(--sp-2)}
/* fogli: scorrono, non trascinano la pagina sotto, margine sicuro in basso */
.sheet{overscroll-behavior:contain;-webkit-overflow-scrolling:touch;gap:var(--sp-3);padding:var(--sp-2) var(--sp-4) calc(var(--sp-4) + env(safe-area-inset-bottom,0px))}
.sheet h2{font-size:calc(17px * var(--ts,1));line-height:22px;font-weight:600;text-align:center}
/* stati vuoti e caricamento */
.msg{padding:var(--sp-6) var(--sp-4);font-size:calc(15px * var(--ts,1));line-height:21px}
.msg:not(.err){background:var(--card);border-radius:var(--r-card)}
.sheet .msg:not(.err){background:transparent}
.spin{padding:var(--sp-6)}
`;
