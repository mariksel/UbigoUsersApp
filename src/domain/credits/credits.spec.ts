import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { toCustomerId } from '../account/customer-id';
import { deepFrozen } from '../system/classes/deep-freeze.testing';
import { toIdempotencyKey } from '../system/ids/idempotency-key';
import { toOrderId } from '../system/ids/order-id';
import { toMoney } from '../system/money/numbers';
import { Duration } from '../system/time/duration';
import { Instant } from '../system/time/instant';
import { excessOf, lessMoney, smallerMoney } from './amounts';
import { creditsBackOnDrop, mostCreditsFor } from './credit-amounts';
import { daysOf, expiryOf } from './credit-expiry';
import { CreditFailure } from './credit-failure';
import { bySpendingOrder, CreditGrant } from './credit-grant';
import { toCreditGrantId } from './credit-grant-id';
import type { ISpendCredits } from './credit-ledger';
import { CreditLedger } from './credit-ledger';
import { CREDIT_SOURCES, CreditSource } from './credit-source';
import { CreditSpend } from './credit-spend';
import { toCreditSpendId } from './credit-spend-id';

const at = (epochMilliseconds: number): Instant => Instant.ofEpochMilliseconds(epochMilliseconds);

/** 2026-12-03 12:00 UTC. */
const NOW = at(1_796_299_200_000);
const DAY = daysOf(1);
const A_MILLISECOND = Duration.ofMilliseconds(1);
const CUSTOMER = toCustomerId('customer-1');
const ORDER = toOrderId('order-1');
const KEY = toIdempotencyKey('key-1');
const OTHER_KEY = toIdempotencyKey('key-2');

/** A grant: its ID, its amount, and how many days before now it was earned. */
type GrantOf = readonly [id: string, amount: number, daysAgo?: number];

/** A grant of an amount, earned some days before now, all of it left. */
function grant(id: string, amount: number, daysAgo = 0): CreditGrant {
    const ago = daysOf(daysAgo);
    const earnedAt = NOW.minus(ago);
    return CreditGrant.createNew({
        id: toCreditGrantId(id),
        idempotencyKey: null,
        source: CreditSource.Cashback,
        amount: toMoney(amount),
        earnedAt,
    });
}

/** A ledger with grants, deep-frozen. */
function ledgerWith(...grants: readonly CreditGrant[]): CreditLedger {
    const empty = CreditLedger.empty(CUSTOMER);
    const ledger = grants.reduce((sofar, added) => sofar.withGrant(added), empty);
    return deepFrozen(ledger);
}

/** A ledger with the grants described, deep-frozen. */
function ledgerOf(...described: readonly GrantOf[]): CreditLedger {
    const grants = described.map(([id, amount, daysAgo]) => grant(id, amount, daysAgo));
    return ledgerWith(...grants);
}

/** A grant less an amount taken from it. */
function taken(made: CreditGrant, amount: number): CreditGrant {
    const money = toMoney(amount);
    return made.taking(money);
}

/** A grant with an amount given back to it. */
function restored(made: CreditGrant, amount: number): CreditGrant {
    const money = toMoney(amount);
    return made.restoring(money);
}

/** The IDs of grants, in order. */
const idsOf = (grants: Iterable<CreditGrant>): string[] => Array.from(grants, (made) => made.id);

/** A request to spend an amount on an order of a total. */
const spendOf = (amount: number, orderTotal = 1000, key = KEY): ISpendCredits => ({
    id: toCreditSpendId(`spend-${key}`),
    idempotencyKey: key,
    orderId: ORDER,
    amount: toMoney(amount),
    orderTotal: toMoney(orderTotal),
    at: NOW,
});

/** The ledger with grants, after a spend that must succeed. */
function spentFrom(amount: number, ...described: readonly GrantOf[]): CreditLedger {
    const ledger = ledgerOf(...described);
    return spent(ledger, amount);
}

/** The ledger after a spend that must succeed. */
function spent(ledger: CreditLedger, amount: number): CreditLedger {
    const request = spendOf(amount);
    const result = ledger.spend(request);
    if (!result.isOk) {
        throw new Error(`The spend failed with ${result.code}.`);
    }
    return result.value.ledger;
}

