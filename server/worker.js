// Gemeinsamer Antwort-Speicher für Updraft (Cloudflare Worker + KV-Namespace «ANSWERS»).
// NICHT eingerichtet: Konto, KV und Deploy macht der Nutzer selbst (siehe server/README.md).
// POST /report  {lang, cat, text}   → zählt eine Meldung (einmal pro Gerät/IP und Antwort und Tag)
// GET  /answers?lang=de             → {cat: {key: {t, n}}} nur mit n >= MIN
const LANGS = ['de', 'en', 'fr', 'es', 'it', 'pt', 'nl', 'pl', 'tr', 'ru'];
const MIN = 3;               // ab so vielen verschiedenen Geräten sichtbar
const MAX_PER_LANG = 20000;  // Obergrenze gegen Müll
const BLOCK = ['fuck', 'shit', 'nazi', 'hitler', 'porn', 'sex', 'arsch', 'scheiss', 'fotze', 'hure', 'nutte', 'wichser'];

const norm = (s) => s.toLowerCase().replace(/ß/g, 'ss').replace(/ł/g, 'l').replace(/ı/g, 'i').replace(/ё/g, 'е').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', ...cors } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

    if (req.method === 'GET' && url.pathname === '/answers') {
      const lang = url.searchParams.get('lang');
      if (!LANGS.includes(lang)) return json({ error: 'lang' }, 400);
      const all = JSON.parse((await env.ANSWERS.get('a:' + lang)) ?? '{}');
      const out = {};
      for (const [cat, m] of Object.entries(all)) {
        for (const [k, v] of Object.entries(m)) if (v.n >= MIN) (out[cat] ??= {})[k] = v;
      }
      return json(out);
    }

    if (req.method === 'POST' && url.pathname === '/report') {
      let b; try { b = await req.json(); } catch { return json({ error: 'json' }, 400); }
      const { lang, cat, text } = b ?? {};
      if (!LANGS.includes(lang) || typeof cat !== 'string' || !/^[a-z]{2,20}$/.test(cat) || typeof text !== 'string') return json({ error: 'fields' }, 400);
      const clean = text.trim().slice(0, 40), key = norm(clean);
      if (key.length < 2 || key.length > 40 || BLOCK.some((x) => key.includes(x))) return json({ ok: false });
      if (!/\p{L}/u.test(key) || /(.)\1{3,}/u.test(key)) return json({ ok: false }); // Tastaturgekritzel

      // eine Meldung pro IP, Antwort und Tag; höchstens 40 Meldungen pro IP und Tag
      const ip = (req.headers.get('cf-connecting-ip') ?? req.headers.get('x-forwarded-for') ?? 'x').split(',')[0].trim();
      const day = new Date().toISOString().slice(0, 10);
      const seenKey = `s:${day}:${ip}:${lang}:${cat}:${key}`;
      if (await env.ANSWERS.get(seenKey)) return json({ ok: true, dup: true });
      const nKey = `n:${day}:${ip}`;
      const used = Number((await env.ANSWERS.get(nKey)) ?? 0);
      if (used >= 40) return json({ error: 'rate' }, 429);
      await env.ANSWERS.put(seenKey, '1', { expirationTtl: 86400 });
      await env.ANSWERS.put(nKey, String(used + 1), { expirationTtl: 86400 });

      const all = JSON.parse((await env.ANSWERS.get('a:' + lang)) ?? '{}');
      const total = Object.values(all).reduce((s, m) => s + Object.keys(m).length, 0);
      const m = (all[cat] ??= {});
      if (!m[key] && total >= MAX_PER_LANG) return json({ ok: false });
      m[key] = { t: m[key]?.t ?? clean, n: (m[key]?.n ?? 0) + 1 };
      await env.ANSWERS.put('a:' + lang, JSON.stringify(all)); // einfach gehalten; bei sehr vielen Spielern auf D1/Durable Objects wechseln
      return json({ ok: true });
    }
    return json({ error: 'not found' }, 404);
  },
};
