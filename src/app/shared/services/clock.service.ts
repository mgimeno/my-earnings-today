import { DestroyRef, DOCUMENT, inject, Injectable, signal } from '@angular/core';

const TICK_INTERVAL_IN_MS = 1000;

/**
 * Single wall clock every live counter in the app renders from.
 *
 * Ticking stops while the page is hidden: all amounts are recomputed from the
 * clock rather than accumulated, so there is nothing to keep up to date in a
 * background tab. Becoming visible resyncs immediately instead of waiting for
 * the pending tick, which browsers throttle to once a minute in hidden tabs.
 *
 * `pageshow` is handled as well as `visibilitychange` because the tick is
 * cleared while hidden: a back/forward cache restore that only fires `pageshow`
 * would otherwise leave the clock stopped for good.
 *
 * Focus is deliberately not tracked. A visible but unfocused window is not
 * throttled, so pausing on blur would freeze a counter the user can still see.
 *
 * The user can also pause it: amounts that change every second, next to content
 * they are trying to read, must be stoppable (WCAG 2.2.2 Pause, Stop, Hide).
 */
@Injectable({
  providedIn: 'root',
})
export class ClockService {
  private readonly document = inject(DOCUMENT);
  private readonly currentTime = signal(new Date());
  private readonly isPaused = signal(false);

  readonly now = this.currentTime.asReadonly();
  readonly paused = this.isPaused.asReadonly();

  private tickTimeoutId: number | null = null;

  constructor() {
    this.document.addEventListener('visibilitychange', this.syncWithPageVisibility);
    window.addEventListener('pageshow', this.syncWithPageVisibility);

    inject(DestroyRef).onDestroy(() => {
      this.document.removeEventListener('visibilitychange', this.syncWithPageVisibility);
      window.removeEventListener('pageshow', this.syncWithPageVisibility);
      this.stop();
    });

    this.syncWithPageVisibility();
  }

  /** Freezes every live amount where it is, until `resume()`. */
  pause(): void {
    this.isPaused.set(true);
    this.stop();
  }

  /** Jumps the amounts to the current time and keeps them live again. */
  resume(): void {
    this.isPaused.set(false);
    this.syncWithPageVisibility();
  }

  togglePaused(): void {
    if (this.isPaused()) {
      this.resume();
    } else {
      this.pause();
    }
  }

  private readonly syncWithPageVisibility = (): void => {
    if (this.document.hidden || this.isPaused()) {
      this.stop();
      return;
    }

    this.currentTime.set(new Date());
    this.start();
  };

  private start(): void {
    this.stop();
    this.scheduleNextTick();
  }

  private scheduleNextTick(): void {
    // Aim at the next whole second rather than using a fixed interval, which
    // drifts away from the clock over time.
    const delayInMs = TICK_INTERVAL_IN_MS - (Date.now() % TICK_INTERVAL_IN_MS);

    this.tickTimeoutId = window.setTimeout(() => {
      this.currentTime.set(new Date());
      this.scheduleNextTick();
    }, delayInMs);
  }

  private stop(): void {
    if (this.tickTimeoutId !== null) {
      clearTimeout(this.tickTimeoutId);
      this.tickTimeoutId = null;
    }
  }
}