describe('when a grant expires', () => {
    it.each([
        ['a December grant', 1_796_299_200_000, 1_827_835_200_000],
        ['a grant whose year ahead holds 29 February', 1_831_537_800_000, 1_863_160_200_000],
        ['a grant earned on 29 February', 1_835_431_200_000, 1_866_967_200_000],
        ['a March grant before a leap February', 1_803_859_200_000, 1_835_481_600_000],
        ['a grant the day before 29 February', 1_835_395_140_000, 1_867_017_540_000],
        ['a grant in a century year that is not leap', 4_076_006_400_000, 4_107_542_400_000],
        ['a grant in a century year that is leap', 947_462_400_000, 979_084_800_000],
    ])('expires %s 12 months later', (_case, earned, expected) => {
        const earnedAt = at(earned);

        const expiresAt = expiryOf(earnedAt);

        expect(expiresAt.epochMilliseconds).toBe(expected);
    });
});

describe('a credit grant', () => {
    it('is earned whole, expiring 12 months later', () => {
        const made = grant('grant-1', 500);

        expect(made.remaining).toBe(500);
        expect(made.expiresAt.epochMilliseconds).toBe(1_827_835_200_000);
    });

    it.each([
        ['no amount', 0, 0],
        ['more left than granted', 100, 101],
    ])('refuses %s', (_case, amount, remaining) => {
        const make = (): CreditGrant =>
            CreditGrant.create({
                id: toCreditGrantId('grant-1'),
                idempotencyKey: null,
                source: CreditSource.GiftCard,
                amount: toMoney(amount),
                earnedAt: NOW,
                expiresAt: NOW.plus(DAY),
                remaining: toMoney(remaining),
            });

        expect(make).toThrow(RangeError);
    });

    it('refuses an expiry before it was earned', () => {
        const made = grant('grant-1', 100);
        const before = NOW.minus(DAY);

        const expire = (): CreditGrant => made.expiringAt(before);

        expect(expire).toThrow(RangeError);
    });

    it('counts until its expiry, and not from it', () => {
        const made = grant('grant-1', 100);
        const justBefore = made.expiresAt.minus(A_MILLISECOND);

        const before = made.availableAt(justBefore);
        const atExpiry = made.availableAt(made.expiresAt);

        expect(before).toBe(100);
        expect(atExpiry).toBe(0);
    });

    it('gives back what was taken, and no more than was granted', () => {
        const made = grant('grant-1', 100);
        const less = taken(made, 60);

        const back = restored(less, 60);
        const overfill = (): CreditGrant => restored(back, 1);

        expect(less.remaining).toBe(40);
        expect(back.remaining).toBe(100);
        expect(overfill).toThrow(RangeError);
    });

    it('cannot give more than is left', () => {
        const made = grant('grant-1', 100);

        const take = (): CreditGrant => taken(made, 101);

        expect(take).toThrow(RangeError);
    });

    it('can expire at once, on the day it was earned', () => {
        const made = grant('grant-1', 100);

        const expired = made.expiringAt(NOW);

        const isExpired = expired.isExpiredAt(NOW);
        expect(isExpired).toBe(true);
    });

    it.each(CREDIT_SOURCES)('can come from %s', (source) => {
        const made = CreditGrant.createNew({
            id: toCreditGrantId('grant-1'),
            idempotencyKey: KEY,
            source,
            amount: toMoney(10),
            earnedAt: NOW,
        });

        expect(made.source).toBe(source);
    });
});

describe('the order grants are spent in', () => {
    it('puts the grant closest to expiry first', () => {
        const older = grant('grant-b', 100, 10);
        const newer = grant('grant-a', 100, 1);

        const sorted = [newer, older].toSorted(bySpendingOrder);

        const ids = idsOf(sorted);
        expect(ids).toEqual(['grant-b', 'grant-a']);
    });

    it('puts the earliest earned first among those expiring together', () => {
        const tomorrow = NOW.plus(DAY);
        const first = grant('grant-b', 100).expiringAt(tomorrow);
        const later = CreditGrant.create({
            id: toCreditGrantId('grant-a'),
            idempotencyKey: null,
            source: CreditSource.Cashback,
            amount: toMoney(100),
            earnedAt: NOW.plus(A_MILLISECOND),
            expiresAt: tomorrow,
            remaining: toMoney(100),
        });

        const sorted = [later, first].toSorted(bySpendingOrder);

        const ids = idsOf(sorted);
        expect(ids).toEqual(['grant-b', 'grant-a']);
    });

    it('goes by ID among grants earned and expiring together', () => {
        const second = grant('grant-b', 100);
        const first = grant('grant-a', 100);

        const sorted = [second, first].toSorted(bySpendingOrder);

        const ids = idsOf(sorted);
        expect(ids).toEqual(['grant-a', 'grant-b']);
    });
});

