import type { IPlaceCheckoutRequest } from '../../application-core/orders/checkout-request';
import type { IOrderItemRequest } from '../../application-core/orders/order-item-request';
import type { DemoOutcome } from '../../application-core/demo/demo-outcome';
import { toDemoOutcome } from '../../application-core/demo/demo-outcome';
import { SampleOrderKind } from '../../application-core/demo/sample-order-kind';
import type { RandomSource } from '../../application-core/system/randomness/random-source';
import type { Clock } from '../../application-core/system/time/clock';
import { OrderArrangements } from '../../domain/orders/order-arrangements';
import { Fulfilment } from '../../domain/orders/pricing/fulfilment';
import type { PaymentChoice } from '../../domain/orders/pricing/payment-choice';
import { PaymentMethod } from '../../domain/orders/pricing/payment-choice';
import { TipKind } from '../../domain/orders/pricing/tip-choice';
import { ScheduleFailure } from '../../domain/orders/schedule-failure';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import { fail } from '../../domain/system/results/result';
import type { Duration } from '../../domain/system/time/duration';
import { unreachable } from '../../domain/system/validation/unreachable';
import type { FakeCheckoutApi } from '../orders/fake-checkout-api';
import type { FakeDeliveryPartsApi } from '../orders/fake-delivery-parts-api';
import type { FakeOrdersApi } from '../orders/fake-orders-api';
import { DEMO_HOME_ADDRESS } from '../orders/sample-orders';
import { offeredSlots } from '../orders/schedule-rules';
import { sampleRestaurant, SampleRestaurantId } from '../restaurants/sample-restaurants';

/** Cash, with no amount given: on delivery, or at the counter for pickup. */
const CASH: PaymentChoice = { method: PaymentMethod.Cash, payWith: null };

/** One of a sample dish, with no options. */
function oneOf(itemId: string): IOrderItemRequest {
    const menuItemId = toMenuItemId(itemId);
    const quantity = toCount(1);
    return { menuItemId, optionIds: [], quantity };
}

/** Arrangements from a fulfilment and a slot, handed over, with no age confirmed. */
function arrangementsOf(
    fulfilment: Fulfilment,
    slot: OrderArrangements['slot'],
): OrderArrangements {
    return OrderArrangements.create({
        fulfilment,
        slot,
        isLeftAtDoor: false,
        isAgeConfirmed: false,
    });
}

/** What the demo controls need of the Orders fakes to place sample orders and act on them. */
export interface ISampleOrdersFakes {
    /** Checkout, which places an order of one or more parts. */
    readonly checkout: FakeCheckoutApi;
    /** The parts of a combined delivery, which a restaurant accepts or declines. */
    readonly parts: FakeDeliveryPartsApi;
    /** The orders, whose delivery can be made late. */
    readonly orders: FakeOrdersApi;
    /** The time, for the scheduled order's slot. */
    readonly clock: Clock;
    /** The orders' idempotency keys. */
    readonly random: RandomSource;
}

/**
 * The demo controls' hooks for the extended order features (I02-E08-025): a sample combined,
 * scheduled or pickup order placed for the signed-in customer, a restaurant accepting or declining
 * its part of a combined delivery, and a delivery made late. They stand for the restaurants and
 * the world, and none uses up the "fail the next call" switch. Every sample order is from the
 * fictional sample restaurants, to the demo Home address, paid in cash (FND-94).
 */
export class SampleOrdersDemoHooks {
    constructor(private readonly fakes: ISampleOrdersFakes) {}

    /**
     * Places a sample order of a kind: a combined delivery of byrek from Byrektore Lulja and fries
     * from Kodra Burger Co. (FND-55); a Caesar salad from Pizzeria Vesa for pickup (FND-74); or
     * the same salad for delivery in the first slot offered today (FND-73), refused when none is.
     */
    async placeSampleOrder(kind: SampleOrderKind): Promise<DemoOutcome> {
        const request = this.requestFor(kind);
        if (request === undefined) {
            return fail(ScheduleFailure.OutsideOpeningHours);
        }
        const placed = await this.fakes.checkout.placeOrderWithoutFailure(request);
        return toDemoOutcome(placed);
    }

    /** A restaurant accepts or declines its part of a combined delivery now (FND-55, FND-100). */
    async answerPart(
        orderId: OrderId,
        restaurantId: RestaurantId,
        isAccepted: boolean,
    ): Promise<DemoOutcome> {
        const answered = await this.fakes.parts.answerPartNow(orderId, restaurantId, isAccepted);
        return toDemoOutcome(answered);
    }

    /** An order's delivery runs late, by a while, as traffic would make it. */
    async delayDelivery(orderId: OrderId, by: Duration): Promise<DemoOutcome> {
        const delayed = await this.fakes.orders.delayDelivery(orderId, by);
        return toDemoOutcome(delayed);
    }

    /** The request for a sample order of a kind; undefined when no slot is offered today. */
    private requestFor(kind: SampleOrderKind): IPlaceCheckoutRequest | undefined {
        const idempotencyKey = this.fakes.random.newId('IdempotencyKey');
        const salad = [
            { restaurantId: SampleRestaurantId.PizzeriaVesa, items: [oneOf('vesa-caesar-salad')] },
        ];
        const base = {
            deliveryAddress: DEMO_HOME_ADDRESS,
            noteForRestaurant: '',
            promoCode: null,
            tip: { kind: TipKind.None },
            creditsToUse: toMoney(0),
            payment: CASH,
            idempotencyKey,
        };
        switch (kind) {
            case SampleOrderKind.Combined:
                return {
                    ...base,
                    parts: [
                        {
                            restaurantId: SampleRestaurantId.ByrektoreLulja,
                            items: [oneOf('lulja-byrek-spinach')],
                        },
                        {
                            restaurantId: SampleRestaurantId.KodraBurgerCo,
                            items: [oneOf('kodra-fries')],
                        },
                    ],
                };
            case SampleOrderKind.Pickup:
                return {
                    ...base,
                    parts: salad,
                    arrangements: arrangementsOf(Fulfilment.Pickup, null),
                };
            case SampleOrderKind.Scheduled:
                return this.scheduled(base, salad);
            default:
                return unreachable(kind);
        }
    }

    /** The salad for delivery in the first slot Pizzeria Vesa is open for today. */
    private scheduled(
        base: Omit<IPlaceCheckoutRequest, 'parts'>,
        parts: IPlaceCheckoutRequest['parts'],
    ): IPlaceCheckoutRequest | undefined {
        const vesa = sampleRestaurant(SampleRestaurantId.PizzeriaVesa);
        const now = this.fakes.clock.now();
        const hours = vesa === undefined ? [] : [vesa.restaurant.openingHours];
        const slot = offeredSlots(now, hours)[0];
        if (slot === undefined) {
            return undefined;
        }
        const arrangements = arrangementsOf(Fulfilment.Delivery, slot);
        return { ...base, parts, arrangements };
    }
}
