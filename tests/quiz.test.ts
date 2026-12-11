import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allQuestions, entries, judge, pickRound, norm, PACKS } from '../src/quiz.ts';
import { EN } from '../src/content/en.ts';

test('Zählung der Fragen', () => {
  let total = 0;
  const per: Record<string, number> = {};
  for (const l of Object.keys(PACKS)) { per[l] = allQuestions(l).length; total += per[l]; }
  console.log('Fragen je Sprache:', JSON.stringify(per), 'gesamt:', total);
  assert.equal(Object.keys(PACKS).length, 10);
  assert.ok(total >= 10000, `zu wenig: ${total}`);
});

test('alle Sprachen haben dieselben Kategorien wie en', () => {
  for (const l of Object.keys(PACKS)) assert.deepEqual(Object.keys(PACKS[l]).sort(), Object.keys(EN).sort(), l);
});

test('jede Liste hat nach dem Entdoppeln mindestens 30 Einträge', () => {
  for (const lang of Object.keys(PACKS)) {
    for (const cat of Object.keys(PACKS[lang])) {
      const l = entries(lang, cat);
      assert.ok(l.length >= 30, `${lang}/${cat}: ${l.length}`);
      assert.ok(PACKS[lang][cat].q.length > 5);
    }
  }
});

test('Zuordnung in Sonderschriften', () => {
  assert.equal(judge('ru', { id: 'animal', cat: 'animal', mode: 'all' }, 'Собака', 0).points, 10);
  assert.equal(judge('ru', { id: 'animal', cat: 'animal', mode: 'all' }, 'капибара', 0).points, 100);
  assert.equal(judge('pl', { id: 'animal', cat: 'animal', mode: 'all' }, 'słoń', 0).points, 10);
  assert.equal(judge('pl', { id: 'animal', cat: 'animal', mode: 'all' }, 'slon', 0).points, 10);
  assert.equal(judge('tr', { id: 'animal', cat: 'animal', mode: 'all' }, 'KÖPEK', 0).points, 10);
  assert.equal(judge('tr', { id: 'animal', cat: 'animal', mode: 'all' }, 'kopek', 0).points, 10);
});

test('Zuordnung: Schreibweise, Plural, Tippfehler', () => {
  const q = { id: 'animal', cat: 'animal', mode: 'all' as const };
  assert.equal(judge('en', q, 'DOG', 0).points, 10);
  assert.equal(judge('en', q, 'Dogs', 0).points, 10);
  assert.equal(judge('en', q, 'elephent', 0).points, 10);
  assert.equal(judge('en', q, 'capybara', 0).points, 100);
  assert.equal(judge('de', { id: 'color', cat: 'color', mode: 'all' }, 'Weiß', 0).points, 10);
  assert.equal(judge('de', { id: 'animal', cat: 'animal', mode: 'all' }, 'Loewe', 0).kind, 'own'); // oe ≠ ö: nur «Eigenes»
});

test('Eigenes: höchstens zweimal, Unsinn und Beleidigungen null', () => {
  const q = { id: 'animal', cat: 'animal', mode: 'all' as const };
  assert.equal(judge('en', q, 'quokka', 0).kind, 'own');
  assert.equal(judge('en', q, 'quokka', 2).points, 0);
  assert.equal(judge('en', q, 'xkcdq', 0).points, 0);
  assert.equal(judge('en', q, 'shit', 0).points, 0);
  assert.equal(judge('en', q, 'a', 0).points, 0);
});

test('Buchstabenfrage verlangt den Anfangsbuchstaben', () => {
  const q = allQuestions('en').find((x) => x.mode === 'starts' && x.cat === 'animal')!;
  assert.ok(q.letter);
  assert.equal(judge('en', q, 'zzzzz', 0).points, 0);
});

test('Tagesrunde ist für alle gleich und hat 7 verschiedene Kategorien', () => {
  const a = pickRound('en', '2026-12-11'), b = pickRound('en', '2026-12-11'), c = pickRound('en', '2026-12-12');
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.equal(a.length, 7);
  assert.equal(new Set(a.map((x) => x.cat)).size, 7);
});

test('norm', () => {
  assert.equal(norm('  Äpfel!! '), 'apfel');
});

import { setLearned } from '../src/quiz.ts';
test('Gelerntes zählt erst ab drei Meldungen und wird nie Unikat', () => {
  const q = { id: 'animal', cat: 'animal', mode: 'all' as const };
  setLearned('en', 'animal', [{ text: 'Quokka', n: 2 }]);
  assert.equal(judge('en', q, 'quokka', 0).kind, 'own');
  setLearned('en', 'animal', [{ text: 'Quokka', n: 3 }, { text: 'Yak', n: 40 }]);
  const v = judge('en', q, 'quokka', 0);
  assert.equal(v.kind, 'listed'); assert.equal(v.points, 70);
  assert.equal(judge('en', q, 'yak', 0).points, 20);
  setLearned('en', 'animal', []);
});
