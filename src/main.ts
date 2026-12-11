import './style.css';
import { LANGS, LANG_NAMES, T, detectLang, type Lang, type Strings } from './i18n.ts';
import { judge, pickRound, questionText, betterExample, rareHint, todayKey, METERS_PER_POINT, type Question, type Verdict } from './quiz.ts';
import { syncLearned, reportAnswer } from './learn.ts';
import * as sdk from './sdk.ts';
import { AdFlow } from './ads.ts';

const ROUND = 7, PREVIEW_MS = 3000, ANSWER_MS = 25000, BUTTON_DELAY_MS = 500;
const COST_SECOND = 30, COST_HINT = 20;
const app = document.getElementById('app')!;
const cv = document.getElementById('sky') as HTMLCanvasElement;
const g = cv.getContext('2d')!;

interface Save { best: number; dailyDate: string; dailyScore: number; sound: boolean; coins: number; days: number }
const SAVE_KEY = 'updraft.save';
let save: Save = { best: 0, dailyDate: '', dailyScore: 0, sound: true, coins: 0, days: 0 };
function loadSave(): void {
  try { save = { ...save, ...JSON.parse(sdk.readSave(SAVE_KEY) ?? '{}') }; } catch { /* leer */ }
}
const persist = () => sdk.writeSave(SAVE_KEY, JSON.stringify(save));

let lang: Lang = 'en';
let tx: Strings = T.en;
let questions: Question[] = [];
let idx = 0, points = 0, ownUsed = 0, mode: 'daily' | 'free' = 'daily';
type Res = { q: Question; text: string; v: Verdict | { kind: 'time'; points: 0; tier: -2 } };
let results: Res[] = [];
let alt = 0, shownAlt = 0;
let phase: 'menu' | 'preview' | 'answer' | 'result' | 'summary' | 'ad' = 'menu';
let phaseStart = 0, timerHandle = 0, hiddenAt = 0;
let hintText = '', secondUsed = false, hintUsed = false;
let adMute = false;

/* ---------- Werbung ---------- */
const overlay = document.createElement('div');
overlay.style.cssText = 'position:fixed;inset:0;z-index:9;display:none;place-items:center;background:rgba(5,8,24,.78);font-size:22px;font-weight:700';
document.body.appendChild(overlay);
const ads = new AdFlow(
  { canShow: () => sdk.canShowAds(), request: (t, started) => sdk.requestAd(t, started) },
  {
    // Erst wenn die Anzeige wirklich läuft: Ton aus. Danach wieder an.
    onStart: () => { adMute = true; },
    onEnd: () => { adMute = false; },
  },
);
/** Während der Anfrage und der Anzeige: Spiel angehalten, alle Eingaben gesperrt. */
async function withBlock<R>(fn: () => Promise<R>): Promise<R> {
  const before = phase;
  phase = 'ad'; sdk.gameplay(false);
  overlay.textContent = tx.adPlaying; overlay.style.display = 'grid';
  try { return await fn(); } finally { overlay.style.display = 'none'; phase = before; }
}

/* ---------- Ton ---------- */
let ac: AudioContext | null = null;
const silent = () => !save.sound || sdk.platformMuted() || adMute;
function beep(f: number, d = 0.12, type: OscillatorType = 'sine', vol = 0.06): void {
  if (silent()) return;
  try {
    ac ??= new AudioContext();
    const o = ac.createOscillator(), gn = ac.createGain();
    o.type = type; o.frequency.value = f; gn.gain.value = vol;
    gn.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d);
    o.connect(gn).connect(ac.destination); o.start(); o.stop(ac.currentTime + d);
  } catch { /* kein Audio */ }
}
const tierSound = (t: number) => { if (t < 0) { beep(140, .25, 'sawtooth'); return; } for (let i = 0; i <= t; i++) setTimeout(() => beep(420 + i * 130, .14, 'triangle'), i * 90); };

