import type { Provider } from '@angular/core';

import { DemoFeatureControls } from '../../application-core/demo/demo-feature-controls';
import { RandomSource } from '../../application-core/system/randomness/random-source';
import { Clock } from '../../application-core/system/time/clock';
import { DemoFeatureService } from '../../application/demo/demo-feature-service';
import { FakeSignedInCustomer } from '../../infrastructure/account/signed-in-customer';
import { FakeCreditsApi } from '../../infrastructure/credits/fake-credits-api';
import { DriverChatDemoHooks } from '../../infrastructure/demo/driver-chat-demo-hooks';
import { FakeDemoFeatureControls } from '../../infrastructure/demo/fake-demo-feature-controls';
import { GroupOrdersDemoHooks } from '../../infrastructure/demo/group-orders-demo-hooks';
import { MoneyDemoHooks } from '../../infrastructure/demo/money-demo-hooks';
import { OrderExtrasDemoHooks } from '../../infrastructure/demo/order-extras-demo-hooks';
import { ProblemReportsDemoHooks } from '../../infrastructure/demo/problem-reports-demo-hooks';
import { PromotionsDemoHooks } from '../../infrastructure/demo/promotions-demo-hooks';
import { RestaurantsDemoHooks } from '../../infrastructure/demo/restaurants-demo-hooks';
import { SampleOrdersDemoHooks } from '../../infrastructure/demo/sample-orders-demo-hooks';
import { FakeGroupOrdersApi } from '../../infrastructure/group-orders/fake-group-orders-api';
import { FakeMembershipApi } from '../../infrastructure/membership/fake-membership-api';
import { FakeCheckoutApi } from '../../infrastructure/orders/fake-checkout-api';
import { FakeDeliveryPartsApi } from '../../infrastructure/orders/fake-delivery-parts-api';
import { FakeOrderArrangementsApi } from '../../infrastructure/orders/fake-order-arrangements-api';
import { FakeOrdersApi } from '../../infrastructure/orders/fake-orders-api';
import { FakeSoldOutApi } from '../../infrastructure/orders/fake-sold-out-api';
import { FakeCardPaymentsApi } from '../../infrastructure/payments/fake-card-payments-api';
import { FakeProblemReportsApi } from '../../infrastructure/problem-reports/fake-problem-reports-api';
import { FakePromotionsApi } from '../../infrastructure/promotions/fake-promotions-api';
import { FakeReviews } from '../../infrastructure/restaurants/fake-reviews';
import { FakeWarehouses } from '../../infrastructure/restaurants/fake-warehouses';
import { SampleShopsSwitch } from '../../infrastructure/restaurants/sample-shops';
import { FakeDriverChatApi } from '../../infrastructure/support/fake-driver-chat-api';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';

/**
 * Demo's controls for the extended features (I02-E08-025, docs/design/modules/demo.md), bound
 * only with the fakes: each module's demo hooks over its fake, the controls over the hooks, and
 * their use cases. Needs the fakes of Orders, Support, Payments, Credits, Membership, Promotions,
 * Restaurants, Group Orders and Problem Reports bound, which Demo reaches (FND-99, U200), and
 * System's fake backend, Clock and RandomSource.
 */
