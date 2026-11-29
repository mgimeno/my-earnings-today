import { provideZonelessChangeDetection, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import {
  MAT_DIALOG_DATA,
  MAT_DIALOG_DEFAULT_OPTIONS,
  MatDialog,
  MatDialogRef,
} from '@angular/material/dialog';
import { provideRouter, Router } from '@angular/router';
import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppComponent } from './app.component';
import { DIALOG_DEFAULT_OPTIONS } from './app.config';
import { AboutComponent } from './components/about/about.component';
import { CompareToolComponent } from './components/compare-tool/compare-tool.component';
import { ConfirmDialogComponent } from './components/confirm-dialog/confirm-dialog.component';
import { MyEarningsComponent } from './components/my-earnings/my-earnings.component';
import { SelectLanguageComponent } from './components/select-language/select-language.component';
import { UserSelectionValidationDialogComponent } from './components/user-selection-validation-dialog/user-selection-validation-dialog.component';
import { UserSelection } from './shared/models/user-selection.model';
import { ClockService } from './shared/services/clock.service';

/**
 * Renders the real templates and runs axe-core over them (WCAG 2.0-2.2 A/AA plus best
 * practices). jsdom has no layout engine, so colour contrast and target size are checked in the
 * browser instead; everything structural (names, roles, states, labels, ARIA validity) is here.
 */
async function expectNoA11yViolations(element: Element): Promise<void> {
  const { violations } = await axe.run(element, {
    runOnly: {
      type: 'tag',
      values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
    },
    rules: {
      'color-contrast': { enabled: false },
      // Fragments are tested on their own; the landmarks live in the app shell.
      region: { enabled: false },
    },
  });

  expect(
    violations.map(
      (violation) => `${violation.id}: ${violation.nodes.map((node) => node.target).join(' | ')}`,
    ),
  ).toEqual([]);
}

