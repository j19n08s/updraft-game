import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { AdFlow, type AdDeps } from '../src/ads.ts';

function setup(opts: { can?: boolean; result?: string | (() => Promise<string>); startAd?: boolean } = {}) {
  const log: string[] = [];
  const deps: AdDeps = {
    canShow: () => opts.can ?? true,
    request: async (type, started) => {
      log.push('request:' + type);
      if (opts.startAd !== false) started();
      const r = opts.result ?? 'finished';
      return typeof r === 'function' ? r() : r;
    },
  };
  const f = new AdFlow(deps, { onStart: () => log.push('start'), onEnd: () => log.push('end') });
  return { f, log };
}
const rounds = (f: AdFlow, n: number) => { for (let i = 0; i < n; i++) { f.startRound(); f.finishRound(); } };

test('Midgame: erst nach dem 3. beendeten Flug, dann alle 3', async () => {
  const { f, log } = setup();
  rounds(f, 2); assert.equal(f.midgameDue(), false);
  rounds(f, 1); assert.equal(f.midgameDue(), true);
  assert.equal(await f.midgame(), 'finished');
  assert.deepEqual(log, ['request:midgame', 'start', 'end']);
  rounds(f, 2); assert.equal(f.midgameDue(), false);
  rounds(f, 1); assert.equal(f.midgameDue(), true); // 6. Flug
});

test('Midgame scheitert: Spiel geht weiter und es wird beim nächsten Mal neu angefragt', async () => {
  for (const code of ['adCooldown', 'unfilled', 'other', 'timeout']) {
    const { f } = setup({ result: code, startAd: false });
    rounds(f, 3);
    assert.equal(await f.midgame(), 'failed', code);
    assert.equal(f.midgameDue(), true, code + ' bleibt fällig');
  }
});

test('Ton: onEnd nur, wenn die Anzeige wirklich gestartet ist', async () => {
  const { f, log } = setup({ result: 'unfilled', startAd: false });
  rounds(f, 3); await f.midgame();
  assert.deepEqual(log, ['request:midgame']); // kein start, kein end
});

test('Rewarded: erst ab dem 4. Flug, einmal pro Flug, nur bei adFinished belohnt', async () => {
  const { f } = setup();
  rounds(f, 2); f.startRound(); assert.equal(f.rewardedAvailable(), false);
  f.finishRound(); f.startRound(); assert.equal(f.rewardedAvailable(), true); // 4. Flug
  assert.equal(await f.rewarded(), true);
  assert.equal(f.rewardedAvailable(), false);
  assert.equal(await f.rewarded(), false);
  f.finishRound(); f.startRound(); assert.equal(f.rewardedAvailable(), true); // neuer Flug, neues Angebot
});

test('Rewarded mit Fehler: keine Belohnung, kein zweites Angebot im selben Flug', async () => {
  for (const code of ['adError', 'unfilled', 'adCooldown', 'adblock', 'timeout']) {
    const { f } = setup({ result: code, startAd: false });
    rounds(f, 3); f.startRound();
    assert.equal(await f.rewarded(), false, code);
    assert.equal(f.rewardedAvailable(), false, code);
  }
});

test('Nach freiwilligem Video im Flug keine Midgame-Anzeige davor', async () => {
  const { f } = setup();
  rounds(f, 3); f.startRound();
  await f.rewarded();
  assert.equal(f.midgameDue(), false);
  f.finishRound(); f.startRound();
  assert.equal(f.midgameDue(), true);
});

test('Münzen statt Video zählt als genutztes Angebot, ohne Werbung', async () => {
  const { f, log } = setup();
  rounds(f, 3); f.startRound();
  f.rewardedWithCoins();
  assert.equal(f.rewardedAvailable(), false);
  assert.deepEqual(log, []);
});

test('adsDisabled, Adblocker und fehlendes SDK: nichts wird angefragt', async () => {
  const { f, log } = setup({ can: false });
  rounds(f, 6); f.startRound();
  assert.equal(f.midgameDue(), false);
  assert.equal(f.rewardedAvailable(), false);
  assert.equal(await f.midgame(), 'skipped');
  assert.equal(await f.rewarded(), false);
  assert.deepEqual(log, []);
});