describe('a credit ledger', () => {
    it('starts with no credits', () => {
        const ledger = CreditLedger.empty(CUSTOMER);

        const balance = ledger.balanceAt(NOW);

        expect(balance).toBe(0);
    });

    it('counts only grants not yet expired in the balance', () => {
        const ledger = ledgerOf(['grant-old', 300, 400], ['grant-new', 200]);

        const balance = ledger.balanceAt(NOW);

        expect(balance).toBe(200);
    });

    it('lists the grants with credits left, closest to expiry first', () => {
        const ledger = ledgerOf(
            ['grant-new', 100, 1],
            ['grant-old', 100, 30],
            ['grant-gone', 100, 400],
        );

        const available = ledger.availableAt(NOW);

        const ids = idsOf(available);
        expect(ids).toEqual(['grant-old', 'grant-new']);
    });

    it('refuses a grant it holds already', () => {
        const ledger = ledgerOf(['grant-1', 100]);
        const again = grant('grant-1', 100);

        const add = (): CreditLedger => ledger.withGrant(again);

        expect(add).toThrow(RangeError);
    });

    it('finds a grant by the key it was made under', () => {
        const keyed = CreditGrant.createNew({
            id: toCreditGrantId('grant-1'),
            idempotencyKey: KEY,
            source: CreditSource.SupportGoodwill,
            amount: toMoney(50),
            earnedAt: NOW,
        });
        const ledger = ledgerWith(keyed);

        const found = ledger.grantWithKey(KEY);
        const missing = ledger.grantWithKey(OTHER_KEY);

        expect(found).toBe(keyed);
        expect(missing).toBeUndefined();
    });

    it('expires a grant at a moment, or finds none to expire', () => {
        const ledger = ledgerOf(['grant-1', 100]);

        const held = toCreditGrantId('grant-1');
        const unknown = toCreditGrantId('grant-2');

        const expired = ledger.expiringGrant(held, NOW);
        const missing = ledger.expiringGrant(unknown, NOW);

        const balance = expired?.balanceAt(NOW);
        expect(balance).toBe(0);
        expect(missing).toBeUndefined();
    });
});

describe('spending credits', () => {
    it('takes them from the grants closest to expiry first', () => {
        const ledger = ledgerOf(['grant-new', 300, 1], ['grant-old', 200, 30]);
        const request = spendOf(250);

        const result = ledger.spend(request);

        expect(result.isOk).toBe(true);
        const { spend, ledger: after } = result.isOk ? result.value : ({} as never);
        const portions = spend.portions.toArray();
        const balance = after.balanceAt(NOW);
        expect(portions).toEqual([
            { grantId: 'grant-old', amount: 200 },
            { grantId: 'grant-new', amount: 50 },
        ]);
        expect(balance).toBe(250);
    });

    it('skips expired grants', () => {
        const ledger = ledgerOf(['grant-gone', 500, 400], ['grant-1', 100]);
        const request = spendOf(100);

        const result = ledger.spend(request);

        const portions = result.isOk && result.value.spend.portions.toArray();
        expect(portions).toEqual([{ grantId: 'grant-1', amount: 100 }]);
    });

    it('may pay the whole total', () => {
        const ledger = ledgerOf(['grant-1', 1000]);
        const request = spendOf(640, 640);

        const result = ledger.spend(request);

        expect(result.isOk && result.value.spend.amount).toBe(640);
    });

    it.each([
        ['no amount', 0, 1000, CreditFailure.NoAmount],
        ['more than the order total', 501, 500, CreditFailure.OverOrderTotal],
        ['more than the balance', 301, 1000, CreditFailure.NotEnough],
    ])('refuses %s', (_case, amount, orderTotal, code) => {
        const ledger = ledgerOf(['grant-1', 300], ['grant-gone', 900, 400]);
        const request = spendOf(amount, orderTotal);

        const result = ledger.spend(request);

        expect(result).toEqual({ isOk: false, code });
    });

    it('gives the same spend again for the same key, spending nothing more', () => {
        const ledger = spentFrom(100, ['grant-1', 300]);
        const again = spendOf(100);

        const result = ledger.spend(again);

        const balance = ledger.balanceAt(NOW);
        expect(result.isOk && result.value.ledger).toBe(ledger);
        expect(balance).toBe(200);
    });
});

