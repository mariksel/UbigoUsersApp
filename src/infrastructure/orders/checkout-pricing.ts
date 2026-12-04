import { List } from 'immutable';

import type { CheckoutQuoteFailure } from '../../application-core/orders/checkout-api';
import type { ICheckoutQuoteRequest } from '../../application-core/orders/checkout-request';
import type { CustomerId } from '../../domain/account/customer-id';
import type { Address } from '../../domain/addresses/address';
import { CreditFailure } from '../../domain/credits/credit-failure';
import { OrderArrangements } from '../../domain/orders/order-arrangements';
import { OrderFailure } from '../../domain/orders/order-failure';
import type { OrderLine } from '../../domain/orders/order-line';
import { checkDeliveryStops } from '../../domain/orders/parts/delivery-limits';
import { CheckoutQuote } from '../../domain/orders/pricing/checkout-quote';
import type { DeliveryFee } from '../../domain/orders/pricing/delivery-fee';
import { Fulfilment } from '../../domain/orders/pricing/fulfilment';
import type { PriceParts } from '../../domain/orders/pricing/price-parts';
import type { TipChoice } from '../../domain/orders/pricing/tip-choice';
import type { ITipOption } from '../../domain/orders/pricing/tip-choice';
import type { StampRewardId } from '../../domain/promotions/stamp-reward-id';
import { RestaurantKind } from '../../domain/restaurants/restaurant-kind';
import type { Count } from '../../domain/system/math/math';
import type { OrderId } from '../../domain/system/ids/order-id';
import { NO_MONEY, sumMoney } from '../../domain/system/money/money';
import type { Money } from '../../domain/system/money/numbers';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import { required } from '../../domain/system/validation/required';
import type { ISampleRestaurant } from '../restaurants/sample-restaurants';
import { sampleRestaurant } from '../restaurants/sample-restaurants';
import { isUbigoStore } from '../restaurants/ubigo-store';
import { restaurantStopOf } from './delivery-placing';
import type { SampleLookup } from './sample-lookup';
import type { OrderCardPayments } from './order-card-payments';
import type { OrderCredits } from './order-credits';
import type { OrderMembership } from './order-membership';
import type { IOrderPromotionsRequest, OrderPromotions } from './order-promotions';
import { checkPickupRestaurants, pricingPlaceOf } from './pickup-rules';
import { pricePartsOf } from './price-parts-rules';
import type { IPricedStop } from './pricing-rules';
import { deliveryFeeOf, tipOptionsOf } from './pricing-rules';
import type { IPricedOrder } from './quote-rules';
import { priceOrder } from './quote-rules';
import { checkSlot } from './schedule-rules';
import { soonestDone } from './slot-reach';

/**
 * What the Checkout fake uses of the other modules' fakes, on the backend's side: cards, credits,
 * promotions and memberships.
 */
export interface ICheckoutServices {
    /** Charging and refunding saved cards. */
    readonly cards: OrderCardPayments;
    /** The credit ledger. */
    readonly credits: OrderCredits;
    /** The promotions that apply, and counting a code's use. */
    readonly promotions: OrderPromotions;
    /** Whether a customer is a member. */
    readonly membership: OrderMembership;
}

/** Who a checkout is priced for, and when. */
export interface ICheckoutCustomer {
    /** The customer. */
    readonly customerId: CustomerId;
    /** How many orders they placed before, whatever became of them. */
    readonly earlierOrderCount: Count;
    /** When it is priced. */
    readonly now: Instant;
}

/** An order priced with every part, as the Checkout fake quotes and places it. */
export interface IPricedCheckout {
    /** Delivery or pickup, now or in a slot, and the handover choices. */
    readonly arrangements: OrderArrangements;
    /** Each restaurant's or shop's part at the menu's current prices, the first first. */
    readonly parts: readonly IPricedOrder[];
    /** Every price part. */
    readonly priceParts: PriceParts;
    /** What the quick tip choices come to. */
    readonly tipOptions: readonly ITipOption[];
    /** The order as the promotions read it, to count the code's use when it is placed. */
    readonly promotions: IOrderPromotionsRequest;
    /** Whether the customer had the member's benefits when it was priced (FND-78, U185). */
    readonly isMember: boolean;
}

