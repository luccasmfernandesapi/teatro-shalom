// Service worker: guarda o site e as cifras no aparelho para funcionar sem internet.
// Estratégia: responde do cache na hora e atualiza em segundo plano (stale-while-revalidate).
const CACHE = 'cifras-natal-v1';
const ARQUIVOS = [
  './', 'index.html', 'cifra.js', 'logo-branco.png', 'manifest.webmanifest', 'icone-192.png',
  'cifras/musicas.json', 'cifras/roteiro.txt',
  'cifras/01-natal-no-egito.txt', 'cifras/02-foi-deus.txt', 'cifras/03-voce-nao-e-daqui.txt',
  'cifras/04-principe-da-paz.txt', 'cifras/05-cancao-de-aniversario.txt',
  'cifras/06-a-historia-do-natal-em-cancao.txt', 'cifras/07-sim.txt', 'cifras/08-oh-farao.txt',
  'cifras/09-um-bebe.txt', 'cifras/10-natal-no-egito-final.txt'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const proprio = url.origin === location.origin;
  const fonte = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!proprio && !fonte) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const guardado = await c.match(e.request, { ignoreSearch: proprio });
    const rede = fetch(e.request).then((r) => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; })
      .catch(() => guardado);
    return guardado || rede;
  }));
});
