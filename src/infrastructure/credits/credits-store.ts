import { List, OrderedMap } from 'immutable';

import { toCustomerId } from '../../domain/account/customer-id';
import { CreditGrant } from '../../domain/credits/credit-grant';
import type { CreditGrantId } from '../../domain/credits/credit-grant-id';
import { toCreditGrantId } from '../../domain/credits/credit-grant-id';
import { CreditLedger } from '../../domain/credits/credit-ledger';
import type { CreditSource } from '../../domain/credits/credit-source';
import { CREDIT_SOURCES } from '../../domain/credits/credit-source';
import type { ICreditPortion } from '../../domain/credits/credit-portion';
import type { ICreditReturn } from '../../domain/credits/credit-spend';
import { CreditSpend } from '../../domain/credits/credit-spend';
import type { CreditSpendId } from '../../domain/credits/credit-spend-id';
import { toCreditSpendId } from '../../domain/credits/credit-spend-id';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toMoney } from '../../domain/system/money/numbers';
import type { Instant } from '../../domain/system/time/instant';
import { required } from '../../domain/system/validation/required';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition, IStoreMigration } from '../system/fake-backend/store-definition';
import type { StoredObject } from '../system/fake-backend/stored-object';
import { isStoredObject } from '../system/fake-backend/stored-object';
import { fromIsoTime, toIsoTime } from '../system/time/iso-time';
import type {
    IPersistedCreditGrant,
    IPersistedCreditLedger,
    IPersistedCreditPortion,
    IPersistedCreditReturn,
    IPersistedCreditSpend,
} from './persisted-credit-ledger';
import { CREDIT_LEDGER_SCHEMA_VERSION, isPersistedCreditLedger } from './persisted-credit-ledger';
import { sampleCreditLedgers } from './sample-credits';

/** A stored spend of schema version 1 with no part returns, as version 2 keeps it. */
const withNoPartReturns = (spend: unknown): unknown =>
    isStoredObject(spend) ? { ...spend, partReturns: [] } : spend;

/**
 * Version 1 to 2: spends gain their part returns, none for a ledger written before parts of a
 * spend could come back.
 */
const ADD_PART_RETURNS: IStoreMigration = {
    fromVersion: 1,
    migrate: (record: StoredObject): StoredObject | undefined => {
        const spends = record['spends'];
        if (!Array.isArray(spends)) {
            return undefined;
        }
        return { ...record, spends: spends.map(withNoPartReturns) };
    },
};

/**
 * The fake backend's `credits` store: one ledger per customer, with every grant and spend. It
 * starts with the sample credits, which a reset restores.
 */
export const CREDITS_STORE: IStoreDefinition<IPersistedCreditLedger> = {
    database: StorageDatabase.FakeBackend,
    name: 'credits',
    schemaVersion: CREDIT_LEDGER_SCHEMA_VERSION,
    seedVersion: 2,
    keyOf: (record) => record.customerId,
    seed: ({ now }) => sampleCreditLedgers(now).map(toPersistedCreditLedger),
    migrations: [ADD_PART_RETURNS],
    isRecord: isPersistedCreditLedger,
};

const timeOrNull = (moment: Instant | null): string | null =>
    moment === null ? null : toIsoTime(moment);

const fromTimeOrNull = (text: string | null): Instant | null =>
    text === null ? null : fromIsoTime(text);

const fromKeyOrNull = (text: string | null): IdempotencyKey | null =>
    text === null ? null : toIdempotencyKey(text);

function persistedGrant(grant: CreditGrant): IPersistedCreditGrant {
    return {
        id: grant.id,
        idempotencyKey: grant.idempotencyKey,
        source: grant.source,
        amount: grant.amount,
        earnedAt: toIsoTime(grant.earnedAt),
        expiresAt: toIsoTime(grant.expiresAt),
        remaining: grant.remaining,
    };
}

