import type { ApplicationConfig } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';

import { AppReload } from '../ui/system/app-reload';
import { ROUTES } from '../ui/shell/routes';
import { FAKE_BACKEND_PROVIDERS } from './fake-backend.providers';

const COMPONENT_INPUT_BINDING = withComponentInputBinding();

/** Reloads the app in the browser, as the UI asks after a demo reset. */
class BrowserAppReload extends AppReload {
    reload(): void {
        window.location.reload();
    }
}

/**
 * The composition root's providers: the routes, the browser's reload, and every port bound to its
 * fake (docs/design/architecture/layers.md#composition-root). The HTTP group replaces the fakes in
 * I04; the app is zoneless, Angular's default.
 */
export const APP_CONFIG: ApplicationConfig = {
    providers: [
        provideRouter(ROUTES, COMPONENT_INPUT_BINDING),
        { provide: AppReload, useClass: BrowserAppReload },
        ...FAKE_BACKEND_PROVIDERS,
    ],
};
