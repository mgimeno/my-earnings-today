import {
  ApplicationConfig,
  ErrorHandler,
  importProvidersFrom,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import { MAT_DIALOG_DEFAULT_OPTIONS, MatDialogConfig } from '@angular/material/dialog';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import {
  provideRouter,
  TitleStrategy,
  withComponentInputBinding,
  withPreloading,
} from '@angular/router';

import { routes } from './app.routes';
import { AppInitService } from './shared/services/app-init.service';
import { AppRoutePreloadingStrategy } from './shared/services/app-route-preloading.strategy';
import { AppTitleStrategy } from './shared/services/app-title.strategy';
import { ChunkLoadReloadService } from './shared/services/chunk-load-reload.service';

const createErrorHandler = (): ErrorHandler => {
  const delegate = new ErrorHandler();
  const chunkLoadReloadService = inject(ChunkLoadReloadService);

  return {
    handleError(error: unknown): void {
      chunkLoadReloadService.reloadIfChunkLoadError(error);
      delegate.handleError(error);
    },
  };
};

// Spread Material's own defaults first: a plain object replaces them wholesale, which drops
// role="dialog", and screen readers then never hear that a dialog opened.
export const DIALOG_DEFAULT_OPTIONS: MatDialogConfig = {
  ...new MatDialogConfig(),
  minWidth: 250,
  hasBackdrop: true,
};

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    {
      provide: ErrorHandler,
      useFactory: createErrorHandler,
    },
    provideRouter(routes, withPreloading(AppRoutePreloadingStrategy), withComponentInputBinding()),
    { provide: TitleStrategy, useClass: AppTitleStrategy },
    importProvidersFrom(MatSnackBarModule),
    provideAppInitializer(() => inject(AppInitService).init()),
    { provide: MAT_DIALOG_DEFAULT_OPTIONS, useValue: DIALOG_DEFAULT_OPTIONS },
  ],
};
