// Updraft-Lernserver als normaler Node-Server (ohne Abhängigkeiten). Nutzt dieselbe Logik wie
// worker.js, nur mit einer JSON-Datei statt Cloudflare KV.
//   node server/server.mjs            (PORT=8787, DATA=server/data.json)
import http from 'node:http';
import fs from 'node:fs';
import worker from './worker.js';

const PORT = Number(process.env.PORT ?? 8787);
const FILE = process.env.DATA ?? new URL('./data.json', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
let store = {};
try { store = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { /* neu */ }
const expiry = new Map(); // Schlüssel mit Ablauf (Tageszähler)
let dirty = false;
const ANSWERS = {
  async get(k) {
    const e = expiry.get(k);
    if (e && e < Date.now()) { delete store[k]; expiry.delete(k); }
    return store[k] ?? null;
  },
  async put(k, v, o) {
    store[k] = v; dirty = true;
    if (o?.expirationTtl) expiry.set(k, Date.now() + o.expirationTtl * 1000);
  },
};
// Nur die Antwortlisten (a:…) bleiben auf der Platte, Tageszähler nicht.
setInterval(() => {
  for (const [k, e] of expiry) if (e < Date.now()) { delete store[k]; expiry.delete(k); }
  if (!dirty) return; dirty = false;
  const keep = Object.fromEntries(Object.entries(store).filter(([k]) => k.startsWith('a:')));
  try { fs.writeFileSync(FILE + '.tmp', JSON.stringify(keep)); fs.renameSync(FILE + '.tmp', FILE); } catch (e) { console.error(e); }
}, 5000).unref();

http.createServer(async (req, res) => {
  try {
    const chunks = []; let size = 0;
    for await (const c of req) { size += c.length; if (size > 4096) { res.writeHead(413).end(); return; } chunks.push(c); }
    const ip = req.headers['x-forwarded-for'] ?? req.socket.remoteAddress ?? 'x';
    const r = await worker.fetch(new Request(`http://x${req.url}`, {
      method: req.method, headers: { ...req.headers, 'x-forwarded-for': String(ip) },
      body: ['GET', 'HEAD', 'OPTIONS'].includes(req.method) ? undefined : Buffer.concat(chunks),
    }), { ANSWERS });
    res.writeHead(r.status, Object.fromEntries(r.headers));
    res.end(Buffer.from(await r.arrayBuffer()));
  } catch (e) { console.error(e); res.writeHead(500).end(); }
}).listen(PORT, () => console.log(`Updraft-Server auf Port ${PORT}`));
process.on('SIGINT', () => process.exit(0));
