import { List } from 'immutable';

import { DeliveryFee } from '../../domain/orders/pricing/delivery-fee';
import { Fulfilment } from '../../domain/orders/pricing/fulfilment';
import type { IStopSurcharge } from '../../domain/orders/pricing/stop-surcharge';
import type { ITipOption } from '../../domain/orders/pricing/tip-choice';
import type { TipPercent } from '../../domain/orders/pricing/tip-percent';
import { TIP_PERCENTS } from '../../domain/orders/pricing/tip-percent';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import { NO_MONEY, sumMoney } from '../../domain/system/money/money';
import type { Money } from '../../domain/system/money/numbers';
import { toMoney } from '../../domain/system/money/numbers';
import { required } from '../../domain/system/validation/required';

const EXTRA_STOP_SURCHARGE_LEK = 100;
/** What each extra restaurant or shop adds to the delivery fee (FND-58, FND-86). */
export const EXTRA_STOP_SURCHARGE = toMoney(EXTRA_STOP_SURCHARGE_LEK);

const UBIGO_FLAT_FEE_LEK = 100;
/** The flat delivery fee of an order of Ubigo products alone (FND-97). */
export const UBIGO_FLAT_FEE = toMoney(UBIGO_FLAT_FEE_LEK);

const MEMBER_FREE_DELIVERY_ABOVE_LEK = 700;
/**
 * A member's base delivery fee is free when the food total before discounts is above this, not
 * at it (FND-78, FND-97).
 */
export const MEMBER_FREE_DELIVERY_ABOVE = toMoney(MEMBER_FREE_DELIVERY_ABOVE_LEK);

/** The service fee's share of the food total after promotions, in percent (FND-81). */
export const SERVICE_FEE_PERCENT = 5;

const LOWEST_SERVICE_FEE_LEK = 50;
/** The lowest service fee (FND-81). */
export const LOWEST_SERVICE_FEE = toMoney(LOWEST_SERVICE_FEE_LEK);

const HIGHEST_SERVICE_FEE_LEK = 200;
/** The highest service fee (FND-81). */
export const HIGHEST_SERVICE_FEE = toMoney(HIGHEST_SERVICE_FEE_LEK);

/** Percentages are rounded up to the next multiple of this many lek (FND-100). */
const ROUNDING_STEP_LEK = 10;

/** A hundred percent. */
const WHOLE_PERCENT = 100;

/**
 * One stop of an order as the pricing rules see it: a restaurant or shop, or a Ubigo warehouse,
 * with the food from it and its normal delivery fee to the address.
 */
export interface IPricedStop {
    /** The restaurant or shop, or Ubigo's store for a warehouse stop. */
    readonly restaurantId: RestaurantId;
    /** Whether it is a Ubigo warehouse, a free extra stop (FND-97). */
    readonly isUbigoWarehouse: boolean;
    /** Its items at their prices, before any discount. */
    readonly foodTotal: Money;
    /** Its normal delivery fee to the address. */
    readonly normalDeliveryFee: Money;
}

/**
 * A percentage of an amount, rounded up to the next 10 ALL, so 47 becomes 50 (FND-100). Worked
 * out in whole numbers, so no fraction is lost.
 */
export function percentRoundedUp(amount: Money, percent: number): Money {
    const hundredths = amount * percent;
    const steps = Math.ceil(hundredths / (WHOLE_PERCENT * ROUNDING_STEP_LEK));
    return toMoney(steps * ROUNDING_STEP_LEK);
}

/** The food total of every stop, Ubigo products included (FND-100). */
export function foodTotalOf(stops: readonly IPricedStop[]): Money {
    const totals = stops.map((stop) => stop.foodTotal);
    return sumMoney(totals);
}

/** Whether a member's base delivery fee is free for this food total before discounts. */
export const isFreeForMember = (isMember: boolean, foodTotal: Money): boolean =>
    isMember && foodTotal > MEMBER_FREE_DELIVERY_ABOVE;

/** A surcharge for each restaurant or shop after the first; warehouses are not among them. */
function surchargesFor(extraStops: readonly IPricedStop[]): List<IStopSurcharge> {
    const surcharges = extraStops.map((stop) => ({
        restaurantId: stop.restaurantId,
        amount: EXTRA_STOP_SURCHARGE,
    }));
    return List(surcharges);
}

