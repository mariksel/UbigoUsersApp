import type { Provider } from '@angular/core';
import { Injector } from '@angular/core';

import { CheckoutApi } from '../../application-core/orders/checkout-api';
import { ProblemReportsApi } from '../../application-core/problem-reports/problem-reports-api';
import { RandomSource } from '../../application-core/system/randomness/random-source';
import { Clock } from '../../application-core/system/time/clock';
import type { IAccountDeletionHook } from '../../infrastructure/account/account-deletion-hook';
import { FakeSignedInCustomer } from '../../infrastructure/account/signed-in-customer';
import { FakeCreditsApi } from '../../infrastructure/credits/fake-credits-api';
import { FakeCheckoutApi } from '../../infrastructure/orders/fake-checkout-api';
import { FakeOrdersApi } from '../../infrastructure/orders/fake-orders-api';
import { FakeCardPaymentsApi } from '../../infrastructure/payments/fake-card-payments-api';
import { PaymentsCardRefunds } from '../../infrastructure/problem-reports/card-refunds';
import type { IReportedOrders } from '../../infrastructure/problem-reports/fake-problem-reports-api';
import { FakeProblemReportsApi } from '../../infrastructure/problem-reports/fake-problem-reports-api';
import { OrdersLatestEstimates } from '../../infrastructure/problem-reports/latest-estimates';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';
import { ACCOUNT_DELETION_HOOKS } from './account.providers';

/**
 * Binds Problem Reports' port to its fake (docs/design/modules/problem-reports.md).
 * `FakeProblemReportsApi` is also provided as itself, for the Demo hooks that stand for Ubigo's
 * review and goodwill credits, and added to Account's deletion hooks. Needs System's fake backend,
 * Clock and RandomSource, Account's `FakeSignedInCustomer`, Orders' `CheckoutApi` and, for what
 * each order's lines were paid, `FakeCheckoutApi`, Credits'
 * `FakeCreditsApi` and Payments' `FakeCardPaymentsApi`; and Orders' `FakeOrdersApi`, for the
 * latest delivery estimate. Orders' fakes are reached only when a problem is reported, so being
 * one of Account's deletion hooks does not build them with Account's.
 */
export const PROBLEM_REPORTS_PROVIDERS: readonly Provider[] = [
    {
        provide: FakeProblemReportsApi,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            customers: FakeSignedInCustomer,
            injector: Injector,
            credits: FakeCreditsApi,
            cards: FakeCardPaymentsApi,
            clock: Clock,
            random: RandomSource,
        ): FakeProblemReportsApi => {
            const checkout: IReportedOrders = {
                receipt: (orderId) => injector.get(CheckoutApi).receipt(orderId),
                paidFor: (orderId) => injector.get(FakeCheckoutApi).paidFor(orderId),
            };
            const orders: Pick<FakeOrdersApi, 'latestEstimateOf'> = {
                latestEstimateOf: (orderId) =>
                    injector.get(FakeOrdersApi).latestEstimateOf(orderId),
            };
            const estimates = new OrdersLatestEstimates(orders);
            const refunds = new PaymentsCardRefunds(backend, cards);
            return new FakeProblemReportsApi(
                backend,
                customers,
                checkout,
                estimates,
                credits,
                refunds,
                clock,
                random,
            );
        },
        deps: [
            IndexedDbFakeBackendData,
            FakeSignedInCustomer,
            Injector,
            FakeCreditsApi,
            FakeCardPaymentsApi,
            Clock,
            RandomSource,
        ],
    },
    { provide: ProblemReportsApi, useExisting: FakeProblemReportsApi },
    {
        provide: ACCOUNT_DELETION_HOOKS,
        useFactory: (reports: FakeProblemReportsApi): IAccountDeletionHook => reports,
        deps: [FakeProblemReportsApi],
        multi: true,
    },
];
