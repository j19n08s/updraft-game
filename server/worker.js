// Cloudflare-Worker-Variante (Speicher: KV-Namespace «ANSWERS», Geheimnis: ADMIN_TOKEN). Logik: core.mjs.
// Dauerhaft und gratis; KV erlaubt am Tag rund 1000 Schreibvorgänge, für die Warteschlange reicht das.
import { createApp } from './core.mjs';

let app = null;
export default {
  async fetch(req, env) {
    app ??= createApp({
      adminToken: env.ADMIN_TOKEN ?? '',
      store: {
        get: async () => JSON.parse((await env.ANSWERS.get('state')) ?? 'null'),
        set: (o) => env.ANSWERS.put('state', JSON.stringify(o)),
      },
    });
    return app.handle(req, req.headers.get('cf-connecting-ip') ?? 'x');
  },
};
