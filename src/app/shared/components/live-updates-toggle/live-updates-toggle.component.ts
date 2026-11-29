import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ClockService } from '../../services/clock.service';

/**
 * Pauses and resumes every live amount on the page. Counters that change every second next to
 * text someone is reading are a distraction (and, for screen magnifier users, a moving target),
 * so WCAG 2.2.2 asks for a way to stop them.
 */
@Component({
  selector: 'app-live-updates-toggle',
  imports: [MatButtonModule, MatIconModule],
  template: `
    <button type="button" mat-raised-button (click)="clock.togglePaused()">
      <mat-icon>{{ clock.paused() ? 'play_arrow' : 'pause' }}</mat-icon>&nbsp;
      @if (clock.paused()) {
        <span i18n="@@live-updates.resume">Resume live updates</span>
      } @else {
        <span i18n="@@live-updates.pause">Pause live updates</span>
      }
    </button>
  `,

  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LiveUpdatesToggleComponent {
  readonly clock = inject(ClockService);

  constructor() {
    // A pause belongs to the results it was pressed on. Leaving them (editing, navigating away)
    // resumes the clock, so the next calculation never renders amounts frozen in the past.
    inject(DestroyRef).onDestroy(() => this.clock.resume());
  }
}