const persistedPortion = (portion: ICreditPortion): IPersistedCreditPortion => ({
    grantId: portion.grantId,
    amount: portion.amount,
});

const portionOfPersisted = (portion: IPersistedCreditPortion): ICreditPortion => ({
    grantId: toCreditGrantId(portion.grantId),
    amount: toMoney(portion.amount),
});

function returnOfPersisted(record: IPersistedCreditReturn): ICreditReturn {
    const portions = record.portions.map(portionOfPersisted);
    return Object.freeze({
        idempotencyKey: toIdempotencyKey(record.idempotencyKey),
        amount: toMoney(record.amount),
        at: fromIsoTime(record.at),
        portions: List(portions),
    });
}

function persistedSpend(spend: CreditSpend): IPersistedCreditSpend {
    const portions = spend.portions.map(persistedPortion);
    return {
        id: spend.id,
        idempotencyKey: spend.idempotencyKey,
        orderId: spend.orderId,
        amount: spend.amount,
        spentAt: toIsoTime(spend.spentAt),
        portions: portions.toArray(),
        returnedAt: timeOrNull(spend.returnedAt),
        returnKey: spend.returnKey,
        partReturns: spend.partReturns
            .map((part) => ({
                idempotencyKey: part.idempotencyKey,
                amount: part.amount,
                at: toIsoTime(part.at),
                portions: part.portions.map(persistedPortion).toArray(),
            }))
            .toArray(),
    };
}

/** A ledger as it is stored. */
export function toPersistedCreditLedger(ledger: CreditLedger): IPersistedCreditLedger {
    const grants = ledger.grants.valueSeq().map(persistedGrant);
    const spends = ledger.spends.valueSeq().map(persistedSpend);
    return {
        schemaVersion: CREDIT_LEDGER_SCHEMA_VERSION,
        customerId: ledger.customerId,
        grants: grants.toArray(),
        spends: spends.toArray(),
    };
}

function sourceOf(text: string): CreditSource {
    const source = CREDIT_SOURCES.find((candidate) => candidate === text);
    return required(source, `a credit source named ${text}`);
}

function grantOfPersisted(record: IPersistedCreditGrant): CreditGrant {
    const earnedAt = fromIsoTime(record.earnedAt);
    const expiresAt = fromIsoTime(record.expiresAt);
    return CreditGrant.create({
        id: toCreditGrantId(record.id),
        idempotencyKey: fromKeyOrNull(record.idempotencyKey),
        source: sourceOf(record.source),
        amount: toMoney(record.amount),
        earnedAt,
        expiresAt,
        remaining: toMoney(record.remaining),
    });
}

function spendOfPersisted(record: IPersistedCreditSpend): CreditSpend {
    const portions = record.portions.map(portionOfPersisted);
    const partReturns = record.partReturns.map(returnOfPersisted);
    const spentAt = fromIsoTime(record.spentAt);
    return CreditSpend.create({
        id: toCreditSpendId(record.id),
        idempotencyKey: toIdempotencyKey(record.idempotencyKey),
        orderId: toOrderId(record.orderId),
        amount: toMoney(record.amount),
        spentAt,
        portions: List(portions),
        returnedAt: fromTimeOrNull(record.returnedAt),
        returnKey: fromKeyOrNull(record.returnKey),
        partReturns: List(partReturns),
    });
}

/** A stored ledger as the domain's. */
export function fromPersistedCreditLedger(record: IPersistedCreditLedger): CreditLedger {
    const grantEntries = record.grants.map((stored): [CreditGrantId, CreditGrant] => {
        const grant = grantOfPersisted(stored);
        return [grant.id, grant];
    });
    const spendEntries = record.spends.map((stored): [CreditSpendId, CreditSpend] => {
        const spend = spendOfPersisted(stored);
        return [spend.id, spend];
    });
    return CreditLedger.create({
        customerId: toCustomerId(record.customerId),
        grants: OrderedMap(grantEntries),
        spends: OrderedMap(spendEntries),
    });
}
