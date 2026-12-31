// Offline-first: the app shell and curriculum data are cached on first visit, then served from the cache.
// Data files are refreshed in the background so new curriculum content arrives when online.
const V = 'littleverse-v5';
const DATA = ['stages', 'categories', 'objectives', 'learning_paths', 'references', 'activities', 'books', 'reading_goals', 'daily_plans', 'weekly_plans',
  'planning_rules', 'personalization_rules', 'talent_discovery', 'sel_modules', 'curiosity_paths', 'safety_guidelines', 'safety_standards', 'book_guide', 'food_plans'].map(f => `data/${f}.json`);
const SHELL = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/data.js', 'js/engine.js', 'js/store.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', ...DATA];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    if (u.pathname.includes('/data/')) return hit ? (e.waitUntil(net), hit) : net;
    return hit || net;
  }));
});
