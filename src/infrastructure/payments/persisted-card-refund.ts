import { isWellFormedId } from '../../domain/system/ids/branded-id';
import type { IPersistedRecord } from '../system/fake-backend/store-definition';
import { isStoredObject } from '../system/fake-backend/stored-object';
import { isIsoTime } from '../system/time/iso-time';
import { isPositiveLek, isText } from './stored-values';

/**
 * The schema version this release writes card refunds at: 2 adds when the refund reached the
 * card (U216).
 */
export const CARD_REFUND_SCHEMA_VERSION = 2;

/** A refund to a card as the fake backend stores it, in the `card-refunds` store, by its ID. */
export interface IPersistedCardRefund extends IPersistedRecord {
    /** The refund, which is the record's key. */
    readonly refundId: string;
    /** The payment it gives back some of. */
    readonly paymentId: string;
    /** The customer whose payment it was. */
    readonly customerId: string;
    /** The key of the call that made it. */
    readonly idempotencyKey: string;
    /** How much it gives back, in whole lek above 0. */
    readonly amount: number;
    /** When it was made, as ISO-8601 UTC. */
    readonly refundedAt: string;
    /** When it reached the card, as ISO-8601 UTC; null while it is on its way (U216). */
    readonly arrivedAt: string | null;
}

const isId = (value: unknown): boolean => isText(value) && isWellFormedId(value);

/** Whether a stored value is a card refund of this release's schema version. */
export function isPersistedCardRefund(value: unknown): value is IPersistedCardRefund {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === CARD_REFUND_SCHEMA_VERSION &&
        ['refundId', 'paymentId', 'customerId', 'idempotencyKey'].every((key) =>
            isId(value[key]),
        ) &&
        isPositiveLek(value['amount']) &&
        isIsoTime(value['refundedAt']) &&
        (value['arrivedAt'] === null || isIsoTime(value['arrivedAt']))
    );
}
