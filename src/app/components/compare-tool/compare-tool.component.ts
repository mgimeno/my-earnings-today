import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  OnDestroy,
  signal,
  viewChildren,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute, Router } from '@angular/router';
import { take } from 'rxjs';
import { LiveUpdatesToggleComponent } from '../../shared/components/live-updates-toggle/live-updates-toggle.component';
import { AppConstants } from '../../shared/constants/app.constant';
import { IConfirmDialog } from '../../shared/interfaces/confirm-dialog.interface';
import { UserSelection } from '../../shared/models/user-selection.model';
import { ShareService } from '../../shared/services/share.service';
import { StorageService } from '../../shared/services/storage-service';
import { CommonHelper } from '../../shared/utils/common-helper';
import { ScrollHelper } from '../../shared/utils/scroll-helper';
import { CompareToolDetailsComponent } from '../compare-tool-details/compare-tool-details.component';
import { UserSelectionComponent } from '../user-selection/user-selection.component';

@Component({
  imports: [
    CompareToolDetailsComponent,
    LiveUpdatesToggleComponent,
    MatButtonModule,
    MatIconModule,
    MatTabsModule,
    UserSelectionComponent,
  ],
  templateUrl: './compare-tool.component.html',
  styleUrls: ['./compare-tool.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CompareToolComponent implements OnDestroy {
  private readonly activeRoute = inject(ActivatedRoute);
  private readonly storageService = inject(StorageService);
  private readonly shareService = inject(ShareService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly userSelectionComponents = viewChildren(UserSelectionComponent);
  private focusRateInputTimeoutId: ReturnType<typeof setTimeout> | null = null;

  readonly userSelections = signal<UserSelection[]>([]);
  readonly showResults = signal(false);
  readonly activeTabIndex = signal(0);

  constructor() {
    this.setupOnParamsChange();

    this.loadInitialUserSelections();
  }

  private loadInitialUserSelections(): void {
    const userSelections: UserSelection[] = [];

    for (
      let personNumber = 1;
      personNumber <= AppConstants.Common.COMPARE_TOOL_MAX_PERSONS;
      personNumber++
    ) {
      if (this.storageService.hasUserSelectionOnURL(personNumber)) {
        const userSelection = this.storageService.getUserSelectionFromURL(personNumber);
        userSelections.push(userSelection);
      } else if (this.storageService.hasUserSelectionOnLocalStorage(personNumber)) {
        const userSelection = this.storageService.getUserSelectionFromLocalStorage(personNumber);
        userSelections.push(userSelection);
      }
    }

    this.userSelections.set(userSelections);

    if (this.canCalculate()) {
      this.calculate();
    } else if (this.userSelections().length < 2) {
      this.addPerson();
    }
  }

  private canCalculate(): boolean {
    const userSelections = this.userSelections();

    return (
      userSelections.length >= 2 &&
      userSelections.every((userSelection) => userSelection.canCalculate())
    );
  }

  private calculate(): void {
    const userSelections = this.userSelections();

    this.storageService.saveUserSelectionsOnLocalStorage(userSelections);
    this.storageService.setUserSelectionsOnURL(userSelections);

    userSelections.forEach((us) => {
      us.calculate();
    });
    this.showResults.set(true);
  }

  async tryCalculate(): Promise<void> {
    if (this.canCalculate()) {
      this.calculate();
    } else {
      const { UserSelectionValidationDialogComponent } =
        await import('../user-selection-validation-dialog/user-selection-validation-dialog.component');

      this.dialog.open(UserSelectionValidationDialogComponent, {
        data: { userSelections: this.userSelections(), isCompareTool: true },
        minWidth: 320,
      });
    }
  }

  addPerson(): void {
    ScrollHelper.scrollToTop();

    const personNumber = this.userSelections().length + 1;

    const newUserSelection = new UserSelection(personNumber);
    newUserSelection.setDefaultValues();

    this.userSelections.update((current) => [...current, newUserSelection]);
    this.activeTabIndex.set(personNumber - 1);
    this.focusNewestUserRateInput();
  }

  canAddMorePersons(): boolean {
    return this.userSelections().length < AppConstants.Common.COMPARE_TOOL_MAX_PERSONS;
  }

  getRemovePersonLabel(userSelection: UserSelection): string {
    const personName = this.getPersonNameToRemove(userSelection);

    return $localize`:@@compare-tool.remove-person-title:Remove ${personName}:personName:`;
  }

  async removePerson(tabIndex: number): Promise<void> {
    const { ConfirmDialogComponent } = await import('../confirm-dialog/confirm-dialog.component');
    const personName = this.getPersonNameToRemove(this.userSelections()[tabIndex]);
    const dialogData: IConfirmDialog = {
      title: $localize`:@@compare-tool.remove-person-title:Remove ${personName}:personName:`,
      cancelButtonText: $localize`:@@compare-tool.cancel:Cancel`,
      confirmButtonText: $localize`:@@compare-tool.remove:Remove`,
      confirmButtonIcon: 'delete',
      confirmButtonType: 'danger',
    };

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: dialogData,
      // A destructive confirmation: screen readers announce it as an alert.
      role: 'alertdialog',
    });

    dialogRef
      .afterClosed()
      .pipe(take(1))
      .subscribe((confirmed: boolean) => {
        if (confirmed) {
          const nextSelections = this.userSelections().filter((_, index) => index !== tabIndex);
          this.userSelections.set(nextSelections);

          this.reorderUserSelections();

          this.activeTabIndex.set(this.userSelections()[tabIndex] ? tabIndex : tabIndex - 1);

          // The button that opened the dialog went with the person: continue from their tab.
          afterNextRender(() => this.focusActiveTab(), { injector: this.injector });
        }
      });
  }

  private focusActiveTab(): void {
    this.elementRef.nativeElement
      .querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
      ?.focus();
  }

  private getPersonNameToRemove(userSelection: UserSelection): string {
    const personName = userSelection.name?.trim();

    return (
      personName || `${$localize`:@@compare-tool.person:Person`} ${userSelection.personNumber}`
    );
  }

  private focusNewestUserRateInput(): void {
    if (this.focusRateInputTimeoutId) {
      clearTimeout(this.focusRateInputTimeoutId);
    }

    this.focusRateInputTimeoutId = window.setTimeout(() => {
      const userSelectionComponents = this.userSelectionComponents();
      const newestUserSelectionComponent =
        userSelectionComponents[userSelectionComponents.length - 1];

      newestUserSelectionComponent?.focusRateInput();
      this.focusRateInputTimeoutId = null;
    });
  }

  goBack(): void {
    void this.router.navigate(['/compare']);

    ScrollHelper.scrollToTop();
  }

  async shareCurrentUrl(): Promise<void> {
    await this.shareService.shareCurrentUrl();
  }

  private reorderUserSelections(): void {
    let personNumber = 1;

    const userSelections = this.userSelections();

    for (let index = 1; index < userSelections.length; index++) {
      personNumber++;

      const userSelection = userSelections[index];

      if (userSelection.personNumber !== personNumber) {
        if (
          userSelection.name ===
          `${$localize`:@@compare-tool.person:Person`} ${userSelection.personNumber}`
        ) {
          userSelection.name = `${$localize`:@@compare-tool.person:Person`} ${personNumber}`;
        }

        userSelection.personNumber = personNumber;
      }
    }
  }

  private clearAllResults(): void {
    this.userSelections().forEach((us) => {
      us.clearResults();
    });
  }

  private setupOnParamsChange(): void {
    this.activeRoute.queryParams
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((queryParams) => {
        if (!CommonHelper.isEmptyObject(queryParams)) {
          return;
        }

        this.clearAllResults();
        this.showResults.set(false);
      });
  }

  ngOnDestroy(): void {
    if (this.focusRateInputTimeoutId) {
      clearTimeout(this.focusRateInputTimeoutId);
    }

    this.clearAllResults();
  }
}
