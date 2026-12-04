import type { CustomerId } from '../../domain/account/customer-id';
import { toCustomerId } from '../../domain/account/customer-id';
import type { CreditSpendId } from '../../domain/credits/credit-spend-id';
import { toCreditSpendId } from '../../domain/credits/credit-spend-id';
import { Fulfilment } from '../../domain/orders/pricing/fulfilment';
import type { AfterDeliveryTip } from '../../domain/orders/pricing/after-delivery-tip';
import { TipPaidWith } from '../../domain/orders/pricing/after-delivery-tip';
import { OrderBill } from '../../domain/orders/pricing/order-bill';
import { PaymentMethod } from '../../domain/orders/pricing/payment-choice';
import { toCardId } from '../../domain/payments/card-id';
import type { PaymentId } from '../../domain/payments/payment-id';
import { toPaymentId } from '../../domain/payments/payment-id';
import { toCount } from '../../domain/system/math/math';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toMoney } from '../../domain/system/money/numbers';
import type { Instant } from '../../domain/system/time/instant';
import { required } from '../../domain/system/validation/required';
import type { IPersistedRecord } from '../system/fake-backend/store-definition';
import type { StoredObject } from '../system/fake-backend/stored-object';
import { isStoredObject, isWholeFrom } from '../system/fake-backend/stored-object';
import { fromIsoTime, isIsoTime, toIsoTime } from '../system/time/iso-time';
import type { IBillChange, IBillPricing, IMoneyMove } from './bill-changes';
import type { IPersistedPriceParts } from './persisted-price-parts';
import { isPersistedPriceParts, persistedPriceParts, pricePartsOf } from './persisted-price-parts';

/** The schema version of the `order-bills` store's records. */
export const ORDER_BILLS_SCHEMA_VERSION = 2;

/** A tip added after delivery as stored. */
export interface IPersistedAfterDeliveryTip {
    /** Card or credits. */
    readonly paidWith: string;
    /** The tip, in whole lek. */
    readonly amountLek: number;
    /** The card payment, for a card tip; otherwise null. */
    readonly paymentId: string | null;
    /** The credit spend, for a credits tip; otherwise null. */
    readonly spendId: string | null;
    /** When it was added. */
    readonly addedAt: string;
    /** The key it was added with, so a retry finds it. */
    readonly idempotencyKey: string;
}

/**
 * How an order is paid, as the `order-bills` store keeps it beside the order
 * (docs/design/data/persistence.md): its price parts, payment, credits, the tip after delivery,
 * and when the money came back once the order ended without being delivered.
 */
export interface IPersistedOrderBill extends IPersistedRecord {
    /** The order's ID, the store's key. */
    readonly orderId: string;
    /** The customer who placed it. */
    readonly customerId: string;
    /** The key the order was placed with, so a retry finds it. */
    readonly idempotencyKey: string;
    /** Its price parts. */
    readonly priceParts: IPersistedPriceParts;
    /** Card or cash. */
    readonly paymentMethod: string;
    /** The card payment, or null. */
    readonly cardPaymentId: string | null;
    /** What a cash customer pays with, in whole lek, or null. */
    readonly payWithLek: number | null;
    /** The credit spend, or null. */
    readonly creditSpendId: string | null;
    /** The tip added after delivery, or null. */
    readonly tipAfterDelivery: IPersistedAfterDeliveryTip | null;
    /** When the card payment and credits came back, or null while they stand. */
    readonly settledAt: string | null;
    /** What it was priced with, to price it again as it changes; null for one of version 1. */
    readonly pricing: IPersistedBillPricing | null;
    /** Each change to what it costs after it was placed, in turn; added at version 2. */
    readonly changes: readonly IPersistedBillChange[];
    /** When its delivery was recorded with the promotions, or null; added at version 2. */
    readonly deliveredAt: string | null;
}