describe('returning a spend', () => {
    const returnOf = (
        key = OTHER_KEY,
        moment = NOW,
    ): Parameters<CreditLedger['returnSpend']>[0] => ({
        spendId: toCreditSpendId(`spend-${KEY}`),
        idempotencyKey: key,
        at: moment,
    });

    it('puts the credits back on their grants, with their original expiry', () => {
        const original = ledgerOf(['grant-1', 300, 5], ['grant-2', 300, 1]);
        const ledger = spent(original, 400);
        const request = returnOf();

        const result = ledger.returnSpend(request);

        const after = result.isOk ? result.value.ledger : ledger;
        const balance = after.balanceAt(NOW);
        const expiries = after.grants.toList().map((made) => made.expiresAt);
        const originalExpiries = original.grants.toList().map((made) => made.expiresAt);
        expect(balance).toBe(600);
        expect(expiries).toEqual(originalExpiries);
        expect(result.isOk && result.value.spend.returnedAt).toBe(NOW);
    });

    it('leaves a grant that expired meanwhile expired', () => {
        const ledger = spentFrom(400, ['grant-1', 300, 364], ['grant-2', 300]);
        const later = NOW.plus(DAY).plus(DAY);
        const request = returnOf(OTHER_KEY, later);

        const result = ledger.returnSpend(request);

        const balance = result.isOk && result.value.ledger.balanceAt(later);
        expect(balance).toBe(300);
    });

    it('gives the same return again for the same key', () => {
        const ledger = spentFrom(100, ['grant-1', 300]);
        const request = returnOf();
        const first = ledger.returnSpend(request);
        const returned = first.isOk ? first.value.ledger : ledger;

        const again = returned.returnSpend(request);

        expect(again.isOk && again.value.ledger).toBe(returned);
    });

    it('refuses a spend returned under another key', () => {
        const ledger = spentFrom(100, ['grant-1', 300]);
        const request = returnOf();
        const first = ledger.returnSpend(request);
        const returned = first.isOk ? first.value.ledger : ledger;
        const otherKey = toIdempotencyKey('key-3');
        const other = returnOf(otherKey);

        const again = returned.returnSpend(other);

        expect(again).toEqual({ isOk: false, code: CreditFailure.AlreadyReturned });
    });

    it('refuses a spend it does not hold', () => {
        const ledger = ledgerOf(['grant-1', 300]);
        const request = returnOf();

        const result = ledger.returnSpend(request);

        expect(result).toEqual({ isOk: false, code: CreditFailure.SpendNotFound });
    });
});

describe('returning part of a spend (U202)', () => {
    const spendId = toCreditSpendId(`spend-${KEY}`);
    const partOf = (
        amount: number,
        key = OTHER_KEY,
    ): Parameters<CreditLedger['returnPart']>[0] => ({
        spendId,
        idempotencyKey: key,
        at: NOW,
        amount: toMoney(amount),
    });
    const soonFirst = (): CreditLedger =>
        spentFrom(500, ['grant-1', 300, 360], ['grant-2', 300, 1]);

    it('gives back the latest-expiring credits first, each keeping its expiry', () => {
        const ledger = soonFirst();
        const request = partOf(250);

        const result = ledger.returnPart(request);

        const after = result.isOk ? result.value.ledger : ledger;
        const remaining = after.grants
            .toList()
            .map((made) => made.remaining)
            .toArray();
        const spend = result.isOk ? result.value.spend : undefined;
        const left = spend?.leftSpent();
        const portions = spend?.portionsLeft().toArray();
        expect(remaining).toEqual([50, 300]);
        expect(left).toBe(250);
        expect(portions).toEqual([{ grantId: toCreditGrantId('grant-1'), amount: 250 }]);
    });

    it('gives back the rest only once returned whole, and the same part for the same key', () => {
        const original = soonFirst();
        const request = partOf(100);
        const first = original.returnPart(request);
        const ledger = first.isOk ? first.value.ledger : original;

        const again = ledger.returnPart(request);
        const whole = ledger.returnSpend({ spendId, idempotencyKey: KEY, at: NOW });

        const balanceAgain = again.isOk && again.value.ledger.balanceAt(NOW);
        const balanceWhole = whole.isOk && whole.value.ledger.balanceAt(NOW);
        const leftWhole = whole.isOk && whole.value.spend.leftSpent();
        expect([balanceAgain, balanceWhole, leftWhole]).toEqual([200, 600, 0]);
    });

    it.each([
        ['nothing', 0, CreditFailure.NoAmount],
        ['more than is still spent', 501, CreditFailure.MoreThanSpent],
    ])('refuses to give back %s', (_name, amount, code) => {
        const ledger = soonFirst();
        const request = partOf(amount);

        const result = ledger.returnPart(request);

        expect(result).toEqual({ isOk: false, code });
    });

    it('refuses a spend it does not hold, or one returned whole', () => {
        const ledger = soonFirst();
        const whole = ledger.returnSpend({ spendId, idempotencyKey: KEY, at: NOW });
        const returned = whole.isOk ? whole.value.ledger : ledger;
        const unknown = { ...partOf(10), spendId: toCreditSpendId('spend-none') };

        const some = partOf(10);
        const results = [ledger.returnPart(unknown), returned.returnPart(some)];

        const codes = results.map((result) => (result.isOk ? 'ok' : result.code));
        expect(codes[0]).toBe(CreditFailure.SpendNotFound);
        expect(codes[1]).not.toBe('ok');
    });
});

