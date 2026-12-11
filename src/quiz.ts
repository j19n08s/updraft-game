// Spiellogik ohne Oberfläche: Fragen erzeugen, Antworten zuordnen, Punkte, Tagesrunde.
import { EN } from './content/en.ts';
import { DE } from './content/de.ts';
import { FR } from './content/fr.ts';
import { ES } from './content/es.ts';
import { IT } from './content/it.ts';
import { PT } from './content/pt.ts';
import { NL } from './content/nl.ts';
import { PL } from './content/pl.ts';
import { TR } from './content/tr.ts';
import { RU } from './content/ru.ts';

export type Pack = Record<string, { q: string; a: string }>;
export const PACKS: Record<string, Pack> = { en: EN, de: DE, fr: FR, es: ES, it: IT, pt: PT, nl: NL, pl: PL, tr: TR, ru: RU };

export interface Tier { id: number; points: number; }
// Anteil der Liste (von häufig nach selten) → Stufe 0..4
export const TIER_POINTS = [10, 20, 40, 70, 100];
const TIER_CUTS = [0.25, 0.5, 0.75, 0.9, 1];
export const OWN_POINTS = 30; // «Eigenes»: nicht in der Liste, aber brauchbar
export const MAX_OWN_PER_ROUND = 2;

/** Vergleichsform: Gross/Klein, Akzente, Sonderbuchstaben (ß ł ı ё …) und Satzzeichen egal; Schrift bleibt (auch Kyrillisch). */
export function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/ß/g, 'ss').replace(/ł/g, 'l').replace(/ı/g, 'i').replace(/đ/g, 'd').replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/œ/g, 'oe')
    .replace(/ё/g, 'е')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export interface Entry { text: string; key: string; rank: number; tier: number }

const cache = new Map<string, Entry[]>();

/** Gelernte Antworten (von allen Spielern, nach Prüfung): «lang:cat» → [{text, n}] */
export interface Learned { text: string; n: number }
const LEARNED = new Map<string, Learned[]>();
export const PROMOTE_MIN = 3; // so viele Meldungen, bevor eine neue Antwort für alle zählt
export function learnedTier(n: number): number { return n >= 15 ? 1 : n >= 6 ? 2 : 3; } // nie «Unikat»: das bleibt Handarbeit
export function setLearned(lang: string, cat: string, list: Learned[]): void {
  LEARNED.set(lang + ':' + cat, list.filter((x) => x.n >= PROMOTE_MIN));
  cache.delete(lang + ':' + cat);
}
export function entries(lang: string, cat: string): Entry[] {
  const k = lang + ':' + cat;
  const hit = cache.get(k);
  if (hit) return hit;
  const pack = PACKS[lang] ?? EN;
  const raw = (pack[cat] ?? EN[cat]).a.split(',').map((x) => x.trim()).filter(Boolean);
  const seen = new Set<string>();
  const uniq = raw.filter((t) => { const k2 = norm(t); if (!k2 || seen.has(k2)) return false; seen.add(k2); return true; });
  const list = uniq.map((text, rank) => {
    const f = (rank + 1) / uniq.length;
    let tier = TIER_CUTS.findIndex((c) => f <= c + 1e-9);
    if (tier < 0) tier = 4;
    return { text, key: norm(text), rank, tier };
  });
  const known = new Set(list.map((e) => e.key));
  for (const l of LEARNED.get(k) ?? []) {
    const key = norm(l.text);
    if (!key || known.has(key)) continue;
    known.add(key);
    list.push({ text: l.text, key, rank: list.length, tier: learnedTier(l.n) });
  }
  cache.set(k, list);
  return list;
}

export type Mode = 'all' | 'starts' | 'ends' | 'has';
export const MODE_CODE: Record<Mode, string> = { all: '', starts: 'S', ends: 'E', has: 'H' };

export function fits(mode: Mode, letter: string | undefined, key: string): boolean {
  const k = key.replace(/ /g, '');
  if (mode === 'all' || !letter) return true;
  if (mode === 'starts') return k[0] === letter;
  if (mode === 'ends') return k[k.length - 1] === letter;
  return k.includes(letter);
}

export interface Question {
  id: string;        // «cat» oder «cat:S|E|H:x»
  cat: string;
  mode: Mode;
  letter?: string;
}

const MIN_STARTS = 4;

export function lettersFor(lang: string, cat: string, mode: Mode): string[] {
  const list = entries(lang, cat);
  const out: string[] = [];
  const alphabet = new Set<string>();
  for (const e of list) for (const ch of e.key.replace(/ /g, '')) alphabet.add(ch);
  for (const c of [...alphabet].filter((ch) => /\p{L}/u.test(ch)).sort()) {
    const n = list.filter((e) => fits(mode, c, e.key)).length;
    const max = mode === 'has' ? Math.floor(list.length * 0.6) : list.length;
    if (n >= MIN_STARTS && n <= max) out.push(c);
  }
  return out;
}

