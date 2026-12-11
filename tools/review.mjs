// Von Hand neue Antworten prüfen (gleicher Zugang wie der geplante Job).
//   node tools/review.mjs            geht die Warteschlange Wort für Wort durch
//   node tools/review.mjs stats      Zahlen je Sprache
//   node tools/review.mjs list       Warteschlange nur anzeigen
//   node tools/review.mjs remove de animal Quokka     freigegebenes Wort wieder entfernen
// Zugang: ~/.updraft/config.json (url) und ~/.updraft/admin-token.txt – nie weitergeben.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline/promises';

const dir = path.join(os.homedir(), '.updraft');
const url = JSON.parse(fs.readFileSync(path.join(dir, 'config.json'), 'utf8')).url;
const token = fs.readFileSync(path.join(dir, 'admin-token.txt'), 'utf8').trim();
const api = async (p, body) => {
  const r = await fetch(url + p, { method: body ? 'POST' : 'GET', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw new Error(`${p}: ${r.status}`);
  return r.json();
};
const LANGS = ['de', 'en', 'fr', 'es', 'it', 'pt', 'nl', 'pl', 'tr', 'ru'];
const N = { h: 15, m: 6, s: 3 }; // häufig / mittel / selten
const cmd = process.argv[2];

if (cmd === 'stats') {
  const s = await api('/admin/stats');
  for (const [l, v] of Object.entries(s)) console.log(l.padEnd(3), `wartet ${v.pending}`.padEnd(12), `freigegeben ${v.approved}`.padEnd(18), `abgelehnt ${v.rejected}`);
} else if (cmd === 'remove') {
  const [lang, cat, ...text] = process.argv.slice(3);
  console.log(JSON.stringify((await api('/admin/decide', { actions: [{ op: 'remove', lang, cat, text: text.join(' ') }] })).results[0]));
} else {
  const { total, items } = await api('/admin/pending?limit=500');
  console.log(`${total} Wort/Wörter in der Warteschlange.\n`);
  if (cmd === 'list' || !total) {
    for (const i of items) console.log(`${i.lang}  ${i.cat.padEnd(10)} ${i.text}  (${i.count}×)`);
  } else {
    const rl = readline.createInterface({ input: process.stdin });
    const lines = rl[Symbol.asyncIterator]();
    const ask = async (q) => { process.stdout.write(q); const { value, done } = await lines.next(); if (done) { process.stdout.write(String.fromCharCode(10)); return 'q'; } return value; };
    let done = 0;
    for (const [idx, i] of items.entries()) {
      console.log(`\n[${idx + 1}/${items.length}]  Sprache ${i.lang} · Frage-Art «${i.cat}» · «${i.text}» · ${i.count}× gemeldet`);
      const a = (await ask('  a = aufnehmen   u = in andere Kategorie   r = ablehnen   Enter = später   q = Ende : ')).trim().toLowerCase();
      if (a === 'q') break;
      const actions = [];
      if (a === 'a' || a === 'u') {
        let cat = i.cat, from;
        if (a === 'u') {
          cat = (await ask('  neue Kategorie (z. B. pizza, fruit, animal, country): ')).trim();
          from = { lang: i.lang, cat: i.cat, text: i.text };
        }
        const h = (await ask('  Wie bekannt? h = jeder kennt es (wenig Punkte), m = mittel, s = selten (viele Punkte) [s]: ')).trim().toLowerCase() || 's';
        actions.push({ op: 'approve', lang: i.lang, cat, text: i.text, n: N[h] ?? 3, from });
        const tr = (await ask(`  Übersetzungen, z. B. de=Hund,fr=chien (Enter = keine; Sprachen: ${LANGS.join(' ')}): `)).trim();
        for (const part of tr.split(',').filter(Boolean)) {
          const [l, ...w] = part.split('=');
          if (LANGS.includes(l.trim()) && w.join('=').trim()) actions.push({ op: 'approve', lang: l.trim(), cat, text: w.join('=').trim(), n: N[h] ?? 3 });
          else console.log(`  (übersprungen: «${part}»)`);
        }
      } else if (a === 'r') actions.push({ op: 'reject', lang: i.lang, cat: i.cat, text: i.text });
      else continue;
      const res = (await api('/admin/decide', { actions })).results;
      for (const r of res) console.log('  →', r.error ? `FEHLER ${r.error}` : `${r.done} ${r.lang}/${r.cat}/${r.text}`);
      done += res.length;
    }
    rl.close();
    console.log(`\nFertig, ${done} Eintrag/Einträge erledigt.`);
  }
}
