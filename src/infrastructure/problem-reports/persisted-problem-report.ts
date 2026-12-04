import { PROBLEM_KINDS } from '../../domain/problem-reports/problem-kind';
import { RefundMethod } from '../../domain/problem-reports/refund-method';
import { isWellFormedId } from '../../domain/system/ids/branded-id';
import type { IPersistedRecord, IStoreMigration } from '../system/fake-backend/store-definition';
import type { StoredObject } from '../system/fake-backend/stored-object';
import { isStoredObject, isWholeFrom } from '../system/fake-backend/stored-object';
import { isIsoTime } from '../system/time/iso-time';

/** The schema version this release writes problem reports at: 2 added each item's units. */
export const PROBLEM_REPORT_SCHEMA_VERSION = 2;

/** An item a report names, as it is stored. */
export interface IPersistedReportedItem {
    /** Which of the order's lines it is, from 0. */
    readonly lineIndex: number;
    /** Its name, as the order has it. */
    readonly name: string;
    /** How many of the line's units it names, from 1 (U201). */
    readonly quantity: number;
    /** What those units were paid, after the promotions on them, in whole lek (U201). */
    readonly priceLek: number;
}

/**
 * The record the fake backend stores for an order problem, in the `problem-reports` store, keyed
 * by its ID, with the idempotency key it came with, so sending it again keeps one record (O-3).
 */
export interface IPersistedProblemReport extends IPersistedRecord {
    /** Its ID, which is the record's key. */
    readonly reportId: string;
    /** The key the customer sent it with. */
    readonly idempotencyKey: string;
    /** The order it is about. */
    readonly orderId: string;
    /** The customer who reported it. */
    readonly customerId: string;
    /** What went wrong: one of the problem kinds. */
    readonly kind: string;
    /** The items it names. */
    readonly items: readonly IPersistedReportedItem[];
    /** The photos, up to 3, each as an image data URL. */
    readonly photos: readonly string[];
    /** When it was reported, as ISO-8601 UTC. */
    readonly reportedAt: string;
    /** The card payment the order was paid with; null when no card paid it. */
    readonly cardPaymentId: string | null;
    /** `credits` or `card`, as the customer chose. */
    readonly refundMethod: string;
    /** The refund, in whole lek; null until it is reviewed. */
    readonly refundAmount: number | null;
    /** When the refund was given, as ISO-8601 UTC; null until then. */
    readonly refundedAt: string | null;
}

const KINDS: readonly unknown[] = PROBLEM_KINDS;
const METHODS: readonly unknown[] = Object.values(RefundMethod);

const isId = (value: unknown): value is string =>
    typeof value === 'string' && isWellFormedId(value);

const orNull =
    (isValue: (value: unknown) => boolean) =>
    (value: unknown): boolean =>
        value === null || isValue(value);

const isText = (value: unknown): boolean => typeof value === 'string' && value.trim() !== '';

function isItem(value: unknown): boolean {
    return (
        isStoredObject(value) &&
        isWholeFrom(value['lineIndex'], 0) &&
        isText(value['name']) &&
        isWholeFrom(value['quantity'], 1) &&
        isWholeFrom(value['priceLek'], 0)
    );
}

const isItemList = (value: unknown): boolean => Array.isArray(value) && value.every(isItem);

const isPhotoList = (value: unknown): boolean => Array.isArray(value) && value.every(isText);

function hasReportFields(value: StoredObject): boolean {
    return (
        isId(value['reportId']) &&
        isId(value['idempotencyKey']) &&
        isId(value['orderId']) &&
        isId(value['customerId']) &&
        KINDS.includes(value['kind']) &&
        isItemList(value['items']) &&
        isPhotoList(value['photos']) &&
        isIsoTime(value['reportedAt'])
    );
}

function hasRefundFields(value: StoredObject): boolean {
    return (
        orNull(isId)(value['cardPaymentId']) &&
        orNull((amount) => isWholeFrom(amount, 1))(value['refundAmount']) &&
        METHODS.includes(value['refundMethod']) &&
        orNull(isIsoTime)(value['refundedAt'])
    );
}

/** Whether a stored value is a problem report of this release's schema version. */
export function isPersistedProblemReport(value: unknown): value is IPersistedProblemReport {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === PROBLEM_REPORT_SCHEMA_VERSION &&
        hasReportFields(value) &&
        hasRefundFields(value)
    );
}

/**
 * A version 1 item as version 2 stores it: a version 1 report named whole lines without their
 * units, so each item is read as one unit at the price it stored.
 */
function itemWithUnits(item: unknown): unknown {
    return isStoredObject(item) ? { ...item, quantity: 1 } : item;
}

/** A version 1 report as version 2 stores it, its items with their units (U201). */
function withItemUnits(record: StoredObject): StoredObject | undefined {
    const items = record['items'];
    return Array.isArray(items) ? { ...record, items: items.map(itemWithUnits) } : undefined;
}

/** The `problem-reports` store's migration chain: version 1 to 2 adds each item's units. */
export const PROBLEM_REPORT_MIGRATIONS: readonly IStoreMigration[] = [
    { fromVersion: 1, migrate: withItemUnits },
];
