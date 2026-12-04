import { describe, expect, it } from 'vitest';

import { toCustomerId } from '../account/customer-id';
import { toPaymentId } from '../payments/payment-id';
import { toMoney } from '../system/money/numbers';
import { Instant } from '../system/time/instant';
import { GiftCard } from './gift-card';
import {
    GIFT_CARD_AMOUNTS,
    GiftCardAmount,
    giftCardMoney,
    isGiftCardAmount,
} from './gift-card-amount';
import { isGiftCardCode, readGiftCardCode, toGiftCardCode } from './gift-card-code';
import { toGiftCardId } from './gift-card-id';
import { GiftCardRedemption } from './gift-card-redemption';
import { GiftCardStatus, giftCardStatusAt } from './gift-card-status';

const AT = Instant.ofEpochMilliseconds(1_796_299_200_000);
const CODE = toGiftCardCode('K7QM-2XPA-9RTD');

/** A moment from its ISO-8601 UTC text. */
function at(iso: string): Instant {
    const epochMilliseconds = Date.parse(iso);
    return Instant.ofEpochMilliseconds(epochMilliseconds);
}

const LEAP_DAY = at('2028-02-29T09:30:00.000Z');
const EXPIRY_AFTER_LEAP_DAY = at('2029-02-28T09:30:00.000Z');
const BOUGHT = at('2026-12-03T12:00:00.000Z');
const EXPIRES = at('2027-12-03T12:00:00.000Z');

const FIELDS = {
    id: toGiftCardId('gift-card-1'),
    code: CODE,
    amount: toMoney(2000),
    buyerId: toCustomerId('customer-1'),
    paymentId: toPaymentId('payment-1'),
    boughtAt: AT,
};

describe("a gift card's amount", () => {
    it('comes in 1,000, 2,000 and 5,000 ALL', () => {
        expect(GIFT_CARD_AMOUNTS).toEqual([1000, 2000, 5000]);
    });

    it.each([
        [1000, true],
        [5000, true],
        [1500, false],
        [0, false],
    ])('takes %s as an amount: %s', (lek, isExpected) => {
        const amount = toMoney(lek);

        const isAmount = isGiftCardAmount(amount);

        expect(isAmount).toBe(isExpected);
    });

    it('is money', () => {
        const money = giftCardMoney(GiftCardAmount.FiveThousand);

        expect(money).toBe(5000);
    });
});

describe("a gift card's code", () => {
    it.each([
        ['K7QM-2XPA-9RTD', true],
        ['K7QM2XPA9RTD', false],
        ['k7qm-2xpa-9rtd', false],
        ['K7QM-2XPA-9RT0', false],
        ['K7QM-2XPA-9RTI', false],
        ['K7QM-2XPA', false],
        ['K7QM-2XPA-9RTD-AAAA', false],
    ])('takes "%s" as a code: %s', (text, isExpected) => {
        const isCode = isGiftCardCode(text);

        expect(isCode).toBe(isExpected);
    });

    it.each(['K7QM-2XPA-9RTD', 'k7qm2xpa9rtd', ' k7qm 2xpa 9rtd ', 'K7-QM2X-PA9R-TD'])(
        'reads "%s" as the code typed',
        (typed) => {
            const code = readGiftCardCode(typed);

            expect(code).toBe(CODE);
        },
    );

    it.each(['', 'K7QM-2XPA', 'K7QM-2XPA-9RT0', 'K7QM-2XPA-9RTD-X', '!!!!-!!!!-!!!!'])(
        'reads no code from "%s"',
        (typed) => {
            const code = readGiftCardCode(typed);

            expect(code).toBeUndefined();
        },
    );

    it('throws for a malformed code, which is a bug', () => {
        const making = (): unknown => toGiftCardCode('nope');

        expect(making).toThrow(RangeError);
    });
});

describe('a gift card and its redemption', () => {
    it('keeps its code and amount', () => {
        const card = GiftCard.create(FIELDS);

        expect(card).toMatchObject({ code: CODE, amount: 2000 });
    });

    it('refuses an amount a gift card does not come in, which is a bug', () => {
        const fields = { ...FIELDS, amount: toMoney(1500) };

        const making = (): GiftCard => GiftCard.create(fields);

        expect(making).toThrow(RangeError);
    });

    it('expires 12 calendar months after purchase, at the same time of day', () => {
        const card = GiftCard.create(FIELDS);

        const expiresAt = card.expiresAt();

        expect(AT).toEqual(BOUGHT);
        expect(expiresAt).toEqual(EXPIRES);
    });

    it('bought on 29 February expires on 28 February', () => {
        const card = GiftCard.create({ ...FIELDS, boughtAt: LEAP_DAY });

        const expiresAt = card.expiresAt();

        expect(expiresAt).toEqual(EXPIRY_AFTER_LEAP_DAY);
    });

    it('keeps who redeemed it, and when', () => {
        const redemption = GiftCardRedemption.create({
            giftCardId: FIELDS.id,
            amount: FIELDS.amount,
            redeemedBy: FIELDS.buyerId,
            redeemedAt: AT,
        });

        expect(redemption).toMatchObject({ amount: 2000, redeemedBy: 'customer-1' });
    });
});

describe("a gift card's status", () => {
    const card = GiftCard.create(FIELDS);
    const expiresAt = card.expiresAt();
    const justBefore = Instant.ofEpochMilliseconds(expiresAt.epochMilliseconds - 1);

    it.each([
        ['unredeemed before it expires', null, justBefore, GiftCardStatus.Unredeemed],
        ['expired once unredeemed for 12 months', null, expiresAt, GiftCardStatus.Expired],
        ['redeemed, even after the expiry', AT, expiresAt, GiftCardStatus.Redeemed],
    ])('is %s', (_, redeemedAt, now, expected) => {
        const status = giftCardStatusAt(card, redeemedAt, now);

        expect(status).toBe(expected);
    });
});
