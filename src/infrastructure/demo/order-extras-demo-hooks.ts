import type { IDemoPart } from '../../application-core/demo/demo-feature-views';
import type { DemoOutcome } from '../../application-core/demo/demo-outcome';
import { toDemoOutcome } from '../../application-core/demo/demo-outcome';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Count } from '../../domain/system/math/math';
import type { FakeDeliveryPartsApi } from '../orders/fake-delivery-parts-api';
import type { FakeOrderArrangementsApi } from '../orders/fake-order-arrangements-api';
import type { FakeOrdersApi } from '../orders/fake-orders-api';
import type { FakeSoldOutApi } from '../orders/fake-sold-out-api';

/** What the demo controls act on in the Orders fake, besides its own demo hooks. */
export interface IOrderExtrasFakes {
    /** The orders themselves. */
    readonly orders: FakeOrdersApi;
    /** The sold-out prompts. */
    readonly soldOut: FakeSoldOutApi;
    /** Each order's arrangements: pickup and the handover. */
    readonly arrangements: FakeOrderArrangementsApi;
    /** The parts of a combined delivery. */
    readonly parts: FakeDeliveryPartsApi;
}

/**
 * The demo controls' hooks on the Orders fake for the extended features (I02-E08-025): the
 * restaurant finds an item sold out, a pickup order is collected, the ID check at handover fails,
 * and an order's parts are listed. They stand for the restaurant and the driver, whom the fake
 * cannot know about; none asks the "fail the next call" switch.
 */
export class OrderExtrasDemoHooks {
    constructor(private readonly fakes: IOrderExtrasFakes) {}

    /**
     * The restaurant finds one of an order's lines sold out while it prepares it, and suggests the
     * first other item of its menu suitable for the customer, an 18+ item only when they
     * confirmed their age (FND-77, U230); `order.soldOutNoSubstitute` when none is.
     */
    async raiseSoldOut(orderId: OrderId, lineIndex: Count): Promise<DemoOutcome> {
        const raised = await this.fakes.soldOut.raiseSoldOutSuggesting(orderId, lineIndex);
        return toDemoOutcome(raised);
    }

    /** The restaurant marks a pickup order collected, which ends it (FND-100). */
    async markCollected(orderId: OrderId): Promise<DemoOutcome> {
        const collected = await this.fakes.arrangements.markCollected(orderId);
        return toDemoOutcome(collected);
    }

    /** The customer shows no ID at handover, so the order's 18+ items stay with the driver. */
    async failIdCheck(orderId: OrderId): Promise<DemoOutcome> {
        const failed = await this.fakes.arrangements.failIdCheck(orderId);
        return toDemoOutcome(failed);
    }

    /** An order's parts, one for each restaurant, in the order placed; none for no such order. */
    async parts(orderId: OrderId): Promise<readonly IDemoPart[]> {
        const stored = await this.fakes.orders.storedOrder(orderId);
        if (stored === undefined) {
            return [];
        }
        const delivery = await this.fakes.parts.deliveryOf(stored);
        return delivery.parts.map(({ part }) => ({
            restaurantId: part.restaurantId,
            restaurantName: part.restaurantName,
        }));
    }
}
