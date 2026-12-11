// Updraft-Lernserver als normaler Node-Server (ohne Zusatzpakete). Logik: core.mjs.
//   node server/server.mjs      (PORT=8787, DATA=server/data.json, ADMIN_TOKEN=geheim)
import http from 'node:http';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createApp } from './core.mjs';

export function fileStore(file) {
  let timer = null, latest = null;
  const flush = () => { timer = null; try { fs.writeFileSync(file + '.tmp', JSON.stringify(latest)); fs.renameSync(file + '.tmp', file); } catch (e) { console.error(e); } };
  return {
    async get() { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } },
    async set(obj) { latest = obj; if (!timer) timer = setTimeout(flush, 1000); },
    flush() { if (timer) { clearTimeout(timer); flush(); } },
  };
}

export function start({ port = 8787, file, adminToken = '' } = {}) {
  const store = fileStore(file ?? fileURLToPath(new URL('./data.json', import.meta.url)));
  const app = createApp({ store, adminToken });
  const server = http.createServer(async (req, res) => {
    try {
      const chunks = []; let size = 0;
      for await (const c of req) { size += c.length; if (size > 65536) { res.writeHead(413).end(); return; } chunks.push(c); }
      const ip = String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress ?? 'x').split(',')[0].trim();
      const r = await app.handle(new Request(`http://x${req.url}`, {
        method: req.method, headers: req.headers,
        body: ['GET', 'HEAD', 'OPTIONS'].includes(req.method) ? undefined : Buffer.concat(chunks),
      }), ip);
      res.writeHead(r.status, Object.fromEntries(r.headers));
      res.end(Buffer.from(await r.arrayBuffer()));
    } catch (e) { console.error(e); res.writeHead(500).end(); }
  });
  server.on('close', () => store.flush());
  return new Promise((resolve) => server.listen(port, () => resolve(server)));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const s = await start({ port: Number(process.env.PORT ?? 8787), file: process.env.DATA, adminToken: process.env.ADMIN_TOKEN ?? '' });
  console.log(`Updraft-Server auf Port ${s.address().port}${process.env.ADMIN_TOKEN ? '' : ' (ohne Admin-Zugang: ADMIN_TOKEN fehlt)'}`);
  process.on('SIGINT', () => { s.close(); process.exit(0); });
  process.on('SIGTERM', () => { s.close(); process.exit(0); });
}