/**
 * The delivery fee of an order's stops (FND-58, FND-74, FND-78, FND-97): none for pickup; for
 * Ubigo products alone, the flat fee; otherwise the first restaurant's or shop's normal fee, and
 * 100 ALL for each other one, while a Ubigo warehouse adds nothing. A member's base fee is free
 * when the food total before discounts, Ubigo products included, is above 700 ALL; the surcharges
 * stay. An order needs a stop.
 */
export function deliveryFeeOf(
    stops: readonly IPricedStop[],
    fulfilment: Fulfilment,
    isMember: boolean,
): DeliveryFee {
    const first = required(stops[0], "an order's first stop");
    if (fulfilment === Fulfilment.Pickup) {
        return DeliveryFee.none();
    }
    const foodTotal = foodTotalOf(stops);
    const isFree = isFreeForMember(isMember, foodTotal);
    const restaurants = stops.filter((stop) => !stop.isUbigoWarehouse);
    const [base, ...extras] = restaurants;
    if (base === undefined) {
        return DeliveryFee.create({
            baseRestaurantId: first.restaurantId,
            normalFee: UBIGO_FLAT_FEE,
            isFreeForMember: isFree,
            surcharges: List(),
        });
    }
    return DeliveryFee.create({
        baseRestaurantId: base.restaurantId,
        normalFee: base.normalDeliveryFee,
        isFreeForMember: isFree,
        surcharges: surchargesFor(extras),
    });
}

/**
 * The delivery fee of a placed delivery once its parts have changed (FND-59, FND-61, FND-100):
 * a dropped part's surcharge comes off, and when the first has dropped, the next becomes the base
 * at its normal fee to the address, which may go up or down; an added restaurant adds its
 * surcharge. A member's base that was free when the order was placed stays free, whatever the
 * food total comes to (U185). When every restaurant has dropped and only Ubigo products remain,
 * they are delivered at the Ubigo-only flat fee, free for a member above 700 ALL (U205). The
 * remaining stops keep their order; pickup has no fee to change.
 */
export function deliveryFeeNow(
    before: DeliveryFee,
    stops: readonly IPricedStop[],
    isMember: boolean,
): DeliveryFee {
    if (before.baseRestaurantId === null && before.normalFee === NO_MONEY) {
        return before;
    }
    const hasRestaurant = stops.some((stop) => !stop.isUbigoWarehouse);
    if (!hasRestaurant) {
        return deliveryFeeOf(stops, Fulfilment.Delivery, isMember);
    }
    const fee = deliveryFeeOf(stops, Fulfilment.Delivery, false);
    return DeliveryFee.create({
        baseRestaurantId: fee.baseRestaurantId,
        normalFee: fee.normalFee,
        isFreeForMember: before.isFreeForMember,
        surcharges: fee.surcharges,
    });
}

/**
 * The service fee (FND-81, FND-100): 5% of the food total after promotions, rounded up to the
 * next 10 ALL, then at least 50 ALL and at most 200 ALL. A pickup order pays none.
 */
export function serviceFeeOf(foodAfterPromotions: Money, fulfilment: Fulfilment): Money {
    if (fulfilment === Fulfilment.Pickup) {
        return NO_MONEY;
    }
    const share = percentRoundedUp(foodAfterPromotions, SERVICE_FEE_PERCENT);
    const atLeast = Math.max(share, LOWEST_SERVICE_FEE);
    const atMost = Math.min(atLeast, HIGHEST_SERVICE_FEE);
    return toMoney(atMost);
}

/** What a quick choice of tip comes to: its percentage of the food total after promotions. */
export const percentTipOf = (foodAfterPromotions: Money, percent: TipPercent): Money =>
    percentRoundedUp(foodAfterPromotions, percent);

/**
 * The quick choices of tip, 5, 10 and 15% of the food total after promotions, each rounded up to
 * the next 10 ALL (FND-80, FND-100). A pickup order offers none.
 */
export function tipOptionsOf(
    foodAfterPromotions: Money,
    fulfilment: Fulfilment,
): readonly ITipOption[] {
    if (fulfilment === Fulfilment.Pickup) {
        return [];
    }
    return TIP_PERCENTS.map((percent) => ({
        percent,
        amount: percentTipOf(foodAfterPromotions, percent),
    }));
}