describe('Accessibility', () => {
  beforeEach(() => {
    localStorage.clear();
    // jsdom has no canvas: the charts draw nothing, their data tables still render.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    // Nor scrolling of elements.
    Element.prototype.scrollTo ??= () => undefined;
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
    localStorage.clear();
    document.body.innerHTML = '';
  });

  function configure(providers: unknown[] = []): void {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([{ path: '**', children: [] }]),
        ...(providers as never[]),
      ],
    });
  }

  async function render<T>(component: Type<T>): Promise<ComponentFixture<T>> {
    const fixture = TestBed.createComponent(component);
    document.body.appendChild(fixture.nativeElement as HTMLElement);
    fixture.detectChanges();
    await fixture.whenStable();

    return fixture;
  }

  describe('app shell', () => {
    it('has no axe violations, a skip link and a main landmark', async () => {
      configure();

      const fixture = await render(AppComponent);
      const element = fixture.nativeElement as HTMLElement;
      const skipLink = element.querySelector<HTMLAnchorElement>('.skip-link');
      const main = element.querySelector('main');

      expect(skipLink?.textContent).toContain('Skip to main content');
      expect(main?.id).toBe('main-content');
      expect(element.querySelectorAll('main').length).toBe(1);
      await expectNoA11yViolations(element);
    });

    it('moves focus to the main content from the skip link', async () => {
      configure();

      const fixture = await render(AppComponent);
      const element = fixture.nativeElement as HTMLElement;

      element.querySelector<HTMLAnchorElement>('.skip-link')?.click();

      expect(document.activeElement).toBe(element.querySelector('main'));
    });

    it('marks the current page in the navigation', async () => {
      configure();

      const fixture = await render(AppComponent);
      await TestBed.inject(Router).navigateByUrl('/compare');
      await fixture.whenStable();

      const current = (fixture.nativeElement as HTMLElement).querySelectorAll(
        '[aria-current="page"]',
      );

      expect(current.length).toBe(1);
      expect(current[0].textContent).toContain('Compare');
    });
  });

  describe('my earnings', () => {
    it('form has no axe violations and every field has a name', async () => {
      configure();

      const fixture = await render(MyEarningsComponent);
      const element = fixture.nativeElement as HTMLElement;

      expect(
        element.querySelector<HTMLInputElement>('input[type="number"]')?.labels?.[0]?.textContent,
      ).toContain('How much you earn?');
      expect(element.querySelector('[role="group"]')?.getAttribute('aria-labelledby')).toBeTruthy();
      // The app lists missing details in its own dialog; browser bubbles would block it.
      expect(element.querySelector('form')?.noValidate).toBe(true);
      await expectNoA11yViolations(element);
    });

    it('results have no axe violations and the live amounts can be paused', async () => {
      configure();

      const fixture = await render(MyEarningsComponent);
      const userSelection = fixture.componentInstance.userSelection() as UserSelection;
      userSelection.rate = 3000;
      await fixture.componentInstance.tryCalculate();
      await fixture.whenStable();

      const element = fixture.nativeElement as HTMLElement;
      const pauseButton = Array.from(element.querySelectorAll('button')).find((button) =>
        button.textContent?.includes('Pause live updates'),
      );

      expect(pauseButton).toBeDefined();
      await expectNoA11yViolations(element);

      pauseButton?.click();
      await fixture.whenStable();

      expect(TestBed.inject(ClockService).paused()).toBe(true);
      expect(element.textContent).toContain('Resume live updates');

      // Leaving the results resumes the clock, so the next calculation is never frozen in the past.
      fixture.componentInstance.goBack();
      await fixture.whenStable();

      expect(TestBed.inject(ClockService).paused()).toBe(false);
    });
  });

  describe('compare tool', () => {
    it('form has no axe violations and no control nested inside a tab', async () => {
      configure();

      const fixture = await render(CompareToolComponent);
      fixture.componentInstance.addPerson();
      await fixture.whenStable();

      const element = fixture.nativeElement as HTMLElement;

      expect(element.querySelectorAll('[role="tab"]').length).toBe(2);
      expect(element.querySelector('[role="tab"] button')).toBeNull();
      expect(element.querySelector('form')?.noValidate).toBe(true);
      expect(
        element.querySelector('[role="tabpanel"] .remove-person-button')?.textContent,
      ).toContain('Remove Person 2');
      await expectNoA11yViolations(element);
    });

    it('results have no axe violations and give every chart a data table', async () => {
      configure();

      const fixture = await render(CompareToolComponent);
      fixture.componentInstance.addPerson();
      fixture.componentInstance.userSelections().forEach((userSelection, index) => {
        userSelection.name ||= `Person ${index + 1}`;
        userSelection.rate = 1000 * (index + 1);
      });
      await fixture.componentInstance.tryCalculate();
      await fixture.whenStable();

      const element = fixture.nativeElement as HTMLElement;
      const figures = element.querySelectorAll('figure');

      expect(figures.length).toBe(2);
      figures.forEach((figure) => {
        expect(figure.querySelector('canvas')?.getAttribute('aria-hidden')).toBe('true');
        expect(figure.querySelectorAll('tbody tr').length).toBe(2);
      });
      expect(
        Array.from(element.querySelectorAll<HTMLButtonElement>('.view-toggle button')).map(
          (button) => button.type,
        ),
      ).toEqual(['button', 'button']);
      await expectNoA11yViolations(element);
    });
  });

  describe('dialogs', () => {
    const dialogRef = { close: vi.fn() };

    it('open as named dialogs with the app defaults', async () => {
      configure([{ provide: MAT_DIALOG_DEFAULT_OPTIONS, useValue: DIALOG_DEFAULT_OPTIONS }]);

      TestBed.inject(MatDialog).open(ConfirmDialogComponent, {
        data: { title: 'Remove Person 2', cancelButtonText: 'Cancel', confirmButtonText: 'Remove' },
      });
      await new Promise((resolve) => setTimeout(resolve));

      const container = document.querySelector('mat-dialog-container');

      expect(container?.getAttribute('role')).toBe('dialog');
      expect(
        document.getElementById(container?.getAttribute('aria-labelledby') ?? '')?.textContent,
      ).toContain('Remove Person 2');
      TestBed.inject(MatDialog).closeAll();
    });

    it('confirm dialog has no axe violations', async () => {
      configure([
        { provide: MatDialogRef, useValue: dialogRef },
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            title: 'Remove Person 2',
            cancelButtonText: 'Cancel',
            confirmButtonText: 'Remove',
            confirmButtonIcon: 'delete',
            confirmButtonType: 'danger',
          },
        },
      ]);

      const fixture = await render(ConfirmDialogComponent);
      const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll('button');

      // Destructive: the safe choice takes initial focus, so a reflex Enter cannot delete.
      expect(buttons[0].textContent).toContain('Cancel');
      expect(buttons[0].hasAttribute('cdkfocusinitial')).toBe(true);
      expect(buttons[1].hasAttribute('cdkfocusinitial')).toBe(false);
      await expectNoA11yViolations(fixture.nativeElement as HTMLElement);
    });

    it('validation dialog has no axe violations', async () => {
      configure([
        { provide: MatDialogRef, useValue: dialogRef },
        {
          provide: MAT_DIALOG_DATA,
          useValue: { userSelections: [new UserSelection(1)], isCompareTool: false },
        },
      ]);

      const fixture = await render(UserSelectionValidationDialogComponent);

      await expectNoA11yViolations(fixture.nativeElement as HTMLElement);
    });

    it('language picker marks the current language and the language of each option', async () => {
      configure([
        { provide: MatBottomSheetRef, useValue: { dismiss: vi.fn() } },
        { provide: MAT_BOTTOM_SHEET_DATA, useValue: { currentLanguageCode: 'fr' } },
      ]);

      const fixture = await render(SelectLanguageComponent);
      const element = fixture.nativeElement as HTMLElement;
      const current = element.querySelectorAll('[aria-current="true"]');

      expect(current.length).toBe(1);
      expect(current[0].getAttribute('lang')).toBe('fr');
      expect(current[0].textContent).toContain('Français');
      await expectNoA11yViolations(element);
    });
  });

  it('about page has no axe violations and warns about the new tab', async () => {
    configure();

    const fixture = await render(AboutComponent);
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('a[target="_blank"]')?.textContent).toContain(
      '(opens in a new tab)',
    );
    await expectNoA11yViolations(element);
  });
});
