// Cloudflare-Variante des Updraft-Lernservers. Logik: core.mjs.
// Der gesamte Zustand liegt in EINEM Durable Object («main»): Es verarbeitet alle Anfragen der Reihe nach
// und ist sofort konsistent. (Mit KV überschrieben sich gleichzeitige Worker gegenseitig die Freigaben.)
// Gratis-Plan: SQLite-Durable-Objects. Geheimnis: ADMIN_TOKEN.
import { createApp } from './core.mjs';

export class UpdraftState {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.written = new Map(); // Abschnitt → zuletzt gespeicherter Text (nur Geändertes neu schreiben)
    this.app = createApp({
      adminToken: env.ADMIN_TOKEN ?? '',
      store: {
        get: async () => {
          const all = await ctx.storage.list({ prefix: 's:' });
          if (!all.size) return null;
          const state = { pending: {}, approved: {}, rejected: {} };
          for (const [k, v] of all) {
            const [, section, lang] = k.split(':');
            state[section][lang] = JSON.parse(v);
            this.written.set(k, v);
          }
          return state;
        },
        set: async (state) => {
          const puts = {};
          for (const section of ['pending', 'approved', 'rejected'])
            for (const [lang, val] of Object.entries(state[section])) {
              const k = `s:${section}:${lang}`, text = JSON.stringify(val);
              if (this.written.get(k) !== text) { puts[k] = text; this.written.set(k, text); }
            }
          if (Object.keys(puts).length) await ctx.storage.put(puts);
        },
      },
    });
  }
  async fetch(req) {
    return this.app.handle(req, req.headers.get('x-client-ip') ?? 'x');
  }
}

export default {
  async fetch(req, env) {
    const headers = new Headers(req.headers);
    headers.set('x-client-ip', req.headers.get('cf-connecting-ip') ?? 'x'); // nur wir setzen das, nie der Client
    const body = ['GET', 'HEAD'].includes(req.method) ? undefined : await req.arrayBuffer();
    return env.STATE.get(env.STATE.idFromName('main')).fetch(new Request(req.url, { method: req.method, headers, body }));
  },
};