export const DEMO_FEATURE_PROVIDERS: readonly Provider[] = [
    {
        provide: OrderExtrasDemoHooks,
        useFactory: (
            orders: FakeOrdersApi,
            soldOut: FakeSoldOutApi,
            arrangements: FakeOrderArrangementsApi,
            parts: FakeDeliveryPartsApi,
        ): OrderExtrasDemoHooks =>
            new OrderExtrasDemoHooks({ orders, soldOut, arrangements, parts }),
        deps: [FakeOrdersApi, FakeSoldOutApi, FakeOrderArrangementsApi, FakeDeliveryPartsApi],
    },
    {
        provide: SampleOrdersDemoHooks,
        useFactory: (
            checkout: FakeCheckoutApi,
            parts: FakeDeliveryPartsApi,
            orders: FakeOrdersApi,
            clock: Clock,
            random: RandomSource,
        ): SampleOrdersDemoHooks =>
            new SampleOrdersDemoHooks({ checkout, parts, orders, clock, random }),
        deps: [FakeCheckoutApi, FakeDeliveryPartsApi, FakeOrdersApi, Clock, RandomSource],
    },
    {
        provide: DriverChatDemoHooks,
        useFactory: (
            driverChat: FakeDriverChatApi,
            backend: IndexedDbFakeBackendData,
        ): DriverChatDemoHooks => new DriverChatDemoHooks(driverChat, backend),
        deps: [FakeDriverChatApi, IndexedDbFakeBackendData],
    },
    {
        provide: MoneyDemoHooks,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            signedIn: FakeSignedInCustomer,
            payments: FakeCardPaymentsApi,
            credits: FakeCreditsApi,
            membership: FakeMembershipApi,
            clock: Clock,
            random: RandomSource,
        ): MoneyDemoHooks =>
            new MoneyDemoHooks({
                backend,
                signedIn,
                payments,
                credits,
                membership,
                clock,
                random,
            }),
        deps: [
            IndexedDbFakeBackendData,
            FakeSignedInCustomer,
            FakeCardPaymentsApi,
            FakeCreditsApi,
            FakeMembershipApi,
            Clock,
            RandomSource,
        ],
    },
    {
        provide: PromotionsDemoHooks,
        useFactory: (
            promotions: FakePromotionsApi,
            signedIn: FakeSignedInCustomer,
            random: RandomSource,
        ): PromotionsDemoHooks => new PromotionsDemoHooks(promotions, signedIn, random),
        deps: [FakePromotionsApi, FakeSignedInCustomer, RandomSource],
    },
    {
        provide: RestaurantsDemoHooks,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            shops: SampleShopsSwitch,
            warehouses: FakeWarehouses,
            reviews: FakeReviews,
        ): RestaurantsDemoHooks => new RestaurantsDemoHooks(backend, shops, warehouses, reviews),
        deps: [IndexedDbFakeBackendData, SampleShopsSwitch, FakeWarehouses, FakeReviews],
    },
    {
        provide: GroupOrdersDemoHooks,
        useFactory: (
            groupOrders: FakeGroupOrdersApi,
            backend: IndexedDbFakeBackendData,
            signedIn: FakeSignedInCustomer,
            random: RandomSource,
        ): GroupOrdersDemoHooks =>
            new GroupOrdersDemoHooks(groupOrders, backend, signedIn, random),
        deps: [FakeGroupOrdersApi, IndexedDbFakeBackendData, FakeSignedInCustomer, RandomSource],
    },
    {
        provide: ProblemReportsDemoHooks,
        useFactory: (
            problemReports: FakeProblemReportsApi,
            backend: IndexedDbFakeBackendData,
            signedIn: FakeSignedInCustomer,
            random: RandomSource,
        ): ProblemReportsDemoHooks =>
            new ProblemReportsDemoHooks(problemReports, backend, signedIn, random),
        deps: [
            FakeProblemReportsApi,
            IndexedDbFakeBackendData,
            FakeSignedInCustomer,
            RandomSource,
        ],
    },
    {
        provide: DemoFeatureControls,
        useFactory: (
            orders: OrderExtrasDemoHooks,
            sampleOrders: SampleOrdersDemoHooks,
            driverChat: DriverChatDemoHooks,
            money: MoneyDemoHooks,
            promotions: PromotionsDemoHooks,
            restaurants: RestaurantsDemoHooks,
            groupOrders: GroupOrdersDemoHooks,
            problemReports: ProblemReportsDemoHooks,
        ): DemoFeatureControls =>
            new FakeDemoFeatureControls({
                orders,
                sampleOrders,
                driverChat,
                money,
                promotions,
                restaurants,
                groupOrders,
                problemReports,
            }),
        deps: [
            OrderExtrasDemoHooks,
            SampleOrdersDemoHooks,
            DriverChatDemoHooks,
            MoneyDemoHooks,
            PromotionsDemoHooks,
            RestaurantsDemoHooks,
            GroupOrdersDemoHooks,
            ProblemReportsDemoHooks,
        ],
    },
    {
        provide: DemoFeatureService,
        useFactory: (controls: DemoFeatureControls): DemoFeatureService =>
            new DemoFeatureService(controls),
        deps: [DemoFeatureControls],
    },
];
