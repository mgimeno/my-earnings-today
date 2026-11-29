import { inject, Injectable } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

/**
 * Gives every view its own document title, "Page · My Earnings Today" (WCAG 2.4.2). The title is
 * the first thing a screen reader reads in a tab or window switcher, and what bookmarks and the
 * browser history show.
 */
@Injectable({ providedIn: 'root' })
export class AppTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const appTitle = $localize`:@@index.title:My Earnings Today`;
    const pageTitle = this.buildTitle(snapshot);

    this.title.setTitle(pageTitle ? `${pageTitle} · ${appTitle}` : appTitle);
  }
}
