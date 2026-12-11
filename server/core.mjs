// Gemeinsame Logik des Updraft-Lernservers (läuft als Node-Server und als Cloudflare Worker).
//
// Ablauf:
//   Spieler  → POST /report            neue Antwort landet in der WARTESCHLANGE (pending), für niemanden sichtbar
//   Prüf-Job → GET  /admin/pending      holt die Warteschlange
//   Prüf-Job → POST /admin/decide       gibt frei (auch in anderen Sprachen), sortiert um oder löscht
//   Spiel    → GET  /answers?lang=de    liefert NUR freigegebene Wörter
//
// Der Speicher ist austauschbar: store = { get(): Promise<object|null>, set(obj): Promise<void> }.

export const LANGS = ['de', 'en', 'fr', 'es', 'it', 'pt', 'nl', 'pl', 'tr', 'ru'];
export const CATS = ['animal', 'fruit', 'vegetable', 'country', 'capital', 'color', 'pizza', 'noodle', 'sport', 'instrument', 'drink', 'dessert', 'fastfood', 'subject', 'job', 'bird', 'seaanimal', 'insect', 'flower', 'tree', 'body', 'clothing', 'furniture', 'kitchen', 'tool', 'vehicle', 'pet', 'farm', 'dog', 'boardgame', 'planet', 'weather', 'spice', 'breakfast', 'candy', 'icecream', 'bread', 'soup', 'gem', 'river', 'eucity', 'language', 'dance', 'genre', 'hobby', 'emotion', 'shape', 'school', 'bathroom', 'camping', 'garden', 'toy', 'fairy', 'dinosaur', 'africa', 'boyname', 'girlname', 'currency', 'hospital', 'office', 'beach', 'christmas', 'mountain', 'superpower', 'holiday'];

const MAX_PENDING_PER_LANG = 3000;
const MAX_APPROVED_PER_LANG = 20000;
const PER_IP_PER_DAY = 40;
const BLOCK = ['fuck', 'shit', 'nazi', 'hitler', 'porn', 'sex', 'arsch', 'scheiss', 'fotze', 'hure', 'nutte', 'wichser'];

export const norm = (s) => s.toLowerCase().replace(/ß/g, 'ss').replace(/ł/g, 'l').replace(/ı/g, 'i').replace(/ё/g, 'е').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type, authorization' };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', ...cors } });

const empty = () => ({ pending: {}, approved: {}, rejected: {} }); // je lang → cat → key → {t, n, at}