/** A part of an order to price: its restaurant or shop, and its items now. */
export interface IRepricedPart {
    /** The restaurant or shop, with what the backend knows of it. */
    readonly sample: ISampleRestaurant;
    /** Its items now, at the prices they were placed or substituted at. */
    readonly lines: List<OrderLine>;
}

/** What an order's parts are priced again with, once its items or parts have changed. */
export interface IRepricing {
    /** The customer, and how many orders they had placed before it. */
    readonly customer: ICheckoutCustomer;
    /** Delivery or pickup. */
    readonly fulfilment: Fulfilment;
    /** Its parts going ahead, with their items now. */
    readonly parts: readonly IRepricedPart[];
    /** Its delivery fee now. */
    readonly deliveryFee: DeliveryFee;
    /** Where it is delivered. */
    readonly deliveryAddress: Address;
    /** Its promo code, or null. */
    readonly promoCode: string | null;
    /**
     * The free-dish reward claimed at checkout, or null; an order already placed gets the one it
     * was placed with without naming it (U189).
     */
    readonly freeDishReward: StampRewardId | null;
    /** Whether the customer was a member when it was placed. */
    readonly isMember: boolean;
    /** Its tip, as chosen. */
    readonly tip: TipChoice;
    /** The credits it uses. */
    readonly creditsToUse: Money;
    /** The order, when it is placed already, whose own code use does not count against it. */
    readonly placedOrderId: OrderId | null;
}

/** Delivery or pickup, as an order's arrangements say. */
export const fulfilmentOf = (arrangements: OrderArrangements): Fulfilment =>
    arrangements.isPickup() ? Fulfilment.Pickup : Fulfilment.Delivery;

/**
 * A part as the pricing rules see a stop: its restaurant or shop with its normal fee to the
 * address, or, for Ubigo's own products, a warehouse stop (FND-97).
 */
export const stopOf = (priced: IPricedOrder): IPricedStop => ({
    restaurantId: priced.sample.restaurant.id,
    isUbigoWarehouse: priced.sample.restaurant.kind === RestaurantKind.Ubigo,
    foodTotal: priced.prices.itemsSubtotal,
    normalDeliveryFee: priced.delivery.fee,
});

/**
 * Checks the credits chosen against the customer's balance now (FND-67, FND-68); none chosen
 * needs no balance.
 */
async function checkBalance(
    services: ICheckoutServices,
    customer: ICheckoutCustomer,
    creditsToUse: Money,
): Promise<Result<null, typeof CreditFailure.NotEnough>> {
    if (creditsToUse === NO_MONEY) {
        return succeed(null);
    }
    const balance = await services.credits.balanceAt(customer.customerId, customer.now);
    return creditsToUse > balance ? fail(CreditFailure.NotEnough) : succeed(null);
}

/** The restaurants of an order's parts, refused when there is none or one is unknown. */
function samplesOf(
    request: ICheckoutQuoteRequest,
    lookup: SampleLookup,
): Result<readonly ISampleRestaurant[], CheckoutQuoteFailure> {
    if (request.parts.length === 0) {
        return fail(OrderFailure.NoItems);
    }
    const samples = request.parts.map((part) => lookup(part.restaurantId));
    const found = samples.filter((sample): sample is ISampleRestaurant => sample !== undefined);
    return found.length === samples.length
        ? succeed(found)
        : fail(OrderFailure.RestaurantNotFound);
}

