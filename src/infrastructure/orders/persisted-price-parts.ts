import { List } from 'immutable';

import { DeliveryFee } from '../../domain/orders/pricing/delivery-fee';
import type { IPriceDiscount } from '../../domain/orders/pricing/price-discount';
import { PriceParts } from '../../domain/orders/pricing/price-parts';
import type { IStopSurcharge } from '../../domain/orders/pricing/stop-surcharge';
import { toPromotionId } from '../../domain/promotions/promotion-id';
import { PromotionTarget } from '../../domain/promotions/promotion-target';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { toMoney } from '../../domain/system/money/numbers';
import { required } from '../../domain/system/validation/required';
import { isStoredObject, isWholeFrom } from '../system/fake-backend/stored-object';

/** A surcharge for an extra stop as stored. */
export interface IPersistedSurcharge {
    /** The extra restaurant's or shop's ID. */
    readonly restaurantId: string;
    /** What it adds, in whole lek. */
    readonly amountLek: number;
}

/** A delivery fee as stored. */
export interface IPersistedDeliveryFee {
    /** The base restaurant's or shop's ID, or null when nothing is delivered. */
    readonly baseRestaurantId: string | null;
    /** The base before a member's free delivery, in whole lek. */
    readonly normalFeeLek: number;
    /** Whether the base is free for a member. */
    readonly isFreeForMember: boolean;
    /** The surcharges, in the order of their stops. */
    readonly surcharges: readonly IPersistedSurcharge[];
}

/** A promotion's discount as stored. */
export interface IPersistedDiscount {
    /** The promotion's ID. */
    readonly promotionId: string;
    /** Its name as the customer saw it. */
    readonly name: string;
    /** The promo code typed, or null. */
    readonly promoCode: string | null;
    /** The price part it came off. */
    readonly target: string;
    /** How much it took off, in whole lek. */
    readonly amountLek: number;
}

/** An order's price parts as stored, in whole lek. */
export interface IPersistedPriceParts {
    /** The food total. */
    readonly foodTotalLek: number;
    /** The delivery fee. */
    readonly deliveryFee: IPersistedDeliveryFee;
    /** The service fee. */
    readonly serviceFeeLek: number;
    /** The discounts. */
    readonly discounts: readonly IPersistedDiscount[];
    /** The tip chosen at checkout. */
    readonly tipLek: number;
    /** The credits used. */
    readonly creditsUsedLek: number;
}

const TARGETS: readonly string[] = Object.values(PromotionTarget);

const isText = (value: unknown): value is string => typeof value === 'string';
const isLek = (value: unknown): value is number => isWholeFrom(value, 0);
const isTextOrNull = (value: unknown): boolean => value === null || isText(value);

function isPersistedSurcharge(value: unknown): value is IPersistedSurcharge {
    return isStoredObject(value) && isText(value['restaurantId']) && isLek(value['amountLek']);
}

function isPersistedDeliveryFee(value: unknown): value is IPersistedDeliveryFee {
    if (!isStoredObject(value)) {
        return false;
    }
    const { surcharges } = value;
    return (
        isTextOrNull(value['baseRestaurantId']) &&
        isLek(value['normalFeeLek']) &&
        typeof value['isFreeForMember'] === 'boolean' &&
        Array.isArray(surcharges) &&
        surcharges.every(isPersistedSurcharge)
    );
}

function isPersistedDiscount(value: unknown): value is IPersistedDiscount {
    return (
        isStoredObject(value) &&
        isText(value['promotionId']) &&
        isText(value['name']) &&
        isTextOrNull(value['promoCode']) &&
        isText(value['target']) &&
        TARGETS.includes(value['target']) &&
        isWholeFrom(value['amountLek'], 1)
    );
}

/** Whether a stored value is a set of price parts. */
export function isPersistedPriceParts(value: unknown): value is IPersistedPriceParts {
    if (!isStoredObject(value)) {
        return false;
    }
    const { discounts } = value;
    return (
        ['foodTotalLek', 'serviceFeeLek', 'tipLek', 'creditsUsedLek'].every((key) =>
            isLek(value[key]),
        ) &&
        isPersistedDeliveryFee(value['deliveryFee']) &&
        Array.isArray(discounts) &&
        discounts.every(isPersistedDiscount)
    );
}

/** Price parts as stored. */
export function persistedPriceParts(parts: PriceParts): IPersistedPriceParts {
    const fee = parts.deliveryFee;
    const surcharges = fee.surcharges.map((surcharge) => ({
        restaurantId: surcharge.restaurantId,
        amountLek: surcharge.amount,
    }));
    const discounts = parts.discounts.map((discount) => ({
        promotionId: discount.promotionId,
        name: discount.name,
        promoCode: discount.promoCode,
        target: discount.target,
        amountLek: discount.amount,
    }));
    return {
        foodTotalLek: parts.foodTotal,
        deliveryFee: {
            baseRestaurantId: fee.baseRestaurantId,
            normalFeeLek: fee.normalFee,
            isFreeForMember: fee.isFreeForMember,
            surcharges: surcharges.toArray(),
        },
        serviceFeeLek: parts.serviceFee,
        discounts: discounts.toArray(),
        tipLek: parts.tip,
        creditsUsedLek: parts.creditsUsed,
    };
}

function deliveryFeeOf(persisted: IPersistedDeliveryFee): DeliveryFee {
    const surcharges = persisted.surcharges.map((surcharge): IStopSurcharge => ({
        restaurantId: toRestaurantId(surcharge.restaurantId),
        amount: toMoney(surcharge.amountLek),
    }));
    const base = persisted.baseRestaurantId;
    return DeliveryFee.create({
        baseRestaurantId: base === null ? null : toRestaurantId(base),
        normalFee: toMoney(persisted.normalFeeLek),
        isFreeForMember: persisted.isFreeForMember,
        surcharges: List(surcharges),
    });
}

function discountOf(persisted: IPersistedDiscount): IPriceDiscount {
    const target = Object.values(PromotionTarget).find(
        (candidate) => candidate === persisted.target,
    );
    const discount: IPriceDiscount = {
        promotionId: toPromotionId(persisted.promotionId),
        name: persisted.name,
        promoCode: persisted.promoCode,
        target: required(target, 'a stored discount target'),
        amount: toMoney(persisted.amountLek),
    };
    return Object.freeze(discount);
}

/** Stored price parts as the fake reads them. */
export function pricePartsOf(persisted: IPersistedPriceParts): PriceParts {
    const discounts = persisted.discounts.map(discountOf);
    const deliveryFee = deliveryFeeOf(persisted.deliveryFee);
    return PriceParts.create({
        foodTotal: toMoney(persisted.foodTotalLek),
        deliveryFee,
        serviceFee: toMoney(persisted.serviceFeeLek),
        discounts: List(discounts),
        tip: toMoney(persisted.tipLek),
        creditsUsed: toMoney(persisted.creditsUsedLek),
    });
}
