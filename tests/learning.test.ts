import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { start } from '../server/server.mjs';
import { allQuestions, judge } from '../src/quiz.ts';
import { syncLearned, reportAnswer } from '../src/learn.ts';

const TOKEN = 'test-token-123';
const file = path.join(os.tmpdir(), `updraft-learn-${process.pid}.json`);
fs.rmSync(file, { force: true });

let server: any, base = '';
async function boot() {
  server = await start({ port: 0, file, adminToken: TOKEN });
  base = `http://127.0.0.1:${server.address().port}`;
  (globalThis as any).__LEARN_URL = base;
}
const stop = () => new Promise<void>((r) => server.close(() => r()));
const admin = (p: string, body?: unknown, token = TOKEN) =>
  fetch(base + p, { method: body ? 'POST' : 'GET', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }).then(async (r) => ({ status: r.status, body: await r.json() as any }));
const report = (lang: string, cat: string, text: string, ip = '1.1.1.1') =>
  fetch(base + '/report', { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': ip }, body: JSON.stringify({ lang, cat, text }) }).then((r) => r.json() as Promise<any>);
const answers = (lang: string) => fetch(`${base}/answers?lang=${lang}`).then((r) => r.json() as Promise<any>);
const q = (lang: string, cat: string) => allQuestions(lang).find((x) => x.cat === cat && x.mode === 'all')!;

test('Start: Server antwortet, Admin ohne Token gesperrt', async () => {
  await boot();
  assert.deepEqual(await answers('en'), {});
  assert.equal((await admin('/admin/pending', undefined, 'falsch')).status, 401);
  const none = await fetch(base + '/admin/pending');
  assert.equal(none.status, 401);
});

test('Neues Wort landet in der Warteschlange und ist für andere NICHT sichtbar', async () => {
  const before = judge('en', q('en', 'animal'), 'quokka', 0);
  assert.equal(before.kind, 'own'); // nicht in der Liste
  reportAnswer('en', 'animal', 'Quokka'); // wie im Spiel
  await new Promise((r) => setTimeout(r, 300));
  const p = await admin('/admin/pending');
  assert.equal(p.body.total, 1);
  assert.equal(p.body.items[0].key, 'quokka');
  assert.equal(p.body.items[0].count, 1);
  assert.deepEqual(await answers('en'), {}); // nichts öffentlich, auch nicht bei mehreren Geräten
  for (const ip of ['2.2.2.2', '3.3.3.3', '4.4.4.4']) await report('en', 'animal', 'Quokka', ip);
  assert.deepEqual(await answers('en'), {});
  assert.equal((await admin('/admin/pending')).body.items[0].count, 4);
});

test('Gleiches Gerät zählt nicht doppelt, ungültige Meldungen werden abgelehnt', async () => {
  assert.equal((await report('en', 'animal', 'Okapi', '5.5.5.5')).ok, true);
  assert.equal((await report('en', 'animal', 'Okapi', '5.5.5.5')).dup, true);
  assert.equal((await report('en', 'animal', 'fuck')).ok, false);
  assert.equal((await report('en', 'animal', 'aaaaaa')).ok, false);
  assert.equal((await report('en', 'animal', 'x')).ok, false);
  assert.equal((await report('xx', 'animal', 'Okapi')).error, 'fields');
  assert.equal((await report('en', 'nonsense', 'Okapi')).error, 'fields');
});

test('Freigeben + Übersetzen: Wort gilt danach für alle, auch in anderen Sprachen', async () => {
  const r = await admin('/admin/decide', { actions: [
    { op: 'approve', lang: 'en', cat: 'animal', text: 'Quokka', n: 3 },
    { op: 'approve', lang: 'de', cat: 'animal', text: 'Quokka', n: 3 },
    { op: 'approve', lang: 'tr', cat: 'animal', text: 'Quokka', n: 3 },
    { op: 'approve', lang: 'ru', cat: 'animal', text: 'Квокка', n: 3 },
  ] });
  assert.ok(r.body.results.every((x: any) => x.done === 'approved'));
  assert.ok(!(await admin('/admin/pending')).body.items.some((i: any) => i.key === 'quokka')); // aus der Warteschlange
  assert.equal((await answers('de')).animal.quokka.n, 3);

  // ein anderes Gerät startet das Spiel und holt die Liste
  await syncLearned('de');
  const de = judge('de', q('de', 'animal'), 'quokka', 0);
  assert.equal(de.kind, 'listed');
  assert.equal(de.points, 70); // «Rarität» (n=3 → Stufe 3), nie Unikat
  await syncLearned('ru');
  assert.equal(judge('ru', q('ru', 'animal'), 'квокка', 0).kind, 'listed');
  await syncLearned('tr');
  assert.equal(judge('tr', q('tr', 'animal'), 'quokka', 0).kind, 'listed');
  // eine Sprache ohne Übersetzung kennt es weiterhin nicht
  await syncLearned('fr');
  assert.equal(judge('fr', q('fr', 'animal'), 'quokka', 0).kind, 'own');
});

test('Häufige Wörter geben weniger Punkte als seltene (n=15 / 6 / 3)', async () => {
  await admin('/admin/decide', { actions: [
    { op: 'approve', lang: 'en', cat: 'animal', text: 'Hamsterx', n: 15 },
    { op: 'approve', lang: 'en', cat: 'animal', text: 'Wombatx', n: 6 },
    { op: 'approve', lang: 'en', cat: 'animal', text: 'Numbatx', n: 3 },
  ] });
  await syncLearned('en');
  const pts = (w: string) => judge('en', q('en', 'animal'), w, 0).points;
  assert.ok(pts('hamsterx') < pts('wombatx') && pts('wombatx') < pts('numbatx'), `${pts('hamsterx')} ${pts('wombatx')} ${pts('numbatx')}`);
});

test('Umsortieren: passt in eine andere Frage, wird dort aufgenommen', async () => {
  await report('en', 'animal', 'Margherita', '6.6.6.6');
  const r = await admin('/admin/decide', { actions: [{ op: 'approve', lang: 'en', cat: 'pizza', text: 'Margherita', n: 15, from: { lang: 'en', cat: 'animal', text: 'Margherita' } }] });
  assert.equal(r.body.results[0].done, 'approved');
  const pend = (await admin('/admin/pending')).body.items;
  assert.ok(!pend.some((i: any) => i.key === 'margherita'));
  assert.equal((await answers('en')).pizza.margherita.n, 15);
});

test('Ablehnen: Wort verschwindet, wird gesperrt und nicht erneut angenommen', async () => {
  await report('en', 'animal', 'Blorptastic', '7.7.7.7');
  const r = await admin('/admin/decide', { actions: [{ op: 'reject', lang: 'en', cat: 'animal', text: 'Blorptastic' }] });
  assert.equal(r.body.results[0].had, true);
  assert.equal((await report('en', 'animal', 'Blorptastic', '8.8.8.8')).known, 'rejected');
  assert.ok(!(await admin('/admin/pending')).body.items.some((i: any) => i.key === 'blorptastic'));
  assert.ok(!JSON.stringify(await answers('en')).includes('blorptastic'));
});

test('Admin: ungültige Aktionen werden gemeldet, nichts geht kaputt', async () => {
  const r = await admin('/admin/decide', { actions: [{ op: 'approve', lang: 'en', cat: 'xyz', text: 'Foo' }, { op: 'boom', lang: 'en', cat: 'animal', text: 'Foo' }, { op: 'approve', lang: 'zz', cat: 'animal', text: 'Foo' }] });
  assert.deepEqual(r.body.results.map((x: any) => x.error), ['cat', 'op', 'fields']);
  const s = await admin('/admin/stats');
  assert.ok(s.body.en.approved >= 4);
});

test('Entfernen: ein freigegebenes Wort kann korrigiert werden', async () => {
  const r = await admin('/admin/decide', { actions: [{ op: 'remove', lang: 'de', cat: 'animal', text: 'Quokka' }, { op: 'remove', lang: 'de', cat: 'animal', text: 'Quokka' }] });
  assert.deepEqual(r.body.results.map((x: any) => x.had), [true, false]);
  assert.equal((await answers('de')).animal, undefined);
  await admin('/admin/decide', { actions: [{ op: 'approve', lang: 'de', cat: 'animal', text: 'Quokka', n: 3 }] }); // zurück für den Neustart-Test
});

test('Neustart: Freigegebenes und Warteschlange bleiben erhalten', async () => {
  const before = await answers('de');
  await stop();
  await boot();
  assert.deepEqual(await answers('de'), before);
  assert.equal((await admin('/admin/pending')).body.items.some((i: any) => i.key === 'okapi'), true);
  await stop();
  fs.rmSync(file, { force: true });
});
