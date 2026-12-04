import { List } from 'immutable';

import type { PlaceDeliveryFailure } from '../../application-core/orders/delivery-parts-api';
import type { IPlaceDeliveryRequest } from '../../application-core/orders/delivery-request';
import type { CustomerId } from '../../domain/account/customer-id';
import { DeclineReason } from '../../domain/orders/decline-reason';
import type { OrderNumber } from '../../domain/orders/numbers';
import { Order } from '../../domain/orders/order';
import { OrderFailure } from '../../domain/orders/order-failure';
import type { IStopPlace } from '../../domain/orders/parts/delivery-limits';
import { checkDeliveryStops } from '../../domain/orders/parts/delivery-limits';
import { DeliveryPart } from '../../domain/orders/parts/delivery-part';
import { StopKind } from '../../domain/orders/parts/stop-kind';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import { required } from '../../domain/system/validation/required';
import type { ISampleRestaurant } from '../restaurants/sample-restaurants';
import { sampleRestaurant } from '../restaurants/sample-restaurants';
import { isUbigoStore } from '../restaurants/ubigo-store';
import { pricesOfParts } from './delivery-rules';
import type { IOrderTimeline } from './order-timeline';
import { ANSWER_DELAY, DRIVER_ASSIGNMENT_DELAY } from './order-timeline';
import type { IStoredOrder } from './persisted-order';
import type { IPricedOrder } from './quote-rules';
import { priceOrder } from './quote-rules';
import type { SampleLookup } from './sample-lookup';
import type { IStoredDelivery, IStoredPart } from './stored-delivery';

/**
 * Why a restaurant will decline its part, or null when it will accept: Zgara e Agimit declines
 * every part, as it does every order (docs/design/integrations/fake-backend.md).
 */
export const restaurantAnswerOf = (sample: ISampleRestaurant): DeclineReason | null =>
    sample.isAlwaysDeclining ? DeclineReason.KitchenBusy : null;

/**
 * A restaurant as a stop: one of the three a delivery may combine, or, for Ubigo's store, the
 * warehouse serving the order, a free extra stop outside the three and the 2 km rule (FND-97).
 */
export function restaurantStopOf(sample: ISampleRestaurant): IStopPlace {
    const { id, position } = sample.restaurant;
    const kind = isUbigoStore(sample) ? StopKind.Warehouse : StopKind.Restaurant;
    return { restaurantId: id, kind, position };
}

/**
 * Each part of a delivery priced as the backend would, in the cart's order (FND-55, FND-57): it
 * is refused, with nothing made, when it has no parts, a restaurant is unknown, the restaurants
 * break the limits of FND-57, or a part fails a single order's checks at the moment it is for,
 * now or a slot's start (closed, out of range, an item no longer on the menu). Ubigo's store is
 * found as the lookup places it, at the warehouse serving the order, and the 2 km rule is
 * measured from the first restaurant or shop (FND-97, U204).
 */
export function pricedParts(
    request: IPlaceDeliveryRequest,
    now: Instant,
    lookup: SampleLookup = sampleRestaurant,
): Result<readonly IPricedOrder[], PlaceDeliveryFailure> {
    const samples = request.parts.map((part) => lookup(part.restaurantId));
    const found = samples.filter((sample): sample is ISampleRestaurant => sample !== undefined);
    const restaurants = found.filter((sample) => !isUbigoStore(sample));
    const first = restaurants[0] ?? found[0];
    if (first === undefined) {
        return request.parts.length === 0
            ? fail(OrderFailure.NoItems)
            : fail(OrderFailure.RestaurantNotFound);
    }
    if (found.length !== samples.length) {
        return fail(OrderFailure.RestaurantNotFound);
    }
    const stops = found.map(restaurantStopOf);
    const limits = checkDeliveryStops(first.restaurant.position, stops);
    if (!limits.isOk) {
        return limits;
    }
    const { position, city } = request.deliveryAddress;
    const priced = request.parts.map((part, index) => {
        const sample = required(found[index], "a part's restaurant");
        return priceOrder(sample, part.items, { position, city }, now);
    });
    const refused = priced.find((result) => !result.isOk);
    if (refused !== undefined) {
        return refused;
    }
    const values = priced.flatMap((result) => (result.isOk ? [result.value] : []));
    return succeed(values);
}