/* ---------- Hilfen ---------- */
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const tplOf = () => ({ starts: tx.starts, ends: tx.ends, has: tx.has });
const qText = (q: Question) => questionText(lang, q, tplOf());
const fmtAlt = (m: number) => `${Math.round(m).toLocaleString(lang)} m`;
function hud(): string {
  const dots = Array.from({ length: ROUND }, (_, i) => `<i class="${i < idx ? 'on' : i === idx ? 'cur' : ''}"></i>`).join('');
  return `<div class="hud">
    <div class="chip"><small>${tx.altitude}</small><b>${fmtAlt(shownAlt)}</b></div>
    <div class="center" style="max-width:260px"><div class="dots">${dots}</div></div>
    <div class="chip" style="text-align:right"><small>${tx.score}</small><b>${points}</b></div></div>`;
}
const topRight = () => `<div class="top-right" style="position:fixed;right:3vw;bottom:2.4vh">
  <select id="lang" aria-label="${tx.language}">${LANGS.map((l) => `<option value="${l}" ${l === lang ? 'selected' : ''}>${LANG_NAMES[l]}</option>`).join('')}</select>
  <button class="alt" id="snd" style="padding:6px 12px;box-shadow:none" aria-label="${tx.sound}">${save.sound ? '🔊' : '🔇'}</button></div>`;

function setLang(l: Lang): void {
  lang = l; tx = T[l];
  document.documentElement.lang = l;
  localStorage.setItem('updraft.lang', l);
}
function bindCommon(): void {
  document.getElementById('lang')?.addEventListener('change', (e) => {
    setLang((e.target as HTMLSelectElement).value as Lang); void syncLearned(lang); menu();
  });
  document.getElementById('snd')?.addEventListener('click', () => { save.sound = !save.sound; persist(); (document.getElementById('snd')!).textContent = save.sound ? '🔊' : '🔇'; });
}
/** Knöpfe erst nach kurzer Zeit scharf schalten (gegen Fehlklicks). */
function arm(...ids: string[]): void {
  const els = ids.map((i) => document.getElementById(i) as HTMLButtonElement | null).filter(Boolean) as HTMLButtonElement[];
  els.forEach((b) => (b.disabled = true));
  setTimeout(() => els.forEach((b) => (b.disabled = false)), BUTTON_DELAY_MS);
}

/* ---------- Bildschirme ---------- */
function menu(): void {
  clearInterval(timerHandle); phase = 'menu'; alt = 0; sdk.gameplay(false);
  const doneToday = save.dailyDate === todayKey();
  app.innerHTML = `<div class="hud"><div class="chip"><small>${tx.best}</small><b>${fmtAlt(save.best * METERS_PER_POINT)}</b></div>
    <div class="chip" style="text-align:center"><small>${tx.days}</small><b>${save.days}</b></div>
    <div class="chip" style="text-align:right"><small>${tx.coinsLabel}</small><b>${save.coins}</b></div></div>
    <div class="center"><h1>UPDRAFT</h1><div class="tag">${tx.tagline}</div>
      <div class="card"><ul class="how"><li>${tx.how1}</li><li>${tx.how2}</li><li>${tx.how3}</li></ul>
      ${doneToday ? `<div class="big">${tx.dailyDone}<br><b>${fmtAlt(save.dailyScore * METERS_PER_POINT)}</b></div>` : ''}
      <div class="row">${doneToday ? '' : `<button id="daily">${tx.daily}</button>`}<button class="${doneToday ? '' : 'alt'}" id="free">${tx.free}</button></div>
      ${sdk.hasAdblock() ? `<div class="dim" style="margin-top:8px">${tx.adblock}</div>` : ''}</div></div>
    <div class="age">13+</div>${topRight()}`;
  document.getElementById('daily')?.addEventListener('click', () => start('daily'));
  document.getElementById('free')?.addEventListener('click', () => start('free'));
  bindCommon();
}

function start(m: 'daily' | 'free'): void {
  mode = m;
  const seed = m === 'daily' ? `${todayKey()}|${lang}` : `${Date.now()}|${Math.random()}`;
  questions = pickRound(lang, seed, ROUND); idx = 0; points = 0; ownUsed = 0; results = []; alt = 0; shownAlt = 0;
  hintText = ''; secondUsed = false; hintUsed = false;
  ads.startRound();
  beep(330, .1); question();
}

function question(retry = false): void {
  const q = questions[idx];
  phase = retry ? 'answer' : 'preview'; phaseStart = performance.now();
  sdk.gameplay(true);
  app.innerHTML = `${hud()}<div class="center"><div class="card"><div class="kicker">${tx.prompt.replace('{n}', String(idx + 1)).replace('{m}', String(ROUND))}</div>
    <div class="prompt">${esc(qText(q))}</div>${hintText ? `<div class="big" style="color:#ffd166">${esc(hintText)}</div>` : ''}
    ${retry ? '' : `<div class="dim" style="margin-top:8px">${tx.get}…</div>`}</div></div><div class="bottom"></div>`;
  clearInterval(timerHandle);
  timerHandle = window.setInterval(tick, 100);
  if (retry) answerPhase();
}