/**
 * Checks an order's restaurants against its arrangements (FND-57, FND-73, FND-74, FND-100): pickup
 * from one restaurant only; a combined delivery within the limits of three close together; and a
 * slot within every restaurant's opening hours, that their kitchens and the ride to the address
 * can reach, or refused as too soon (U208).
 */
function checkRestaurants(
    samples: readonly ISampleRestaurant[],
    arrangements: OrderArrangements,
    deliveryAddress: Address,
    now: Instant,
): Result<null, CheckoutQuoteFailure> {
    const placesToCollect = samples.map((sample) => sample.restaurant);
    const pickup = checkPickupRestaurants(arrangements, placesToCollect);
    if (!pickup.isOk) {
        return pickup;
    }
    const restaurants = samples.filter((sample) => !isUbigoStore(sample));
    const first = required(restaurants[0] ?? samples[0], "an order's first restaurant");
    const stops = samples.map(restaurantStopOf);
    const limits = checkDeliveryStops(first.restaurant.position, stops);
    if (!limits.isOk) {
        return limits;
    }
    const { slot } = arrangements;
    if (slot === null) {
        return succeed(null);
    }
    const hours = samples.map((sample) => sample.restaurant.openingHours);
    const deliverTo = arrangements.isPickup() ? null : deliveryAddress.position;
    const doneBy = soonestDone(samples, deliverTo, now);
    const checked = checkSlot(slot, now, hours, doneBy);
    return checked.isOk ? succeed(null) : checked;
}

/**
 * Each part of an order priced as the backend would, for its arrangements (FND-55, FND-73,
 * FND-74): refused as `OrdersApi.quote` refuses a single order, and as a combined delivery's
 * limits refuse; a scheduled order's restaurants need only be open in the slot, and a pickup
 * order is priced at the restaurant, with no range. Ubigo's store is found as the lookup places
 * it, at the warehouse serving the order (U204).
 */
export function pricedCheckoutParts(
    request: ICheckoutQuoteRequest,
    now: Instant,
    lookup: SampleLookup = sampleRestaurant,
): Result<readonly IPricedOrder[], CheckoutQuoteFailure> {
    const samples = samplesOf(request, lookup);
    if (!samples.isOk) {
        return samples;
    }
    const arrangements = request.arrangements ?? OrderArrangements.standard;
    const checked = checkRestaurants(samples.value, arrangements, request.deliveryAddress, now);
    if (!checked.isOk) {
        return checked;
    }
    const at = arrangements.slot?.start ?? now;
    const priced = request.parts.map((part, index) => {
        const sample = required(samples.value[index], "a part's restaurant");
        const place = pricingPlaceOf(arrangements, sample.restaurant, request.deliveryAddress);
        return priceOrder(sample, part.items, place, at);
    });
    const values: IPricedOrder[] = [];
    for (const result of priced) {
        if (!result.isOk) {
            return result;
        }
        values.push(result.value);
    }
    return succeed(values);
}

/** An order's parts as the promotions read them. */
export function promotionsRequestOf(
    repricing: IRepricing,
    promoCode: string | null,
): IOrderPromotionsRequest {
    const { customer } = repricing;
    return {
        customerId: customer.customerId,
        parts: repricing.parts.map(({ sample, lines }) => ({
            restaurant: sample.restaurant,
            lines,
        })),
        deliveryFee: repricing.deliveryFee,
        deliveryAddress: repricing.deliveryAddress,
        promoCode,
        freeDishReward: repricing.freeDishReward,
        isMember: repricing.isMember,
        earlierOrderCount: customer.earlierOrderCount,
        at: customer.now,
    };
}

/** An order's price parts and what its promotions read, once its parts and fee are known. */
export interface IPricedParts {
    /** Every price part. */
    readonly priceParts: PriceParts;
    /** What the promotions read. */
    readonly promotions: IOrderPromotionsRequest;
}

