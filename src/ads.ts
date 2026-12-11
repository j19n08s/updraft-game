// Werberegeln (CrazyGames): Entscheidungen ohne Oberfläche, damit sie sich testen lassen.
// Midgame nur zwischen zwei Flügen (nach dem 3. beendeten, dann alle 3.), nie im Flug, nie auf Menüknöpfen.
// Rewarded erst ab dem 4. Flug, freiwillig, höchstens einmal pro Flug, nur auf Zwischenbildern
// (nie während die Uhr läuft), nie zusammen mit einer Midgame-Werbung in derselben Pause.

export type AdResult = string; // 'finished' oder ein Fehlergrund

export interface AdDeps {
  /** SDK da, kein Adblocker, kein adsDisabled. */
  canShow(): boolean;
  request(type: 'midgame' | 'rewarded', started: () => void): Promise<AdResult>;
}
export interface AdHooks {
  /** Anzeige läuft wirklich: Spiel anhalten, Ton aus. */
  onStart(): void;
  /** Anzeige vorbei oder gescheitert: Ton wieder an. */
  onEnd(): void;
}

export const MIDGAME_FIRST = 3;
export const MIDGAME_EVERY = 3;
export const REWARDED_FROM = 3; // beendete Flüge, bevor Videoknöpfe erscheinen (also ab dem 4. Flug)

export class AdFlow {
  /** Beendete Flüge dieser Sitzung. */
  completed = 0;
  private lastMidgame = 0;
  private rewardedDone = false;
  private rewardedFailed = false;
  private busy = false;

  private deps: AdDeps;
  private hooks: AdHooks;
  constructor(deps: AdDeps, hooks: AdHooks) {
    this.deps = deps;
    this.hooks = hooks;
  }

  startRound(): void {
    this.rewardedDone = false;
    this.rewardedFailed = false;
  }
  finishRound(): void {
    this.completed++;
  }

  /** Midgame fällig? Bleibt fällig, bis eine Anzeige wirklich lief. */
  midgameDue(): boolean {
    return (
      this.deps.canShow() &&
      !this.busy &&
      !this.rewardedDone && // nach einem freiwilligen Video in diesem Flug keine zweite Anzeige
      this.completed >= MIDGAME_FIRST &&
      this.completed - this.lastMidgame >= MIDGAME_EVERY
    );
  }

  /** Läuft die Anzeige, oder scheitert sie: Das Spiel geht danach immer weiter. */
  async midgame(): Promise<'finished' | 'skipped' | 'failed'> {
    if (!this.midgameDue()) return 'skipped';
    const r = await this.run('midgame');
    if (r === 'finished') {
      this.lastMidgame = this.completed;
      return 'finished';
    }
    return 'failed'; // beim nächsten Mal neu anfragen (adCooldown, unfilled, Zeitablauf …)
  }

  rewardedAvailable(): boolean {
    return (
      this.deps.canShow() &&
      !this.busy &&
      !this.rewardedDone &&
      !this.rewardedFailed &&
      this.completed >= REWARDED_FROM
    );
  }

  /** true nur bei adFinished. Bei Fehler keine Belohnung und in diesem Flug kein neues Angebot. */
  async rewarded(): Promise<boolean> {
    if (!this.rewardedAvailable()) return false;
    const r = await this.run('rewarded');
    if (r === 'finished') {
      this.rewardedDone = true;
      return true;
    }
    this.rewardedFailed = true;
    return false;
  }

  /** Belohnung mit Münzen statt Video: zählt als Angebot genutzt, es läuft aber keine Werbung. */
  rewardedWithCoins(): void {
    this.rewardedDone = true;
  }

  private async run(type: 'midgame' | 'rewarded'): Promise<AdResult> {
    this.busy = true;
    let started = false;
    try {
      const r = await this.deps.request(type, () => {
        started = true;
        this.hooks.onStart();
      });
      return r;
    } catch {
      return 'other';
    } finally {
      this.busy = false;
      if (started) this.hooks.onEnd();
    }
  }
}
