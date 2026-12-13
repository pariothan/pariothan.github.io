// Serves the unlocked demo's files from the browser's cache. Nothing here is fetched from the network.
const PREFIX = 'private-demo-';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
// Media elements ask for a single range, sometimes relative to the end of the file.
// For unsupported range syntax the complete, cached response is still valid.
async function mediaRange(hit, header) {
  const range = /^bytes=(\d*)-(\d*)$/i.exec(header);
  if (!range || (!range[1] && !range[2])) return hit;
  const blob = await hit.blob();
  const start = range[1] ? Number(range[1]) : Math.max(0, blob.size - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]), blob.size - 1) : blob.size - 1;
  if (start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${blob.size}` } });
  }
  const headers = new Headers(hit.headers);
  headers.set('Content-Range', `bytes ${start}-${end}/${blob.size}`);
  headers.set('Content-Length', String(end - start + 1));
  headers.set('Accept-Ranges', 'bytes');
  return new Response(blob.slice(start, end + 1), { status: 206, headers });
}

self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  const base = new URL('./app/', self.registration.scope);
  if (u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return;
  e.respondWith((async () => {
    const want = u.origin + (u.pathname === base.pathname ? base.pathname + 'index.html' : u.pathname);
    for (const name of await caches.keys()) {
      if (!name.startsWith(PREFIX)) continue;
      const hit = await (await caches.open(name)).match(want);
      if (!hit) continue;
      return mediaRange(hit, e.request.headers.get('range') || '');
    }
    // not unlocked on this device: back to the door
    return Response.redirect(self.registration.scope, 302);
  })());
});