/**
 * Prices an order's parts with every price part (REQ-CHK-3): every promotion that applies, with
 * at most one promo code, refused naming the condition that stops it (FND-70, FND-71); the
 * service fee and tip (FND-80, FND-81, FND-100); and the credits chosen, up to the total
 * (FND-67).
 */
export async function priceParts(
    services: ICheckoutServices,
    repricing: IRepricing,
): Promise<Result<IPricedParts, CheckoutQuoteFailure>> {
    const promotions = promotionsRequestOf(repricing, repricing.promoCode);
    const discounts = await services.promotions.discountsFor(promotions, repricing.placedOrderId);
    if (!discounts.isOk) {
        return discounts;
    }
    const linePrices = repricing.parts.flatMap((part) =>
        part.lines.map((line) => line.linePrice()).toArray(),
    );
    const foodTotal = sumMoney(linePrices);
    const parts = pricePartsOf({
        fulfilment: repricing.fulfilment,
        foodTotal,
        deliveryFee: repricing.deliveryFee,
        discounts: discounts.value,
        tip: repricing.tip,
        creditsToUse: repricing.creditsToUse,
    });
    return parts.isOk ? succeed({ priceParts: parts.value, promotions }) : parts;
}

/**
 * Prices an order from checkout as the backend would (REQ-CHK-3): each part's items at the
 * menu's prices, for its arrangements; the delivery fee of its stops, free at its base for a
 * member above 700 ALL (FND-78), the flat fee for Ubigo products alone (FND-97), none for pickup
 * (FND-74); every promotion that applies, each limited one to its restaurants' items (U188); the
 * service fee and tip, none for pickup (U150); and the credits chosen, up to the balance and the
 * total (FND-67).
 */
export async function priceCheckout(
    services: ICheckoutServices,
    customer: ICheckoutCustomer,
    request: ICheckoutQuoteRequest,
    lookup: SampleLookup = sampleRestaurant,
): Promise<Result<IPricedCheckout, CheckoutQuoteFailure>> {
    const parts = pricedCheckoutParts(request, customer.now, lookup);
    if (!parts.isOk) {
        return parts;
    }
    const arrangements = request.arrangements ?? OrderArrangements.standard;
    const fulfilment = fulfilmentOf(arrangements);
    const isMember = await services.membership.isMemberAt(customer.customerId, customer.now);
    const stops = parts.value.map(stopOf);
    const deliveryFee = deliveryFeeOf(stops, fulfilment, isMember);
    const balance = await checkBalance(services, customer, request.creditsToUse);
    const priced = await priceParts(services, {
        customer,
        fulfilment,
        parts: parts.value,
        deliveryFee,
        deliveryAddress: request.deliveryAddress,
        promoCode: request.promoCode,
        freeDishReward: request.freeDishReward?.rewardId ?? null,
        isMember,
        tip: request.tip,
        creditsToUse: request.creditsToUse,
        placedOrderId: null,
    });
    if (!balance.isOk) {
        return balance;
    }
    if (!priced.isOk) {
        return priced;
    }
    const { priceParts: prices, promotions } = priced.value;
    const foodAfter = prices.foodAfterPromotions();
    const tipOptions = tipOptionsOf(foodAfter, fulfilment);
    return succeed({
        arrangements,
        parts: parts.value,
        priceParts: prices,
        tipOptions,
        promotions,
        isMember,
    });
}

/** A priced checkout's quote, as checkout shows it: the first restaurant's, and every line. */
export function checkoutQuoteOf(priced: IPricedCheckout): CheckoutQuote {
    const first = required(priced.parts[0], "an order's first part");
    const { restaurant } = first.sample;
    const lines = priced.parts.flatMap((part) => part.lines.toArray());
    return CheckoutQuote.create({
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        lines: List(lines),
        priceParts: priced.priceParts,
        tipOptions: List(priced.tipOptions),
        earliestDelivery: first.delivery.earliest,
        latestDelivery: first.delivery.latest,
    });
}
