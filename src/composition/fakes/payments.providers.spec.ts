import type { ProviderToken } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { GiftCardsApi } from '../../application-core/gift-cards/gift-cards-api';
import { MembershipApi } from '../../application-core/membership/membership-api';
import { CardPaymentsApi } from '../../application-core/payments/card-payments-api';
import { FakeGiftCardsApi } from '../../infrastructure/gift-cards/fake-gift-cards-api';
import { FakeMembershipApi } from '../../infrastructure/membership/fake-membership-api';
import { FakeCardPaymentsApi } from '../../infrastructure/payments/fake-card-payments-api';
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

describe('the bindings of Payments, Membership and Gift Cards', () => {
    it.each([
        ['CardPaymentsApi', CardPaymentsApi, FakeCardPaymentsApi],
        ['MembershipApi', MembershipApi, FakeMembershipApi],
        ['GiftCardsApi', GiftCardsApi, FakeGiftCardsApi],
    ] as const)('bind %s to the one fake also provided as itself', (_name, port, fake) => {
        configure();

        const bound = TestBed.inject(port as ProviderToken<unknown>);
        const itself = TestBed.inject(fake as ProviderToken<unknown>);

        expect(bound).toBeInstanceOf(fake);
        expect(bound).toBe(itself);
    });
});
