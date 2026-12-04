import { describe, expect, it } from 'vitest';

import type { ICheckoutQuoteRequest } from '../../application-core/orders/checkout-request';
import type { IDeliveryPartRequest } from '../../application-core/orders/delivery-request';
import { OrderFailure } from '../../domain/orders/order-failure';
import { PartFailure } from '../../domain/orders/parts/part-failure';
import { PickupFailure } from '../../domain/orders/pickup-failure';
import { Fulfilment } from '../../domain/orders/pricing/fulfilment';
import { TipKind } from '../../domain/orders/pricing/tip-choice';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { NO_MONEY } from '../../domain/system/money/money';
import type { OrderArrangements } from '../../domain/orders/order-arrangements';
import { SampleRestaurantId } from '../restaurants/sample-restaurants';
import { arrangements, PICKUP, slotAt, tirane, valueOf } from './arrangements.testing';
import { fulfilmentOf, pricedCheckoutParts } from './checkout-pricing';
import { FRIES } from './delivery-parts.testing';
import { BYREK } from './orders.testing';
import { DEMO_HOME_ADDRESS } from './sample-orders';

const { ByrektoreLulja, KodraBurgerCo } = SampleRestaurantId;
const TEN = tirane(10);
const LULJA: IDeliveryPartRequest = { restaurantId: ByrektoreLulja, items: [BYREK] };
const KODRA: IDeliveryPartRequest = { restaurantId: KodraBurgerCo, items: [FRIES] };

/** A checkout request of some parts, with the arrangements given. */
function requestOf(
    parts: readonly IDeliveryPartRequest[],
    arranged: OrderArrangements = arrangements(),
): ICheckoutQuoteRequest {
    return {
        parts,
        deliveryAddress: DEMO_HOME_ADDRESS,
        arrangements: arranged,
        promoCode: null,
        tip: { kind: TipKind.None },
        creditsToUse: NO_MONEY,
    };
}

describe("an order's fulfilment", () => {
    it.each([
        ['pickup', PICKUP, Fulfilment.Pickup],
        ['delivery', arrangements(), Fulfilment.Delivery],
    ])('is %s as its arrangements say', (_name, arranged, expected) => {
        const fulfilment = fulfilmentOf(arranged);

        expect(fulfilment).toBe(expected);
    });
});

describe("pricing a checkout's parts", () => {
    const unknown: IDeliveryPartRequest = {
        restaurantId: toRestaurantId('no-such-place'),
        items: [BYREK],
    };

    it.each<[string, ICheckoutQuoteRequest, string]>([
        ['no parts', requestOf([]), OrderFailure.NoItems],
        [
            'a restaurant that is not known',
            requestOf([LULJA, unknown]),
            OrderFailure.RestaurantNotFound,
        ],
        [
            'pickup from two restaurants',
            requestOf([LULJA, KODRA], PICKUP),
            PickupFailure.OneRestaurantOnly,
        ],
        ['the same restaurant twice', requestOf([LULJA, LULJA]), PartFailure.RestaurantRepeated],
    ])('refuses %s', (_name, request, code) => {
        const priced = pricedCheckoutParts(request, TEN);

        expect(priced).toEqual({ isOk: false, code });
    });

    it('prices pickup in a slot, with no address to reach', () => {
        const inSlot = arrangements({ fulfilment: Fulfilment.Pickup, slot: slotAt(13) });
        const request = requestOf([LULJA], inSlot);

        const priced = pricedCheckoutParts(request, TEN);

        const parts = valueOf(priced);
        const restaurants = parts.map((part) => part.sample.restaurant.id);
        const lineCounts = parts.map((part) => part.lines.size);
        expect(restaurants).toEqual([ByrektoreLulja]);
        expect(lineCounts).toEqual([1]);
    });
});
