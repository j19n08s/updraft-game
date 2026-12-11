// Prüfwerkzeug: Edge ohne Fenster und mit Wegwerf-Profil über das DevTools-Protokoll steuern.
// Gehört nicht zum Spiel und landet nicht in dist/.
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export async function openGame({ url, width = 1280, height = 720, dpr = 1, touch = false, ready = 'window.sr && document.getElementById("loading").hidden', before = '' }) {
  const profile = await mkdtemp(join(tmpdir(), 'steelrange-edge-'));
  const edge = spawn(EDGE, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--mute-audio', '--hide-scrollbars',
    '--no-first-run', '--no-default-browser-check', '--lang=en-US', `--window-size=${width},${height}`,
    '--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', 'about:blank',
  ], { stdio: 'ignore' });

  let address;
  for (let i = 0; i < 150 && !address; i++) {
    await sleep(100);
    const [port, path] = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8').catch(() => '')).split('\n');
    if (path) address = `ws://127.0.0.1:${port}${path}`;
  }
  if (!address) throw new Error('Edge liess sich nicht starten');
  const socket = new WebSocket(address);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });

  let id = 0;
  const waiting = new Map();
  /** Fehler aus der Seite: Ausnahmen, console.error und console.warn. */
  const problems = [];
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const { resolve, reject, method } = waiting.get(message.id);
      waiting.delete(message.id);
      if (message.error) reject(new Error(`${method}: ${message.error.message}`));
      else resolve(message.result);
    } else if (message.method === 'Runtime.exceptionThrown') {
      problems.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
    } else if (message.method === 'Runtime.consoleAPICalled' && ['error', 'warning', 'assert'].includes(message.params.type)) {
      problems.push(message.params.args.map(a => a.value ?? a.description).join(' '));
    } else if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
      problems.push(`${message.params.entry.text} ${message.params.entry.url ?? ''}`);
    }
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    waiting.set(++id, { resolve, reject, method });
    socket.send(JSON.stringify({ id, method, params, sessionId }));
  });

  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const call = (method, params) => send(method, params, sessionId);
  for (const domain of ['Page', 'Runtime', 'Log']) await call(`${domain}.enable`);
  await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile: touch });
  if (touch) await call('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  if (before) await call('Page.addScriptToEvaluateOnNewDocument', { source: before });

  const evaluate = async expression => {
    const { result, exceptionDetails } = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  const until = async (expression, seconds = 30) => {
    for (let i = 0; i < seconds * 10; i++) {
      if (await evaluate(`!!(${expression})`).catch(() => false)) return;
      await sleep(100);
    }
    throw new Error(`Zeit abgelaufen: ${expression}`);
  };
  const goto = async address_ => {
    await call('Page.navigate', { url: address_ });
    await sleep(300);
    await until(ready);
  };

  const mouse = (type, x, y, extra = {}) => call('Input.dispatchMouseEvent', { type, x, y, ...extra });
  const key = async (type, code) => {
    const name = code.replace(/^(Key|Digit)/, '');
    const vk = code.startsWith('Key') ? name.charCodeAt(0) : code.startsWith('Digit') ? 48 + Number(name) : { Escape: 27 }[code] ?? 0;
    await call('Input.dispatchKeyEvent', { type, code, key: code.startsWith('Key') ? name.toLowerCase() : name, windowsVirtualKeyCode: vk });
  };
  /** points: [[x, y, id], …] */
  const touches = (type, points) => call('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y, tid]) => ({ x, y, id: tid })) });

  const page = {
    call, evaluate, until, goto, problems, key, touches,
    move: (x, y, buttons = 0) => mouse('mouseMoved', x, y, { buttons }),
    down: (x, y) => mouse('mousePressed', x, y, { button: 'left', buttons: 1, clickCount: 1 }),
    up: (x, y) => mouse('mouseReleased', x, y, { button: 'left', buttons: 0, clickCount: 1 }),
    async click(x, y) {
      await page.move(x, y);
      await page.down(x, y);
      await sleep(40);
      await page.up(x, y);
    },
    /** Klickt die Mitte eines Elements wie mit der Maus. */
    async press(selector) {
      const box = await evaluate(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
      if (!box) throw new Error(`Nicht gefunden: ${selector}`);
      await page.click(box[0], box[1]);
      await sleep(120);
    },
    async shot(file) {
      const { data } = await call('Page.captureScreenshot', { format: 'png' });
      await writeFile(file, Buffer.from(data, 'base64'));
    },
    async close() {
      await send('Browser.close').catch(() => {});
      socket.close();
      edge.kill();
      await sleep(500);
      await rm(profile, { recursive: true, force: true }).catch(() => {});
    },
  };
  if (url) await goto(url);
  return page;
}