export function allQuestions(lang: string): Question[] {
  const pack = PACKS[lang] ?? EN;
  const out: Question[] = [];
  for (const cat of Object.keys(pack)) {
    out.push({ id: cat, cat, mode: 'all' });
    for (const mode of ['starts', 'ends', 'has'] as Mode[]) {
      for (const l of lettersFor(lang, cat, mode)) out.push({ id: `${cat}:${MODE_CODE[mode]}:${l}`, cat, mode, letter: l });
    }
  }
  return out;
}

export function questionText(lang: string, q: Question, tpl: Record<'starts' | 'ends' | 'has', string>): string {
  const base = (PACKS[lang] ?? EN)[q.cat].q;
  return q.mode === 'all' ? base : `${base} ${tpl[q.mode].replace('{L}', (q.letter ?? '').toUpperCase())}`;
}

function lev(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

export type Verdict =
  | { kind: 'listed'; entry: Entry; points: number; tier: number }
  | { kind: 'own'; points: number; tier: -1 }
  | { kind: 'zero'; reason: 'empty' | 'letter' | 'blocked' | 'repeat'; points: 0; tier: -2 };

const BLOCK = ['fuck', 'shit', 'nazi', 'hitler', 'porn', 'sex', 'arsch', 'scheiss', 'fotze', 'hure', 'nutte', 'wichser'];

export function judge(lang: string, q: Question, input: string, ownUsed: number, used: string[] = []): Verdict {
  const key = norm(input);
  if (key.length < 2) return { kind: 'zero', reason: 'empty', points: 0, tier: -2 };
  if (BLOCK.some((b) => key.includes(b))) return { kind: 'zero', reason: 'blocked', points: 0, tier: -2 };
  if (!fits(q.mode, q.letter, key)) return { kind: 'zero', reason: 'letter', points: 0, tier: -2 };
  if (used.includes(key)) return { kind: 'zero', reason: 'repeat', points: 0, tier: -2 };
  const list = entries(lang, q.cat);
  let best: Entry | null = null;
  let bestD = 99;
  for (const e of list) {
    const max = e.key.length >= 9 ? 2 : e.key.length >= 5 ? 1 : 0;
    const d = Math.min(
      lev(key, e.key, max),
      lev(key, e.key + 's', max), // einfacher Plural
      lev(key.replace(/(en|n|s|e)$/, ''), e.key, max),
    );
    if (d <= max && d < bestD) { best = e; bestD = d; if (d === 0) break; }
  }
  if (best) return { kind: 'listed', entry: best, points: TIER_POINTS[best.tier], tier: best.tier };
  if (ownUsed >= MAX_OWN_PER_ROUND) return { kind: 'zero', reason: 'empty', points: 0, tier: -2 };
  if (!/[aeiouyаеёиоуыэюяäöü]/.test(key) || key.length > 40) return { kind: 'zero', reason: 'empty', points: 0, tier: -2 };
  return { kind: 'own', points: OWN_POINTS, tier: -1 };
}

/** Bestes noch nicht genanntes Beispiel (selten zuerst) für die Abrechnung. */
export function betterExample(lang: string, q: Question, gotPoints: number): string | null {
  const list = entries(lang, q.cat).filter((e) => fits(q.mode, q.letter, e.key));
  const better = list.filter((e) => TIER_POINTS[e.tier] > gotPoints);
  return better.length ? better[Math.min(1, better.length - 1)].text : null;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** 7 Fragen, aus Seed gemischt; keine Kategorie doppelt. Gleicher Seed → gleiche Runde. */
export function pickRound(lang: string, seedStr: string, count = 7): Question[] {
  const rnd = mulberry32(hash(seedStr));
  const all = allQuestions(lang);
  const out: Question[] = [];
  const cats = new Set<string>();
  let guard = 0;
  while (out.length < count && guard++ < 1000) {
    const q = all[Math.floor(rnd() * all.length)];
    if (cats.has(q.cat)) continue;
    // Buchstabenfragen seltener, damit die Runde nicht nur daraus besteht
    if (q.mode !== 'all' && rnd() < 0.5) continue;
    cats.add(q.cat);
    out.push(q);
  }
  return out;
}

export function todayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const METERS_PER_POINT = 10;

/** Hinweis auf eine seltene Antwort: Länge und Anfangsbuchstabe (nie die Antwort selbst). */
export function rareHint(lang: string, q: Question): { n: number; letter: string } | null {
  const list = entries(lang, q.cat).filter((e) => fits(q.mode, q.letter, e.key));
  const best = list.filter((e) => e.tier >= 3);
  const pool = best.length ? best : list.filter((e) => e.tier >= 2);
  if (!pool.length) return null;
  const e = pool[Math.floor(pool.length / 2)];
  return { n: e.key.replace(/ /g, '').length, letter: e.key[0].toUpperCase() };
}