/** What an order was priced with, as stored. */
export interface IPersistedBillPricing {
    /** Delivery or pickup. */
    readonly fulfilment: string;
    /** The promo code typed, or null. */
    readonly promoCode: string | null;
    /** Whether the customer was a member. */
    readonly isMember: boolean;
    /** How many orders the customer had placed before. */
    readonly earlierOrderCount: number;
    /** The saved card it is paid by, or null. */
    readonly cardId: string | null;
}

/** Money moved to or from one payment or spend, as stored. */
export interface IPersistedMoneyMove {
    /** The card payment or credit spend. */
    readonly id: string;
    /** How much, in whole lek, above 0. */
    readonly amountLek: number;
}

/** A change to what an order costs, as stored. */
export interface IPersistedBillChange {
    /** The change's key. */
    readonly key: string;
    /** When it was made. */
    readonly at: string;
    /** The price parts after it. */
    readonly priceParts: IPersistedPriceParts;
    /** A card charge, or null. */
    readonly charge: IPersistedMoneyMove | null;
    /** A credit spend, or null. */
    readonly spend: IPersistedMoneyMove | null;
    /** Card refunds. */
    readonly cardRefunds: readonly IPersistedMoneyMove[];
    /** Credits returned. */
    readonly creditReturns: readonly IPersistedMoneyMove[];
}

/** An order's bill as the Checkout fake keeps it. */
export interface IStoredBill {
    /** How the order is paid. */
    readonly bill: OrderBill;
    /** The customer who placed it. */
    readonly customerId: CustomerId;
    /** The key the order was placed with. */
    readonly idempotencyKey: IdempotencyKey;
    /** The key the tip after delivery was added with, or null for none. */
    readonly tipKey: IdempotencyKey | null;
    /** When the money came back, once the order was declined or cancelled; null until then. */
    readonly settledAt: Instant | null;
    /** What it was priced with, to price it again as it changes; null when not known. */
    readonly pricing: IBillPricing | null;
    /** Each change to what it costs after it was placed, in turn. */
    readonly changes: readonly IBillChange[];
    /** When its delivery was recorded with the promotions, or null. */
    readonly deliveredAt: Instant | null;
}

const PAYMENT_METHODS: readonly string[] = Object.values(PaymentMethod);

const isText = (value: unknown): value is string => typeof value === 'string';
const isTextOrNull = (value: unknown): boolean => value === null || isText(value);
const isLekOrNull = (value: unknown): boolean => value === null || isWholeFrom(value, 0);
const isIsoOrNull = (value: unknown): boolean => value === null || isIsoTime(value);

function isPersistedTip(value: unknown): value is IPersistedAfterDeliveryTip {
    if (!isStoredObject(value)) {
        return false;
    }
    const isCard = value['paidWith'] === TipPaidWith.Card;
    const isCredits = value['paidWith'] === TipPaidWith.Credits;
    return (
        (isCard ? isText(value['paymentId']) : value['paymentId'] === null) &&
        (isCredits ? isText(value['spendId']) : value['spendId'] === null) &&
        (isCard || isCredits) &&
        isWholeFrom(value['amountLek'], 1) &&
        isIsoTime(value['addedAt']) &&
        isText(value['idempotencyKey'])
    );
}

const isPaymentMethod = (value: unknown): boolean =>
    isText(value) && PAYMENT_METHODS.includes(value);
const isTipOrNull = (value: unknown): boolean => value === null || isPersistedTip(value);

/** Whether a stored value is a bill at this release's schema version. */
const isMove = (value: unknown): boolean =>
    isStoredObject(value) && isText(value['id']) && isWholeFrom(value['amountLek'], 1);
const isMoveOrNull = (value: unknown): boolean => value === null || isMove(value);
const isMoves = (value: unknown): boolean => Array.isArray(value) && value.every(isMove);
const FULFILMENTS: readonly string[] = Object.values(Fulfilment);

const isPricingOrNull = (value: unknown): boolean =>
    value === null ||
    (isStoredObject(value) &&
        isText(value['fulfilment']) &&
        FULFILMENTS.includes(value['fulfilment']) &&
        isTextOrNull(value['promoCode']) &&
        typeof value['isMember'] === 'boolean' &&
        isWholeFrom(value['earlierOrderCount'], 0) &&
        isTextOrNull(value['cardId']));

