import { CardBrand } from '../../domain/payments/card-brand';
import { isCardLastFour } from '../../domain/payments/numbers';
import { PaymentPurpose } from '../../domain/payments/payment-purpose';
import { isWellFormedId } from '../../domain/system/ids/branded-id';
import type { IPersistedRecord } from '../system/fake-backend/store-definition';
import { isStoredObject } from '../system/fake-backend/stored-object';
import { isIsoTime } from '../system/time/iso-time';
import { isOneOf, isPositiveLek, isText } from './stored-values';

/** The schema version this release writes card payments at. */
export const CARD_PAYMENT_SCHEMA_VERSION = 1;

/** A card payment as the fake backend stores it, in the `card-payments` store, keyed by its ID. */
export interface IPersistedCardPayment extends IPersistedRecord {
    /** The payment, which is the record's key. */
    readonly paymentId: string;
    /** The customer whose card was charged. */
    readonly customerId: string;
    /** The key of the call that made it. */
    readonly idempotencyKey: string;
    /** The saved card charged. */
    readonly cardId: string;
    /** The card's brand, one of `CardBrand`. */
    readonly cardBrand: string;
    /** The last four digits of the card's number. */
    readonly lastFour: string;
    /** How much was charged, in whole lek above 0. */
    readonly amount: number;
    /** What it paid for, one of `PaymentPurpose`. */
    readonly purpose: string;
    /** When the card was charged, as ISO-8601 UTC. */
    readonly paidAt: string;
}

const BRANDS: readonly string[] = Object.values(CardBrand);
const PURPOSES: readonly string[] = Object.values(PaymentPurpose);

const isId = (value: unknown): boolean => isText(value) && isWellFormedId(value);

/** Whether a stored value is a card payment of this release's schema version. */
export function isPersistedCardPayment(value: unknown): value is IPersistedCardPayment {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === CARD_PAYMENT_SCHEMA_VERSION &&
        ['paymentId', 'customerId', 'idempotencyKey', 'cardId'].every((key) => isId(value[key])) &&
        isOneOf(value['cardBrand'], BRANDS) &&
        isText(value['lastFour']) &&
        isCardLastFour(value['lastFour']) &&
        isPositiveLek(value['amount']) &&
        isOneOf(value['purpose'], PURPOSES) &&
        isIsoTime(value['paidAt'])
    );
}