describe('a credit spend', () => {
    const portion = { grantId: toCreditGrantId('grant-1'), amount: toMoney(100) };

    const fields = (
        amount: number,
        portions: List<typeof portion>,
        isReturned = false,
    ): Parameters<typeof CreditSpend.create>[0] => ({
        id: toCreditSpendId('spend-1'),
        idempotencyKey: KEY,
        orderId: ORDER,
        amount: toMoney(amount),
        spentAt: NOW,
        portions,
        returnedAt: isReturned ? NOW : null,
        returnKey: null,
        partReturns: List(),
    });

    const empty = { ...portion, amount: toMoney(0) };

    it.each([
        ['portions that do not add up', 150, [portion], false],
        ['no amount', 0, [], false],
        ['an empty portion', 100, [portion, empty], false],
        ['a return without its key', 100, [portion], true],
    ])('refuses %s', (_case, amount, portions, isReturned) => {
        const listed = List(portions);
        const invalid = fields(amount, listed, isReturned);

        const make = (): CreditSpend => CreditSpend.create(invalid);

        expect(make).toThrow(RangeError);
    });
});

describe('credits at checkout and when the total drops', () => {
    it.each([
        [500, 800, 500],
        [800, 500, 500],
    ])('lets a balance of %i pay at most %i of a total, as %i', (balance, total, expected) => {
        const held = toMoney(balance);
        const owed = toMoney(total);

        const most = mostCreditsFor(held, owed);

        expect(most).toBe(expected);
    });

    it.each([
        ['the new total still covers them', 300, 500, 0],
        ['the new total is below them', 300, 200, 100],
        ['the whole total went', 300, 0, 300],
    ])('gives credits back when %s', (_case, credits, newTotal, expected) => {
        const spentCredits = toMoney(credits);
        const dropped = toMoney(newTotal);

        const back = creditsBackOnDrop(spentCredits, dropped);

        expect(back).toBe(expected);
    });

    it('works with money that cannot go below zero', () => {
        const [one, two, three] = [toMoney(1), toMoney(2), toMoney(3)];

        const less = (): number => lessMoney(one, two);
        const smaller = smallerMoney(three, two);
        const excess = excessOf(two, three);

        expect(less).toThrow(RangeError);
        expect(smaller).toBe(2);
        expect(excess).toBe(0);
    });
});

describe('credits expiring soon', () => {
    const earned = grant('grant-1', 100, 0);
    function daysBeforeExpiry(days: number): Instant {
        const before = daysOf(days);
        return earned.expiresAt.minus(before);
    }

    it.each([
        ['31 days before expiry', 31, false],
        ['30 days before expiry', 30, true],
        ['a day before expiry', 1, true],
        ['at expiry', 0, false],
    ])('shows a grant %s as expiring soon: %s', (_case, days, isExpected) => {
        const moment = daysBeforeExpiry(days);

        const isSoon = earned.isExpiringSoonAt(moment);

        expect(isSoon).toBe(isExpected);
    });

    it('does not show a grant with nothing left as expiring soon', () => {
        const used = taken(earned, 100);
        const moment = daysBeforeExpiry(1);

        const isSoon = used.isExpiringSoonAt(moment);

        expect(isSoon).toBe(false);
    });

    it('reminds the customer 30 days and 7 days before expiry', () => {
        const expected = [30, 7].map(daysBeforeExpiry);

        const reminders = earned.reminderMoments().toArray();

        expect(reminders).toEqual(expected);
    });

    it('adds up the credits expiring soon in the ledger', () => {
        const ledger = ledgerOf(['grant-old', 300, 340], ['grant-new', 200]);

        const soon = ledger.expiringSoonAt(NOW);

        expect(soon).toBe(300);
    });
});