function tick(): void {
  if (phase !== 'preview' && phase !== 'answer') return;
  const el = performance.now() - phaseStart;
  if (phase === 'preview' && el >= PREVIEW_MS) answerPhase();
  else if (phase === 'answer') {
    const left = Math.max(0, Math.ceil((ANSWER_MS - el) / 1000));
    const t = document.getElementById('timer');
    if (t) { t.textContent = String(left); t.classList.toggle('low', left <= 5); }
    if (el >= ANSWER_MS) submit(true);
  }
}

function answerPhase(): void {
  phase = 'answer'; phaseStart = performance.now();
  const b = app.querySelector('.bottom')!;
  b.innerHTML = `<div class="timer" id="timer">25</div><input class="ans" id="ans" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(tx.type)}"><button id="go">${tx.go}</button>`;
  const inp = document.getElementById('ans') as HTMLInputElement;
  inp.focus();
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(false); });
  document.getElementById('go')!.addEventListener('click', () => submit(false));
}

function submit(timeout: boolean): void {
  if (phase !== 'answer') return;
  const inp = document.getElementById('ans') as HTMLInputElement | null;
  const text = inp?.value ?? '';
  if (!timeout && text.trim().length < 2) { inp?.focus(); return; } // nichts abschicken, solange leer
  phase = 'result'; clearInterval(timerHandle); sdk.gameplay(false);
  const q = questions[idx];
  let v: Res['v'];
  if (timeout && text.trim().length < 2) v = { kind: 'time', points: 0, tier: -2 };
  else {
    const j = judge(lang, q, text, ownUsed);
    if (j.kind === 'own') { ownUsed++; reportAnswer(lang, q.cat, text); }
    v = j;
  }
  results.push({ q, text: text.trim(), v });
  points += v.points; alt = points * METERS_PER_POINT;
  hintText = '';
  tierSound(v.tier);
  showResult(v, text.trim());
}

type Offer = 'second' | 'hint' | null;
function offerFor(v: Res['v']): Offer {
  if (!ads.rewardedAvailable()) return null; // kein SDK, Adblocker, adsDisabled, zu früh oder schon genutzt
  if (v.points === 0 && !secondUsed) return 'second';
  if (idx === 2 && !hintUsed) return 'hint';
  return null;
}

function showResult(v: Res['v'], text: string, allowOffer = true): void {
  const last = idx === ROUND - 1;
  let cls = 'tz', title = tx.zero, quip = '';
  if (v.kind === 'listed') { cls = 't' + v.tier; title = tx.tiers[v.tier]; quip = tx.quips[v.tier]; }
  else if (v.kind === 'own') { cls = 'to'; title = tx.own; quip = tx.ownQuip; }
  else if (v.kind === 'time') quip = tx.zeroTime;
  else quip = ({ empty: tx.zeroEmpty, letter: tx.zeroLetter, blocked: tx.zeroBlocked, repeat: tx.zeroRepeat })[v.reason];
  const offer = allowOffer ? offerFor(v) : null;
  const cost = offer === 'second' ? COST_SECOND : COST_HINT;
  const offerHtml = offer ? `<div class="card" style="margin-top:10px"><div class="kicker">${offer === 'second' ? tx.second : tx.hint}</div>
      <div class="dim">${offer === 'second' ? tx.secondAsk : tx.hintAsk}</div>
      <div class="row">
        <button class="adbtn" id="watch">▶ ${tx.watch}</button>
        ${save.coins >= cost ? `<button class="adbtn" id="coin">${tx.useCoins.replace('{n}', String(cost))}</button>` : ''}
        <button class="adbtn" id="skip">${tx.skip}</button></div></div>` : '';
  app.innerHTML = `${hud()}<div class="center"><div class="card"><div class="tier ${cls}">${title}</div>
    ${text ? `<div class="big">“${esc(text)}”</div>` : ''}<div class="big">+${v.points} ${tx.pts} · ${tx.rose} ${v.points * METERS_PER_POINT} m</div>
    <div class="dim">${quip}</div></div>${offerHtml}</div>
    <div class="bottom">${offer ? '' : `<button id="nx">${last ? tx.finish : tx.next}</button>`}</div>`;
  const advance = () => { if (last) summary(); else { idx++; question(); } };
  if (!offer) {
    arm('nx');
    const nx = document.getElementById('nx') as HTMLButtonElement;
    nx.addEventListener('click', advance);
    setTimeout(() => nx.focus(), BUTTON_DELAY_MS);
    return;
  }
  // Video, Münzen und «Ohne Werbung» sind gleich gross und gleich gestaltet und sofort sichtbar.
  const grant = () => {
    if (offer === 'second') { secondUsed = true; results.pop(); question(true); } // dieselbe Frage noch einmal, ohne Vorschau
    else {
      hintUsed = true;
      const h = last ? null : rareHint(lang, questions[idx + 1]);
      if (h) hintText = tx.hintShow.replace('{n}', String(h.n)).replace('{L}', h.letter);
      advance();
    }
  };
  arm('watch', 'coin', 'skip');
  document.getElementById('skip')!.addEventListener('click', () => showResult(v, text, false));
  document.getElementById('coin')?.addEventListener('click', () => {
    if (save.coins < cost) return;
    save.coins -= cost; persist(); ads.rewardedWithCoins(); grant();
  });
  document.getElementById('watch')!.addEventListener('click', async () => {
    const ok = await withBlock(() => ads.rewarded());
    if (ok) grant(); else showResult(v, text, false); // bei Fehler keine Belohnung, es geht normal weiter
  });
}