export function createApp({ store, adminToken = '', clock = () => Date.now() }) {
  let state = null;
  const seen = new Map(); // «Tag|IP|lang|cat|key» → 1 (nur im Arbeitsspeicher)
  const perIp = new Map();

  async function load() {
    if (!state) state = (await store.get()) ?? empty();
    for (const k of ['pending', 'approved', 'rejected']) state[k] ??= {};
    return state;
  }
  const save = () => store.set(state);
  const count = (tree) => Object.values(tree ?? {}).reduce((s, m) => s + Object.keys(m).length, 0);
  const day = () => new Date(clock()).toISOString().slice(0, 10);

  function cleanText(text) {
    if (typeof text !== 'string') return null;
    const clean = text.trim().replace(/\s+/g, ' ').slice(0, 40);
    const key = norm(clean);
    if (key.length < 2 || key.length > 40) return null;
    if (BLOCK.some((x) => key.includes(x))) return null;
    if (!/\p{L}/u.test(key) || /(.)\1{3,}/u.test(key)) return null;
    return { clean, key };
  }

  function isAdmin(req) {
    if (!adminToken) return false;
    const h = req.headers.get('authorization') ?? '';
    // gleich lange Prüfung, damit die Zeit nichts verrät
    const want = `Bearer ${adminToken}`;
    if (h.length !== want.length) return false;
    let d = 0;
    for (let i = 0; i < want.length; i++) d |= h.charCodeAt(i) ^ want.charCodeAt(i);
    return d === 0;
  }

  async function handle(req, ip = 'x') {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    const s = await load();

    // ---------- öffentlich ----------
    if (req.method === 'GET' && url.pathname === '/answers') {
      const lang = url.searchParams.get('lang');
      if (!LANGS.includes(lang)) return json({ error: 'lang' }, 400);
      return json(s.approved[lang] ?? {}); // nur Geprüftes
    }

    if (req.method === 'POST' && url.pathname === '/report') {
      let b; try { b = await req.json(); } catch { return json({ error: 'json' }, 400); }
      const { lang, cat, text } = b ?? {};
      if (!LANGS.includes(lang) || !CATS.includes(cat)) return json({ error: 'fields' }, 400);
      const c = cleanText(text);
      if (!c) return json({ ok: false });
      if (s.rejected[lang]?.[c.key]) return json({ ok: true, known: 'rejected' });
      if (s.approved[lang]?.[cat]?.[c.key]) return json({ ok: true, known: 'approved' });

      const d = day();
      const seenKey = `${d}|${ip}|${lang}|${cat}|${c.key}`;
      if (seen.has(seenKey)) return json({ ok: true, dup: true });
      const ipKey = `${d}|${ip}`;
      const used = perIp.get(ipKey) ?? 0;
      if (used >= PER_IP_PER_DAY) return json({ error: 'rate' }, 429);
      if (seen.size > 50000) { seen.clear(); perIp.clear(); } // Speicher klein halten
      seen.set(seenKey, 1); perIp.set(ipKey, used + 1);

      const p = (s.pending[lang] ??= {});
      const m = (p[cat] ??= {});
      if (!m[c.key] && count(p) >= MAX_PENDING_PER_LANG) return json({ ok: false });
      m[c.key] = { t: m[c.key]?.t ?? c.clean, n: (m[c.key]?.n ?? 0) + 1, at: m[c.key]?.at ?? clock() };
      await save();
      return json({ ok: true });
    }

    // ---------- nur für den Prüf-Job ----------
    if (url.pathname.startsWith('/admin/')) {
      if (!adminToken) return json({ error: 'not found' }, 404);
      if (!isAdmin(req)) return json({ error: 'auth' }, 401);

      if (req.method === 'GET' && url.pathname === '/admin/pending') {
        const limit = Math.min(500, Number(url.searchParams.get('limit') ?? 200) || 200);
        const items = [];
        for (const [lang, cats] of Object.entries(s.pending))
          for (const [cat, m] of Object.entries(cats))
            for (const [key, v] of Object.entries(m)) items.push({ lang, cat, key, text: v.t, count: v.n, at: v.at });
        items.sort((a, b) => b.count - a.count || a.at - b.at);
        return json({ total: items.length, items: items.slice(0, limit) });
      }

      if (req.method === 'GET' && url.pathname === '/admin/stats') {
        const per = {};
        for (const l of LANGS) per[l] = { pending: count(s.pending[l]), approved: count(s.approved[l]), rejected: Object.keys(s.rejected[l] ?? {}).length };
        return json(per);
      }

      if (req.method === 'POST' && url.pathname === '/admin/decide') {
        let b; try { b = await req.json(); } catch { return json({ error: 'json' }, 400); }
        if (!Array.isArray(b?.actions) || b.actions.length > 500) return json({ error: 'actions' }, 400);
        const out = [];
        for (const a of b.actions) out.push(await decide(s, a));
        await save();
        return json({ results: out });
      }
    }
    return json({ error: 'not found' }, 404);
  }

  /**
   * approve: {op:'approve', lang, cat, text, n?, from?:{lang,cat,text}}  nimmt ein Wort auf (n 3 = selten, 6 = mittel, 15 = häufig)
   *          mit `from` wird dabei der Eintrag in der Warteschlange entfernt (Umsortieren / Übersetzen).
   * reject:  {op:'reject', lang, cat, text}  löscht aus der Warteschlange und merkt sich das Wort als «nein».
   * drop:    {op:'drop', lang, cat, text}    löscht aus der Warteschlange, ohne es zu sperren (z. B. «prüfen später»).
   * remove:  {op:'remove', lang, cat, text}  nimmt ein bereits freigegebenes Wort wieder heraus (Korrektur).
   */
  async function decide(s, a) {
    const ok = (r) => ({ ...a, ...r });
    if (!a || !LANGS.includes(a.lang) || typeof a.text !== 'string') return ok({ error: 'fields' });
    const c = cleanText(a.text);
    if (!c) return ok({ error: 'text' });
    const removePending = (lang, cat, key) => {
      const m = s.pending[lang]?.[cat];
      if (m && m[key]) { delete m[key]; if (!Object.keys(m).length) delete s.pending[lang][cat]; return true; }
      return false;
    };
    if (a.op === 'approve') {
      if (!CATS.includes(a.cat)) return ok({ error: 'cat' });
      const n = [3, 6, 15].includes(a.n) ? a.n : 3;
      if (count(s.approved[a.lang]) >= MAX_APPROVED_PER_LANG) return ok({ error: 'full' });
      ((s.approved[a.lang] ??= {})[a.cat] ??= {})[c.key] = { t: c.clean, n };
      if (s.rejected[a.lang]) delete s.rejected[a.lang][c.key];
      removePending(a.lang, a.cat, c.key); // das gleiche Wort in der gleichen Kategorie ist erledigt
      if (a.from) {
        const f = cleanText(a.from.text ?? '');
        if (f && LANGS.includes(a.from.lang) && CATS.includes(a.from.cat)) removePending(a.from.lang, a.from.cat, f.key);
      }
      return ok({ done: 'approved' });
    }
    if (a.op === 'reject' || a.op === 'drop') {
      if (!CATS.includes(a.cat)) return ok({ error: 'cat' });
      const had = removePending(a.lang, a.cat, c.key);
      if (a.op === 'reject') (s.rejected[a.lang] ??= {})[c.key] = 1;
      return ok({ done: a.op, had });
    }
    if (a.op === 'remove') { // ein freigegebenes Wort wieder entfernen (Korrektur)
      if (!CATS.includes(a.cat)) return ok({ error: 'cat' });
      const m = s.approved[a.lang]?.[a.cat];
      if (!m || !m[c.key]) return ok({ done: 'remove', had: false });
      delete m[c.key]; if (!Object.keys(m).length) delete s.approved[a.lang][a.cat];
      return ok({ done: 'remove', had: true });
    }
    return ok({ error: 'op' });
  }

  return { handle, _state: () => state };
}
