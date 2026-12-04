import type { ProviderToken } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { CreditsApi } from '../../application-core/credits/credits-api';
import { PromotionsApi } from '../../application-core/promotions/promotions-api';
import { FakeCreditsApi } from '../../infrastructure/credits/fake-credits-api';
import { FakePromotionsApi } from '../../infrastructure/promotions/fake-promotions-api';
import { testFakeBackend } from '../../infrastructure/system/fake-backend/fake-backend.testing';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';
import { FAKE_BACKEND_PROVIDERS } from '../fake-backend.providers';

let opened: IndexedDbFakeBackendData | undefined;

afterEach(async () => {
    await opened?.close();
    opened = undefined;
});

/** A test injector with the fake backend's bindings, over fresh storage. */
function configure(): void {
    const test = testFakeBackend();
    opened = test.backend;
    TestBed.configureTestingModule({
        providers: [
            ...FAKE_BACKEND_PROVIDERS,
            { provide: IndexedDbFakeBackendData, useValue: test.backend },
        ],
    });
}

describe('the bindings of Credits and Promotions', () => {
    it.each([
        ['CreditsApi', CreditsApi, FakeCreditsApi],
        ['PromotionsApi', PromotionsApi, FakePromotionsApi],
    ] as const)('bind %s to the one fake also provided as itself', (_name, port, fake) => {
        configure();

        const bound = TestBed.inject(port as ProviderToken<unknown>);
        const itself = TestBed.inject(fake as ProviderToken<unknown>);

        expect(bound).toBeInstanceOf(fake);
        expect(bound).toBe(itself);
    });
});
