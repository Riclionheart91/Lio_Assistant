/* Service worker di Lio: notifiche push + cache dei file statici (stale-while-revalidate).
 * - Cache "lio-static-<versione>", dove <versione> viene da versione.json (se non c'e', "0").
 * - Cambiata la versione, le cache vecchie si cancellano. versione.json non si mette MAI in cache: lo legge
 *   lio_extra_aggiorna.js (banner "Nuova versione") con cache no-store.
 * - File con ?v=<12 esadecimali> (messo da lio_main.js): il contenuto per quell'indirizzo non cambia, quindi cache-first.
 * - File senza versione (es. lio.html, icone): stale-while-revalidate, rispondo dalla cache e aggiorno in background.
 * - Non si tocca: richieste non GET, altre origini, ?v=<timestamp> (modalita' Home Assistant), tutto cio' che non e' un file statico. */
const PREFISSO = 'lio-static-';
const ESTENSIONI = /\.(js|css|html|png|svg|ico|webmanifest|woff2?)$/i;
const VERSIONE_HEX = /[?&]v=[0-9a-f]{12}(?![0-9a-f])/;
const VERSIONE_TEMPO = /[?&]v=\d{13}(?!\d)/;
const CONTROLLO_MS = 5 * 60 * 1000;
let nomeCache = null;      // cache corrente (si ricava da versione.json o da quella gia' presente)
let ultimoControllo = 0;

/* Decide se e come gestire una richiesta. Ritorna 'cache-first' | 'swr' | null (non gestire). Esportata per i test. */
function strategia(req, origine) {
  if (!req || req.method !== 'GET' || req.headers && req.headers.get && req.headers.get('range')) return null;
  let u; try { u = new URL(req.url); } catch (e) { return null; }
  if (u.origin !== origine) return null;
  if (/(^|\/)versione\.json$/.test(u.pathname)) return null;
  if (VERSIONE_TEMPO.test(u.search)) return null;
  const nav = req.mode === 'navigate';
  if (!nav && !ESTENSIONI.test(u.pathname)) return null;
  if (!nav && VERSIONE_HEX.test(u.search)) return 'cache-first';
  return 'swr';
}
/* Chiave di cache: per le pagine si ignora la query (es. ?code=... del login). */
function chiave(req) {
  const u = new URL(req.url);
  return req.mode === 'navigate' ? u.origin + u.pathname : u.href;
}
async function leggiVersione() {
  try {
    const r = await fetch('versione.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return null;
    const d = await r.json();
    const v = d && (d.versione != null ? d.versione : d.version);
    return v == null ? null : String(v);
  } catch (e) { return null; }
}
/* Allinea la cache alla versione corrente e cancella le altre. Senza rete non cambia nulla. */
async function allinea() {
  ultimoControllo = Date.now();
  const v = await leggiVersione();
  const attuale = v ? PREFISSO + v : null;
  const nomi = (await caches.keys()).filter((n) => n.startsWith(PREFISSO));
  if (attuale) nomeCache = attuale;
  else if (!nomeCache) nomeCache = nomi[0] || PREFISSO + '0';
  await Promise.all(nomi.filter((n) => n !== nomeCache).map((n) => caches.delete(n)));
}
async function rispondi(event, tipo) {
  const req = event.request;
  if (!nomeCache) await allinea();
  const cache = await caches.open(nomeCache);
  const k = chiave(req);
  const trovata = await cache.match(k);
  const rete = () => fetch(req).then((r) => {
    if (r && r.status === 200 && r.type === 'basic') { try { cache.put(k, r.clone()); } catch (e) { /* ignora */ } }
    return r;
  });
  if (trovata) {
    if (tipo === 'swr') event.waitUntil(rete().catch(() => {}));
    if (Date.now() - ultimoControllo > CONTROLLO_MS) event.waitUntil(allinea().catch(() => {}));
    return trovata;
  }
  return rete();
}

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(allinea().catch(() => {}).then(() => self.clients.claim())));
self.addEventListener('fetch', (event) => {
  const tipo = strategia(event.request, self.location.origin);
  if (tipo) event.respondWith(rispondi(event, tipo).catch(() => fetch(event.request)));
});
if (typeof module !== 'undefined') module.exports = { strategia, chiave, PREFISSO };

self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = { testo: event.data ? event.data.text() : '' }; }
  const titolo = String(d.titolo || 'Lio').slice(0, 120);
  event.waitUntil(self.registration.showNotification(titolo, {
    body: String(d.testo || '').slice(0, 300),
    tag: d.tag || undefined,
    icon: 'icon-180.png',
    data: { url: d.url || './' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil((async () => {
    const schede = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of schede) {
      if ('focus' in c) { try { return await c.focus(); } catch (e) { /* prova la successiva */ } }
    }
    if (self.clients.openWindow) return self.clients.openWindow(url);
  })());
});
