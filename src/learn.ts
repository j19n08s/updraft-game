// Lernen: Antworten, die nicht in der Liste stehen, werden gemeldet. Ab PROMOTE_MIN Meldungen
// (von verschiedenen Geräten) zählen sie für alle. Ohne Server lernt das Spiel nur auf dem eigenen Gerät.
import { readSave, writeSave } from './sdk.ts';
import { setLearned, norm, PACKS, PROMOTE_MIN, type Learned } from './quiz.ts';

// Adresse des gemeinsamen Servers (server/worker.js). Leer = nur lokal.
const remoteUrl = (): string => (globalThis as { __LEARN_URL?: string }).__LEARN_URL ?? (import.meta.env?.VITE_LEARN_URL as string | undefined) ?? '';
const LS = 'updraft.learned.v1';
type Counts = Record<string, Record<string, { t: string; n: number }>>; // «lang:cat» → key → {t, n}

function load(): Counts {
  try { return JSON.parse(readSave(LS) ?? '{}'); } catch { return {}; }
}
function save(c: Counts): void {
  writeSave(LS, JSON.stringify(c));
}

let local: Counts = {};
const remote: Counts = {};

function apply(lang: string): void {
  for (const cat of Object.keys(PACKS[lang] ?? PACKS.en)) {
    const k = `${lang}:${cat}`;
    const merged = new Map<string, Learned>();
    for (const src of [local[k] ?? {}, remote[k] ?? {}]) {
      for (const [key, v] of Object.entries(src)) {
        const cur = merged.get(key);
        // gleiche Meldung kann lokal und auf dem Server stehen: nicht doppelt zählen
        merged.set(key, { text: v.t, n: Math.max(cur?.n ?? 0, v.n) });
      }
    }
    setLearned(lang, cat, [...merged.values()]);
  }
}

/** Beim Start: gemeinsame Antworten holen (4 s Zeitlimit) und anwenden. Scheitert still. */
export async function syncLearned(lang: string): Promise<void> {
  local = load(); // erst nach SDK-Start lesen: dann kommt der Stand aus dem Data-Modul
  if (remoteUrl()) {
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 4000);
      const r = await fetch(`${remoteUrl()}/answers?lang=${encodeURIComponent(lang)}`, { signal: ctl.signal });
      clearTimeout(t);
      if (r.ok) {
        const data = (await r.json()) as Record<string, Record<string, { t: string; n: number }>>;
        for (const [cat, m] of Object.entries(data)) remote[`${lang}:${cat}`] = m;
      }
    } catch { /* offline oder blockiert: lokal weiterspielen */ }
  }
  apply(lang);
}

/** Eine Antwort melden, die nicht in der Liste stand. Gesendet wird nur Sprache, Kategorie und Text. */
export function reportAnswer(lang: string, cat: string, text: string): void {
  const clean = text.trim().slice(0, 40);
  const key = norm(clean);
  if (key.length < 2) return;
  const k = `${lang}:${cat}`;
  const m = (local[k] ??= {});
  m[key] = { t: clean, n: (m[key]?.n ?? 0) + 1 };
  save(local);
  apply(lang);
  if (remoteUrl()) {
    try {
      void fetch(`${remoteUrl()}/report`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ lang, cat, text: clean }),
        keepalive: true,
      }).catch(() => {});
    } catch { /* egal */ }
  }
}

export function hasSharedServer(): boolean { return remoteUrl() !== ''; }
export { PROMOTE_MIN };