function summary(): void {
  phase = 'summary'; sdk.gameplay(false);
  ads.finishRound();
  if (mode === 'daily') { if (save.dailyDate !== todayKey()) save.days++; save.dailyDate = todayKey(); save.dailyScore = points; }
  const newBest = points > save.best; if (newBest) save.best = points;
  const earned = Math.floor(points / 10); save.coins += earned; persist();
  if (newBest && points > 0 && ads.completed >= 2) sdk.happytime(); // sparsam: nur bei neuem Bestwert
  const rows = results.map((r) => {
    const better = r.v.points < 100 ? betterExample(lang, r.q, r.v.points) : null;
    return `<tr><td>${esc(qText(r.q))}<br><span class="dim">${r.text ? '“' + esc(r.text) + '”' : '—'}${better ? ` · ${tx.better} ${esc(better)}` : ''}</span></td><td><b>+${r.v.points}</b></td></tr>`;
  }).join('');
  app.innerHTML = `${hud()}<div class="center"><div class="card"><div class="kicker">${tx.summary}</div>
    <div class="tier t4">${fmtAlt(points * METERS_PER_POINT)}</div><div class="big">${points} ${tx.pts}${newBest ? ' ★' : ''} · +${earned} ${tx.coinsLabel}</div>
    <div class="sumscroll"><table class="sum">${rows}</table></div></div></div>
    <div class="bottom"><button id="share">${tx.share}</button><button class="alt" id="again">${tx.again}</button><button class="alt" id="mn">${tx.menu}</button></div>`;
  arm('again');
  document.getElementById('share')!.addEventListener('click', async (e) => {
    const txt = `Updraft ${todayKey()} · ${fmtAlt(points * METERS_PER_POINT)} · ${points} ${tx.pts}\n` + results.map((r) => ['⬜', '🟦', '🟩', '🟨', '🟪'][Math.max(0, r.v.tier)] ?? '⬛').join('');
    try { await navigator.clipboard.writeText(txt); (e.target as HTMLElement).textContent = tx.copied; } catch { /* kein Zugriff */ }
  });
  // Midgame nur hier, beim «Nochmal» zwischen zwei Flügen: nie im Flug, nie auf «Menü».
  document.getElementById('again')!.addEventListener('click', async () => {
    (document.getElementById('again') as HTMLButtonElement).disabled = true;
    await withBlock(() => ads.midgame()); // scheitert oder fehlt die Werbung, geht es trotzdem weiter
    start('free');
  });
  document.getElementById('mn')!.addEventListener('click', menu);
}