test('keine Doppelanfrage, solange eine Anzeige läuft', async () => {
  let release!: (v: string) => void;
  const { f, log } = setup({ result: () => new Promise<string>((r) => (release = r)) });
  rounds(f, 3);
  const first = f.midgame();
  assert.equal(f.midgameDue(), false);
  assert.equal(await f.midgame(), 'skipped');
  release('finished');
  assert.equal(await first, 'finished');
  assert.equal(log.filter((x) => x.startsWith('request')).length, 1);
});

test('wirft die Anfrage, geht es weiter', async () => {
  const f = new AdFlow({ canShow: () => true, request: async () => { throw new Error('x'); } }, { onStart() {}, onEnd() {} });
  rounds(f, 3);
  assert.equal(await f.midgame(), 'failed');
});

// ---- SDK-Hülle gegen ein Attrappen-SDK ----
type Cb = { adStarted?: () => void; adFinished?: () => void; adError?: (e: { code: string }) => void };
function fakeSdk(behaviour: (type: string, cb: Cb) => void, env = 'local') {
  (globalThis as any).CrazyGames = {
    SDK: {
      environment: env,
      init: async () => {},
      ad: { hasAdblock: async () => false, requestAd: (t: string, cb: Cb) => behaviour(t, cb) },
      game: { loadingStart() {}, loadingStop() {}, gameplayStart() {}, gameplayStop() {}, happytime() {}, settings: { muteAudio: false }, addSettingsChangeListener() {} },
      user: { systemInfo: { locale: 'tr-TR' } },
      data: { getItem: () => null, setItem() {} },
    },
  };
}

test('SDK-Hülle: fertig, Fehlercode, adsDisabled schaltet Werbung ab', async () => {
  const sdk = await import('../src/sdk.ts');
  fakeSdk((_t, cb) => { cb.adStarted?.(); cb.adFinished?.(); });
  await sdk.initSdk();
  assert.equal(sdk.canShowAds(), true);
  assert.equal(await sdk.requestAd('midgame', () => {}), 'finished');
  assert.equal(sdk.locale(), 'tr-TR');

  fakeSdk((_t, cb) => cb.adError?.({ code: 'adCooldown' }));
  await sdk.initSdk();
  assert.equal(await sdk.requestAd('midgame', () => {}), 'adCooldown');
  assert.equal(sdk.canShowAds(), true);

  fakeSdk((_t, cb) => cb.adError?.({ code: 'adsDisabled' }));
  await sdk.initSdk();
  assert.equal(await sdk.requestAd('rewarded', () => {}), 'adsDisabled');
  assert.equal(sdk.canShowAds(), false); // ab jetzt keine Anfrage, keine Knöpfe
});

test('SDK-Hülle: Adblocker, fremde Seite, SDK fehlt, keine Antwort', async () => {
  const sdk = await import('../src/sdk.ts');
  fakeSdk(() => {});
  (globalThis as any).CrazyGames.SDK.ad.hasAdblock = async () => true;
  await sdk.initSdk();
  assert.equal(sdk.hasAdblock(), true);
  assert.equal(sdk.canShowAds(), false);

  fakeSdk(() => {}, 'disabled');
  await sdk.initSdk();
  assert.equal(sdk.canShowAds(), false);
  assert.equal(await sdk.requestAd('midgame', () => {}), 'adsDisabled');

  delete (globalThis as any).CrazyGames;
  await sdk.initSdk();
  assert.equal(sdk.canShowAds(), false);
  assert.equal(sdk.locale(), 'en');

  // keine Antwort: nach 15 Sekunden geht das Spiel weiter
  fakeSdk(() => {});
  await sdk.initSdk();
  mock.timers.enable({ apis: ['setTimeout'] });
  const p = sdk.requestAd('midgame', () => {});
  mock.timers.tick(15_001);
  assert.equal(await p, 'timeout');
  mock.timers.reset();
});
