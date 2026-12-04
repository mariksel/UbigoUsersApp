import { CREDIT_SOURCES } from '../../domain/credits/credit-source';
import { isWellFormedId } from '../../domain/system/ids/branded-id';
import type { IPersistedRecord } from '../system/fake-backend/store-definition';
import { isStoredObject, isWholeFrom } from '../system/fake-backend/stored-object';
import { isIsoTime } from '../system/time/iso-time';

/** The schema version this release writes credit ledgers at. */
export const CREDIT_LEDGER_SCHEMA_VERSION = 2;

/** A credit grant as stored, inside its customer's ledger. */
export interface IPersistedCreditGrant {
    /** The grant's ID. */
    readonly id: string;
    /** The key of the call that granted it; null for sample data. */
    readonly idempotencyKey: string | null;
    /** Where it came from: one of the credit sources. */
    readonly source: string;
    /** How much was granted, in whole lek, above 0. */
    readonly amount: number;
    /** When it was earned, as ISO-8601 UTC. */
    readonly earnedAt: string;
    /** When it expires, as ISO-8601 UTC. */
    readonly expiresAt: string;
    /** How much is left, in whole lek. */
    readonly remaining: number;
}

/** What a spend took from one grant, as stored. */
export interface IPersistedCreditPortion {
    /** The grant's ID. */
    readonly grantId: string;
    /** How much was taken, in whole lek, above 0. */
    readonly amount: number;
}

/** Part of a spend come back, as stored. */
export interface IPersistedCreditReturn {
    /** The key of the call that returned it. */
    readonly idempotencyKey: string;
    /** How much came back, in whole lek, above 0. */
    readonly amount: number;
    /** When it came back, as ISO-8601 UTC. */
    readonly at: string;
    /** What went back to each grant. */
    readonly portions: readonly IPersistedCreditPortion[];
}

/** A spend of credits as stored, inside its customer's ledger. */
export interface IPersistedCreditSpend {
    /** The spend's ID. */
    readonly id: string;
    /** The key of the call that spent it. */
    readonly idempotencyKey: string;
    /** The order the credits paid for. */
    readonly orderId: string;
    /** How much was spent, in whole lek. */
    readonly amount: number;
    /** When it was spent, as ISO-8601 UTC. */
    readonly spentAt: string;
    /** What was taken from each grant. */
    readonly portions: readonly IPersistedCreditPortion[];
    /** When it came back, as ISO-8601 UTC; null while it stays spent. */
    readonly returnedAt: string | null;
    /** The key of the call that returned it; null while it stays spent. */
    readonly returnKey: string | null;
    /** The parts of it come back before, in turn; added at schema version 2. */
    readonly partReturns: readonly IPersistedCreditReturn[];
}

/**
 * One customer's credits as the fake backend stores them, in the `credits` store, keyed by the
 * customer: every grant and every spend, in one record, so a spend changes them in one write.
 */
export interface IPersistedCreditLedger extends IPersistedRecord {
    /** The customer whose credits they are, which is the record's key. */
    readonly customerId: string;
    /** Every grant, in the order they were added. */
    readonly grants: readonly IPersistedCreditGrant[];
    /** Every spend, in the order they were made. */
    readonly spends: readonly IPersistedCreditSpend[];
}

const isId = (value: unknown): boolean => typeof value === 'string' && isWellFormedId(value);

const isIdOrNull = (value: unknown): boolean => value === null || isId(value);

const isTimeOrNull = (value: unknown): boolean => value === null || isIsoTime(value);

const isSource = (value: unknown): boolean =>
    typeof value === 'string' && CREDIT_SOURCES.some((source) => source === value);

const isListOf = (value: unknown, isItem: (item: unknown) => boolean): boolean =>
    Array.isArray(value) && value.every(isItem);

function isPersistedGrant(value: unknown): boolean {
    return (
        isStoredObject(value) &&
        isId(value['id']) &&
        isIdOrNull(value['idempotencyKey']) &&
        isSource(value['source']) &&
        isWholeFrom(value['amount'], 1) &&
        isIsoTime(value['earnedAt']) &&
        isIsoTime(value['expiresAt']) &&
        isWholeFrom(value['remaining'], 0)
    );
}

const isPersistedPortion = (value: unknown): boolean =>
    isStoredObject(value) && isId(value['grantId']) && isWholeFrom(value['amount'], 1);

const isPersistedReturn = (value: unknown): boolean =>
    isStoredObject(value) &&
    isId(value['idempotencyKey']) &&
    isWholeFrom(value['amount'], 1) &&
    isIsoTime(value['at']) &&
    isListOf(value['portions'], isPersistedPortion);

function isPersistedSpend(value: unknown): boolean {
    return (
        isStoredObject(value) &&
        isId(value['id']) &&
        isId(value['idempotencyKey']) &&
        isId(value['orderId']) &&
        isWholeFrom(value['amount'], 1) &&
        isIsoTime(value['spentAt']) &&
        isListOf(value['portions'], isPersistedPortion) &&
        isTimeOrNull(value['returnedAt']) &&
        isIdOrNull(value['returnKey']) &&
        isListOf(value['partReturns'], isPersistedReturn)
    );
}

/** Whether a stored value is a credit ledger of this release's schema version. */
export function isPersistedCreditLedger(value: unknown): value is IPersistedCreditLedger {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === CREDIT_LEDGER_SCHEMA_VERSION &&
        isId(value['customerId']) &&
        isListOf(value['grants'], isPersistedGrant) &&
        isListOf(value['spends'], isPersistedSpend)
    );
}