/* ---------- Himmel (zeitbasiert, gleich bei 60/120/144 Hz) ---------- */
const clouds = Array.from({ length: 14 }, (_, i) => ({ x: (i * 173) % 1000 / 1000, y: (i * 97) % 1000 / 1000, s: 0.6 + ((i * 37) % 10) / 10 }));
const stars = Array.from({ length: 90 }, (_, i) => ({ x: ((i * 7919) % 1000) / 1000, y: ((i * 104729) % 1000) / 1000, r: 0.5 + ((i * 13) % 10) / 8 }));
function mix(a: number[], b: number[], t: number): string { return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`; }
function resize(): void { cv.width = innerWidth; cv.height = innerHeight; }
addEventListener('resize', resize); resize();

let last = performance.now();
function frame(now: number): void {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  shownAlt += (alt - shownAlt) * (1 - Math.pow(0.002, dt)); // weiches Steigen
  const hudAlt = app.querySelector('.hud .chip b'); if (hudAlt && phase !== 'menu') hudAlt.textContent = fmtAlt(shownAlt);
  const W = cv.width, H = cv.height, h = Math.min(1, shownAlt / 7000);
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, mix([140, 205, 255], [8, 10, 40], Math.min(1, h * 1.6)));
  sky.addColorStop(1, mix([225, 242, 255], [60, 40, 120], h));
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  if (h > 0.25) { g.fillStyle = `rgba(255,255,255,${Math.min(1, (h - 0.25) * 1.6)})`; for (const s of stars) { g.beginPath(); g.arc(s.x * W, s.y * H, s.r, 0, 7); g.fill(); } }
  const scroll = shownAlt * 0.35;
  g.fillStyle = `rgba(255,255,255,${0.85 - h * 0.7})`;
  for (const c of clouds) {
    const y = ((c.y * H * 1.3 + scroll * c.s) % (H * 1.3)) - H * 0.15, x = c.x * W, w = 90 * c.s * (W / 900 + 0.5);
    g.beginPath(); g.ellipse(x, y, w, w * 0.32, 0, 0, 7); g.ellipse(x + w * 0.5, y - w * 0.15, w * 0.6, w * 0.28, 0, 0, 7); g.ellipse(x - w * 0.5, y - w * 0.1, w * 0.5, w * 0.24, 0, 0, 7); g.fill();
  }
  const bx = W * 0.5 + Math.sin(now / 1300) * 12, by = H * 0.27 + Math.sin(now / 900) * 8, R = Math.max(30, Math.min(W, H) * 0.07);
  g.fillStyle = '#ff6b8b'; g.beginPath(); g.arc(bx, by - R * 0.2, R, 0, 7); g.fill();
  g.fillStyle = '#ffd166'; g.beginPath(); g.ellipse(bx, by - R * 0.2, R * 0.38, R, 0, 0, 7); g.fill();
  g.fillStyle = '#5de0ff'; g.beginPath(); g.ellipse(bx, by - R * 0.2, R * 0.12, R, 0, 0, 7); g.fill();
  g.strokeStyle = '#3b2a20'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx - R * 0.55, by + R * 0.65); g.lineTo(bx - R * 0.2, by + R * 1.15); g.moveTo(bx + R * 0.55, by + R * 0.65); g.lineTo(bx + R * 0.2, by + R * 1.15); g.stroke();
  g.fillStyle = '#8a5a35'; g.fillRect(bx - R * 0.26, by + R * 1.12, R * 0.52, R * 0.3);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* ---------- Tabwechsel: die Zeit läuft nicht weiter ---------- */
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hiddenAt = performance.now();
  else if (hiddenAt && (phase === 'preview' || phase === 'answer')) { phaseStart += performance.now() - hiddenAt; hiddenAt = 0; }
  else hiddenAt = 0;
});
addEventListener('contextmenu', (e) => e.preventDefault());

/* ---------- Start ---------- */
async function boot(): Promise<void> {
  app.innerHTML = `<div class="center"><h1>UPDRAFT</h1></div>`;
  await sdk.initSdk(); // im Ladebildschirm; lädt auch den Spielstand
  sdk.loadingStart();
  loadSave();
  const saved = localStorage.getItem('updraft.lang');
  const fromSdk = sdk.locale().slice(0, 2).toLowerCase();
  setLang(saved && (LANGS as readonly string[]).includes(saved) ? (saved as Lang)
    : (LANGS as readonly string[]).includes(fromSdk) ? (fromSdk as Lang) : detectLang());
  void syncLearned(lang); // Hintergrund: lokale Wörter sofort, gemeinsame sobald der Server antwortet (blockiert den Start nicht)
  menu();
  sdk.loadingStop();
}
void boot();