const isChange = (value: unknown): boolean =>
    isStoredObject(value) &&
    isText(value['key']) &&
    isIsoTime(value['at']) &&
    isPersistedPriceParts(value['priceParts']) &&
    isMoveOrNull(value['charge']) &&
    isMoveOrNull(value['spend']) &&
    isMoves(value['cardRefunds']) &&
    isMoves(value['creditReturns']);

const isChanges = (value: unknown): boolean => Array.isArray(value) && value.every(isChange);

/** Whether a stored bill's version 2 fields hold: what it was priced with, its changes. */
const areChangesValid = (value: StoredObject): boolean =>
    isPricingOrNull(value['pricing']) &&
    isChanges(value['changes']) &&
    isIsoOrNull(value['deliveredAt']);

/** Whether a stored value is an order bill at the current schema version. */
export function isPersistedOrderBill(value: unknown): value is IPersistedOrderBill {
    if (!isStoredObject(value) || value['schemaVersion'] !== ORDER_BILLS_SCHEMA_VERSION) {
        return false;
    }
    return (
        ['orderId', 'customerId', 'idempotencyKey'].every((key) => isText(value[key])) &&
        isPersistedPriceParts(value['priceParts']) &&
        isPaymentMethod(value['paymentMethod']) &&
        ['cardPaymentId', 'creditSpendId'].every((key) => isTextOrNull(value[key])) &&
        isLekOrNull(value['payWithLek']) &&
        isTipOrNull(value['tipAfterDelivery']) &&
        isIsoOrNull(value['settledAt']) &&
        areChangesValid(value)
    );
}

function persistedTip(
    tip: AfterDeliveryTip,
    tipKey: IdempotencyKey | null,
): IPersistedAfterDeliveryTip {
    const key = required(tipKey, "a tip's key");
    const isCard = tip.paidWith === TipPaidWith.Card;
    return {
        paidWith: tip.paidWith,
        amountLek: tip.amount,
        paymentId: isCard ? tip.paymentId : null,
        spendId: isCard ? null : tip.spendId,
        addedAt: toIsoTime(tip.addedAt),
        idempotencyKey: key,
    };
}

/** A bill as the `order-bills` store keeps it. */
export function persistedOrderBill(stored: IStoredBill): IPersistedOrderBill {
    const { bill } = stored;
    const tip = bill.tipAfterDelivery;
    return {
        schemaVersion: ORDER_BILLS_SCHEMA_VERSION,
        orderId: bill.orderId,
        customerId: stored.customerId,
        idempotencyKey: stored.idempotencyKey,
        priceParts: persistedPriceParts(bill.priceParts),
        paymentMethod: bill.paymentMethod,
        cardPaymentId: bill.cardPaymentId,
        payWithLek: bill.payWith,
        creditSpendId: bill.creditSpendId,
        tipAfterDelivery: tip === null ? null : persistedTip(tip, stored.tipKey),
        settledAt: stored.settledAt === null ? null : toIsoTime(stored.settledAt),
        pricing: stored.pricing === null ? null : { ...stored.pricing },
        changes: stored.changes.map(persistedChange),
        deliveredAt: stored.deliveredAt === null ? null : toIsoTime(stored.deliveredAt),
    };
}

const persistedMove = <TId extends string>(move: IMoneyMove<TId>): IPersistedMoneyMove => ({
    id: move.id,
    amountLek: move.amount,
});

const persistedMoveOrNull = <TId extends string>(
    move: IMoneyMove<TId> | null,
): IPersistedMoneyMove | null => (move === null ? null : persistedMove(move));

function persistedChange(change: IBillChange): IPersistedBillChange {
    return {
        key: change.key,
        at: toIsoTime(change.at),
        priceParts: persistedPriceParts(change.priceParts),
        charge: persistedMoveOrNull(change.charge),
        spend: persistedMoveOrNull(change.spend),
        cardRefunds: change.cardRefunds.map(persistedMove),
        creditReturns: change.creditReturns.map(persistedMove),
    };
}

