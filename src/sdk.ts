// Alle Zugriffe auf das CrazyGames-SDK (v3). Nichts hier darf das Spiel blockieren oder abstürzen
// lassen: ohne SDK, auf fremden Seiten oder bei Fehlern läuft das Spiel mit Ersatzwerten weiter.

export type AdType = 'midgame' | 'rewarded';
/** 'finished' oder ein Grund, warum keine Werbung bis zum Ende lief ('adCooldown', 'unfilled', 'adblock', ...). */
export type AdResult = string;

/** `init()` lädt auch den Spielstand. Auf fremden Seiten antwortet es erst nach rund 7 Sekunden. */
const INIT_TIMEOUT = 10_000;
const ADBLOCK_TIMEOUT = 2000;
/** So lange darf es höchstens dauern, bis eine Anzeige beginnt. */
const AD_START_TIMEOUT = 15_000;
/** Falls eine gestartete Anzeige sich nie zurückmeldet. */
const AD_END_TIMEOUT = 120_000;
/** Das SDK verwirft einen zweiten `gameplayStart` (oder `-Stop`) innert einer Sekunde. */
const GAMEPLAY_GAP = 1050;

let sdk: any = null;
let adblock = false;
let adsOff = false;
let dataBroken = false;
/** Gewünschter und zuletzt gemeldeter Zustand. */
let wanted = false;
let reported = false;
/** Zeitpunkt des letzten Stop und Start. */
let sentAt = [0, 0];
let retry: ReturnType<typeof setTimeout> | undefined;

function safe<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch (error) {
    console.warn('CrazyGames SDK:', error);
    return fallback;
  }
}

function timeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => (timer = setTimeout(() => reject(new Error('timeout')), ms)));
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}

export async function initSdk(): Promise<void> {
  sdk = null;
  adblock = adsOff = dataBroken = wanted = reported = false;
  sentAt = [0, 0];
  clearTimeout(retry);
  retry = undefined;
  const found = (globalThis as any).CrazyGames?.SDK;
  if (!found) return;
  try {
    await timeout(Promise.resolve(found.init()), INIT_TIMEOUT);
    // Auf fremden Seiten meldet es «disabled», und jeder weitere Aufruf würde werfen.
    if (found.environment !== 'local' && found.environment !== 'crazygames') return;
    sdk = found;
  } catch (error) {
    console.warn('CrazyGames SDK nicht verfügbar:', error);
    return;
  }
  try {
    adblock = !!(await timeout(Promise.resolve(sdk.ad.hasAdblock()), ADBLOCK_TIMEOUT));
  } catch {
    adblock = false;
  }
}

export const hasAdblock = () => adblock;
/** Ohne SDK, mit Adblocker und nach «adsDisabled» (Basic Launch) wird nichts angefragt und kein Werbeknopf gezeigt. */
export const canShowAds = () => !!sdk && !adsOff && !adblock;

export const loadingStart = () => safe(() => sdk?.game.loadingStart(), undefined);
export const loadingStop = () => safe(() => sdk?.game.loadingStop(), undefined);
export const happytime = () => safe(() => sdk?.game.happytime(), undefined);

export function gameplay(active: boolean) {
  wanted = active;
  if (retry === undefined) report();
}

/** Meldet den gewünschten Zustand. Wäre er zu früh dran, etwas später den dann gültigen. */
function report() {
  retry = undefined;
  if (!sdk || wanted === reported) return;
  const wait = sentAt[Number(wanted)] + GAMEPLAY_GAP - Date.now();
  if (wait > 0) {
    retry = setTimeout(report, wait);
    return;
  }
  reported = wanted;
  sentAt[Number(reported)] = Date.now();
  safe(() => (reported ? sdk.game.gameplayStart() : sdk.game.gameplayStop()), undefined);
}

/** Die Plattform will Ruhe: Das geht der eigenen Ton-Einstellung vor. */
export const platformMuted = (): boolean => safe(() => !!sdk?.game.settings?.muteAudio, false);

export function onSettingsChange(fn: (muted: boolean) => void) {
  safe(() => sdk?.game.addSettingsChangeListener((next: any) => fn(next ? !!next.muteAudio : platformMuted())), undefined);
}

export function locale(): string {
  return safe(() => sdk?.user.systemInfo?.locale, undefined) || 'en';
}

export function requestAd(type: AdType, started: () => void): Promise<AdResult> {
  if (!sdk) return Promise.resolve('adsDisabled');
  return new Promise(resolve => {
    let done = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = (result: AdResult) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (result === 'adsDisabled' || result === 'adsDisabledBasicLaunch') adsOff = true;
      if (result === 'adblock') adblock = true;
      resolve(result);
    };
    // Startet keine Anzeige oder antwortet das SDK nie, geht das Spiel trotzdem weiter.
    timer = setTimeout(() => finish('timeout'), AD_START_TIMEOUT);
    try {
      sdk.ad.requestAd(type, {
        adStarted: () => {
          if (done) return;
          clearTimeout(timer);
          timer = setTimeout(() => finish('timeout'), AD_END_TIMEOUT);
          started();
        },
        adFinished: () => finish('finished'),
        // Ohne adError würde das SDK auch bei Fehlern adFinished aufrufen.
        adError: (error: any) => finish(error?.code || 'other'),
      });
    } catch (error) {
      console.warn('CrazyGames SDK:', error);
      finish('other');
    }
  });
}

// ---- Spielstand ----
// Mit SDK zählt allein das Data-Modul (CrazyGames gleicht es mit dem Konto ab). localStorage
// ist nur der Ersatz ohne SDK oder falls das Modul in der Einreichung nicht eingeschaltet ist.

function fromData<T>(fn: () => T): { value: T } | null {
  if (!sdk || dataBroken) return null;
  try {
    return { value: fn() };
  } catch (error) {
    dataBroken = true;
    console.warn('CrazyGames Data-Modul:', error);
    return null;
  }
}

export function readSave(key: string): string | null {
  const data = fromData<string | null>(() => sdk.data.getItem(key) ?? null);
  if (data) return data.value;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeSave(key: string, value: string) {
  if (fromData(() => sdk.data.setItem(key, value))) return;
  try {
    localStorage.setItem(key, value);
  } catch {
    // Privater Modus oder voller Speicher: Das Spiel läuft ohne Speichern weiter.
  }
}