/** A part from its priced restaurant, answered at a moment, added at another or placed with. */
export function storedPartOf(
    priced: IPricedOrder,
    answerAt: Instant,
    addedAt: Instant | null,
): IStoredPart {
    const { sample, lines, delivery } = priced;
    const { restaurant } = sample;
    const part = DeliveryPart.create({
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        position: restaurant.position,
        lines,
        addedAt,
    });
    return {
        part,
        preparationTime: sample.preparationTime,
        deliveryFee: delivery.fee,
        answerAt,
        declineReason: restaurantAnswerOf(sample),
        cancelledAt: null,
        cancelledBy: null,
    };
}

/** What makes a new delivery. */
export interface INewDeliveryInput {
    /** Its order's new ID. */
    readonly orderId: OrderId;
    /** Its order's number. */
    readonly number: OrderNumber;
    /** The customer placing it. */
    readonly customerId: CustomerId;
    /** What placing sent. */
    readonly request: IPlaceDeliveryRequest;
    /** Its parts, priced, in the cart's order. */
    readonly priced: readonly IPricedOrder[];
    /** Where its driver sets off from. */
    readonly driverStart: GeoPoint;
    /** When it is placed. */
    readonly now: Instant;
}

/** A new delivery and its order, before its route is planned. */
export interface INewDelivery {
    /** Its parts, with a route yet to plan. */
    readonly delivery: IStoredDelivery;
    /** Its order, with every item, whose timeline follows the route once planned. */
    readonly order: IStoredOrder;
}

/**
 * A new delivery from priced parts, placed now: one order holding every item, for the cart's
 * first restaurant, priced at the first restaurant's fee and 100 ALL for each other (FND-58).
 * Refused when the amount the customer pays with is less than the total (REQ-CHK-6). A part of
 * Ubigo's products is confirmed at once: its warehouse neither accepts nor declines (U161).
 */
export function newDelivery(
    input: INewDeliveryInput,
): Result<INewDelivery, typeof OrderFailure.PayWithTooLow> {
    const { orderId, customerId, request, now } = input;
    const answerAt = now.plus(ANSWER_DELAY);
    const driverAssignedAt = answerAt.plus(DRIVER_ASSIGNMENT_DELAY);
    const parts = input.priced.map((priced) => {
        const isConfirmedAtOnce = isUbigoStore(priced.sample);
        return storedPartOf(priced, isConfirmedAtOnce ? now : answerAt, null);
    });
    const prices = pricesOfParts(parts);
    const { payWith } = request;
    if (payWith !== null && !prices.canBePaidWith(payWith)) {
        return fail(OrderFailure.PayWithTooLow);
    }
    const first = required(parts[0], "a delivery's first part");
    const lines = parts.flatMap((stored) => stored.part.lines.toArray());
    const order = Order.create({
        id: orderId,
        number: input.number,
        customerId,
        restaurantId: first.part.restaurantId,
        restaurantName: first.part.restaurantName,
        lines: List(lines),
        prices,
        payWith,
        noteForRestaurant: request.noteForRestaurant,
        deliveryAddress: request.deliveryAddress,
        placedAt: now,
    });
    const timeline: IOrderTimeline = {
        placedAt: now,
        answerAt,
        declineReason: null,
        preparationTime: first.preparationTime,
        driverAssignedAt,
        driverAtRestaurantAt: driverAssignedAt,
        pickedUpAt: driverAssignedAt,
        deliveredAt: driverAssignedAt,
        cancelledAt: null,
        cancelledBy: null,
        pickup: null,
    };
    const stored: IStoredOrder = {
        order,
        timeline,
        idempotencyKey: request.idempotencyKey,
        restaurantPosition: first.part.position,
        toldCount: 1,
    };
    const delivery: IStoredDelivery = {
        orderId,
        customerId,
        driverStart: input.driverStart,
        parts,
        plan: { driverAssignedAt, stops: [], deliveredAt: driverAssignedAt },
        addOnKeys: [],
    };
    return succeed({ delivery, order: stored });
}