const paymentMoveOf = (move: IPersistedMoneyMove): IMoneyMove<PaymentId> => ({
    id: toPaymentId(move.id),
    amount: toMoney(move.amountLek),
});

const spendMoveOf = (move: IPersistedMoneyMove): IMoneyMove<CreditSpendId> => ({
    id: toCreditSpendId(move.id),
    amount: toMoney(move.amountLek),
});

function changeOf(persisted: IPersistedBillChange): IBillChange {
    return Object.freeze({
        key: toIdempotencyKey(persisted.key),
        at: fromIsoTime(persisted.at),
        priceParts: pricePartsOf(persisted.priceParts),
        charge: persisted.charge === null ? null : paymentMoveOf(persisted.charge),
        spend: persisted.spend === null ? null : spendMoveOf(persisted.spend),
        cardRefunds: persisted.cardRefunds.map(paymentMoveOf),
        creditReturns: persisted.creditReturns.map(spendMoveOf),
    });
}

function pricingOf(persisted: IPersistedBillPricing | null): IBillPricing | null {
    if (persisted === null) {
        return null;
    }
    const fulfilment =
        persisted.fulfilment === Fulfilment.Pickup ? Fulfilment.Pickup : Fulfilment.Delivery;
    return Object.freeze({
        fulfilment,
        promoCode: persisted.promoCode,
        isMember: persisted.isMember,
        earlierOrderCount: toCount(persisted.earlierOrderCount),
        cardId: persisted.cardId === null ? null : toCardId(persisted.cardId),
    });
}

function tipOf(persisted: IPersistedAfterDeliveryTip): AfterDeliveryTip {
    const amount = toMoney(persisted.amountLek);
    const addedAt = fromIsoTime(persisted.addedAt);
    if (persisted.paidWith === TipPaidWith.Card) {
        const paymentText = required(persisted.paymentId, "a card tip's payment");
        const paymentId = toPaymentId(paymentText);
        return Object.freeze({ paidWith: TipPaidWith.Card, amount, paymentId, addedAt });
    }
    const spendText = required(persisted.spendId, "a credits tip's spend");
    const spendId = toCreditSpendId(spendText);
    return Object.freeze({ paidWith: TipPaidWith.Credits, amount, spendId, addedAt });
}

const methodOf = (text: string): PaymentMethod =>
    text === PaymentMethod.Card ? PaymentMethod.Card : PaymentMethod.Cash;

/** A stored bill as the fake reads it. */
export function storedBillOf(persisted: IPersistedOrderBill): IStoredBill {
    const tip = persisted.tipAfterDelivery;
    const { cardPaymentId, creditSpendId, payWithLek, settledAt } = persisted;
    const bill = OrderBill.create({
        orderId: toOrderId(persisted.orderId),
        priceParts: pricePartsOf(persisted.priceParts),
        paymentMethod: methodOf(persisted.paymentMethod),
        cardPaymentId: cardPaymentId === null ? null : toPaymentId(cardPaymentId),
        payWith: payWithLek === null ? null : toMoney(payWithLek),
        creditSpendId: creditSpendId === null ? null : toCreditSpendId(creditSpendId),
        tipAfterDelivery: tip === null ? null : tipOf(tip),
    });
    const stored: IStoredBill = {
        bill,
        customerId: toCustomerId(persisted.customerId),
        idempotencyKey: toIdempotencyKey(persisted.idempotencyKey),
        tipKey: tip === null ? null : toIdempotencyKey(tip.idempotencyKey),
        settledAt: settledAt === null ? null : fromIsoTime(settledAt),
        pricing: pricingOf(persisted.pricing),
        changes: persisted.changes.map(changeOf),
        deliveredAt: persisted.deliveredAt === null ? null : fromIsoTime(persisted.deliveredAt),
    };
    return Object.freeze(stored);
}
