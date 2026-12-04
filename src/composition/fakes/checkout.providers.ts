import type { Provider } from '@angular/core';

import { CheckoutApi } from '../../application-core/orders/checkout-api';
import { RandomSource } from '../../application-core/system/randomness/random-source';
import { Clock } from '../../application-core/system/time/clock';
import { Scheduler } from '../../application-core/system/time/scheduler';
import { FakeMembershipApi } from '../../infrastructure/membership/fake-membership-api';
import { FakeCreditsApi } from '../../infrastructure/credits/fake-credits-api';
import { FakeGroupOrdersApi } from '../../infrastructure/group-orders/fake-group-orders-api';
import { CreditsOrderCredits } from '../../infrastructure/orders/credits-order-credits';
import { FakeCheckoutApi } from '../../infrastructure/orders/fake-checkout-api';
import { FakeDeliveryPartsApi } from '../../infrastructure/orders/fake-delivery-parts-api';
import { FakeOrdersApi } from '../../infrastructure/orders/fake-orders-api';
import { GroupOrdersOrderGroups } from '../../infrastructure/orders/group-orders-order-groups';
import { OrderGroups } from '../../infrastructure/orders/order-groups';
import { PromotionsOrderPromotions } from '../../infrastructure/orders/promotions-order-promotions';
import { FakePromotionsApi } from '../../infrastructure/promotions/fake-promotions-api';
import { MembershipOrderMembership } from '../../infrastructure/orders/membership-order-membership';
import { OrderCardPayments } from '../../infrastructure/orders/order-card-payments';
import { OrderCredits } from '../../infrastructure/orders/order-credits';
import { OrderMembership } from '../../infrastructure/orders/order-membership';
import { OrderPromotions } from '../../infrastructure/orders/order-promotions';
import { PaymentsOrderCardPayments } from '../../infrastructure/orders/payments-order-card-payments';
import { WarehouseStops } from '../../infrastructure/orders/warehouse-stops';
import { FakeCardPaymentsApi } from '../../infrastructure/payments/fake-card-payments-api';
import { FakeWarehouses } from '../../infrastructure/restaurants/fake-warehouses';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';

/**
 * Binds Orders' checkout port to its fake (docs/design/modules/orders.md), and the seams the
 * Checkout fake uses on the backend's side: card payments, served by the Payments fake; credits,
 * by the Credits fake; promotions, by the Promotions fake; memberships, by the Membership fake;
 * and group orders, by the Group Orders fake. It places orders of one restaurant through the
 * Orders fake and of several through the Delivery Parts fake. `FakeCheckoutApi` is also provided
 * as itself, for its `start` as the app opens.
 */
export const CHECKOUT_PROVIDERS: readonly Provider[] = [
    {
        provide: OrderCredits,
        useFactory: (credits: FakeCreditsApi, clock: Clock): OrderCredits =>
            new CreditsOrderCredits(credits, clock),
        deps: [FakeCreditsApi, Clock],
    },
    {
        provide: OrderPromotions,
        useFactory: (promotions: FakePromotionsApi): OrderPromotions =>
            new PromotionsOrderPromotions(promotions),
        deps: [FakePromotionsApi],
    },
    {
        provide: OrderGroups,
        useFactory: (groupOrders: FakeGroupOrdersApi): OrderGroups =>
            new GroupOrdersOrderGroups(groupOrders),
        deps: [FakeGroupOrdersApi],
    },
    {
        provide: OrderCardPayments,
        useFactory: (payments: FakeCardPaymentsApi): OrderCardPayments =>
            new PaymentsOrderCardPayments(payments),
        deps: [FakeCardPaymentsApi],
    },
    {
        provide: OrderMembership,
        useFactory: (memberships: FakeMembershipApi): OrderMembership =>
            new MembershipOrderMembership(memberships),
        deps: [FakeMembershipApi],
    },
    {
        provide: FakeCheckoutApi,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            clock: Clock,
            scheduler: Scheduler,
            random: RandomSource,
            orders: FakeOrdersApi,
            deliveries: FakeDeliveryPartsApi,
            groups: OrderGroups,
            cards: OrderCardPayments,
            credits: OrderCredits,
            promotions: OrderPromotions,
            membership: OrderMembership,
            stock: FakeWarehouses,
        ): FakeCheckoutApi => {
            const warehouses = new WarehouseStops(backend, stock);
            return new FakeCheckoutApi(
                backend,
                clock,
                scheduler,
                random,
                { orders, deliveries, groups, warehouses },
                { cards, credits, promotions, membership },
            );
        },
        deps: [
            IndexedDbFakeBackendData,
            Clock,
            Scheduler,
            RandomSource,
            FakeOrdersApi,
            FakeDeliveryPartsApi,
            OrderGroups,
            OrderCardPayments,
            OrderCredits,
            OrderPromotions,
            OrderMembership,
            FakeWarehouses,
        ],
    },
    { provide: CheckoutApi, useExisting: FakeCheckoutApi },
];
