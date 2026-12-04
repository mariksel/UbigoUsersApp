import { afterEach, describe, expect, it } from 'vitest';

import type { IBuyGiftCardRequest } from '../../application-core/gift-cards/buy-gift-card-request';
import type { IRedeemGiftCardRequest } from '../../application-core/gift-cards/redeem-gift-card-request';
import { toCustomerId } from '../../domain/account/customer-id';
import { CreditSource } from '../../domain/credits/credit-source';
import { GiftCardAmount } from '../../domain/gift-cards/gift-card-amount';
import { isGiftCardCode } from '../../domain/gift-cards/gift-card-code';
import { GiftCardFailure } from '../../domain/gift-cards/gift-card-failure';
import { GiftCardStatus } from '../../domain/gift-cards/gift-card-status';
import type { CardId } from '../../domain/payments/card-id';
import { toCardId } from '../../domain/payments/card-id';
import { toExpiryMonth, toExpiryYear } from '../../domain/payments/numbers';
import { PaymentFailure } from '../../domain/payments/payment-failure';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import type { FailureCode, Result } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import { DEMO_CUSTOMER_ID } from '../account/persisted-account';
import { FakeCreditsApi } from '../credits/fake-credits-api';
import type { ITestPayments, StorageFactory } from '../payments/payments.testing';
import {
    paymentsMadeIn,
    signIn,
    signOut,
    testPayments,
    valueOf,
} from '../payments/payments.testing';
import { DEMO_CARD_ID } from '../payments/sample-cards';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { FakeGiftCardsApi } from './fake-gift-cards-api';
import { CARD_PAYMENTS_STORE } from '../payments/card-payments-store';
import { GIFT_CARDS_STORE } from './gift-cards-store';
import { sampleGiftCards } from './sample-gift-cards';
import { testCardNumber } from '../payments/test-cards';

const DEMO_CARD = toCardId(DEMO_CARD_ID);
const FRIEND = toCustomerId('friend-customer');
const THIRD_CUSTOMER = toCustomerId('third-customer');
const UNKNOWN_CARD = toCardId('unknown-card');
const TWELVE_MONTHS_MS = 365 * 24 * 60 * 60 * 1000;
const ONE_DAY = Duration.ofMinutes(24 * 60);
const UNDER_TWELVE_MONTHS = Duration.ofMinutes(364 * 24 * 60);
const OVER_TWELVE_MONTHS = Duration.ofMinutes(366 * 24 * 60);

/** A request to buy a 2,000 ALL gift card with a card, the demo card unless told otherwise. */
const buyRequest = (cardId: CardId = DEMO_CARD, key = 'buy-1'): IBuyGiftCardRequest => ({
    amount: GiftCardAmount.TwoThousand,
    cardId,
    idempotencyKey: toIdempotencyKey(key),
});

const BUY_WITH_DEMO_CARD = buyRequest();

/** A request to redeem a code as typed. */
const redeemRequest = (code: string, key = 'redeem-1'): IRedeemGiftCardRequest => ({
    code,
    idempotencyKey: toIdempotencyKey(key),
});

/** The Gift Cards fake over the Payments and Credits fakes, for a test. */
interface ITestGiftCards extends ITestPayments {
    readonly credits: FakeCreditsApi;
    readonly giftCards: FakeGiftCardsApi;
}

const OPENED: IndexedDbFakeBackendData[] = [];

/** The Gift Cards fake with the demo customer signed in, over the storage given or a fresh one. */
async function testGiftCards(factory?: StorageFactory): Promise<ITestGiftCards> {
    const test = testPayments(factory);
    OPENED.push(test.backend);
    const { backend, signedIn, payments, clock, random } = test;
    const credits = new FakeCreditsApi(backend, signedIn, clock, random);
    const giftCards = new FakeGiftCardsApi(backend, signedIn, payments, credits, clock, random);
    await signIn(test);
    return { ...test, credits, giftCards };
}

/** Buys the demo customer a 2,000 ALL gift card, and gives its code. */
async function boughtCode({ giftCards }: ITestGiftCards): Promise<string> {
    const bought = await giftCards.buy(BUY_WITH_DEMO_CARD);
    return valueOf(bought).code;
}

/** The signed-in customer's credit balance. */
async function balanceOf({ credits }: ITestGiftCards): Promise<number> {
    const wallet = await credits.wallet();
    return valueOf(wallet).balance;
}

/** How many card payments and gift cards the fake backend holds, besides the sample cards. */
async function countsOf({ backend, clock }: ITestGiftCards): Promise<readonly number[]> {
    const payments = await paymentsMadeIn(backend);
    const cards = await backend.store(GIFT_CARDS_STORE).getAll();
    const now = clock.now();
    const seeded = sampleGiftCards(now).length;
    return [payments.length, cards.length - seeded];
}

afterEach(async () => {
    const closing = OPENED.splice(0).map((backend) => backend.close());
    await Promise.all(closing);
});

describe('the Gift Cards fake: buying', () => {
    it('charges the card and gives a gift card with a code to share', async () => {
        const test = await testGiftCards();

        const bought = await test.giftCards.buy(BUY_WITH_DEMO_CARD);

        const card = valueOf(bought);
        const isCode = isGiftCardCode(card.code);
        const payment = await test.payments.paymentOf(card.paymentId);
        expect(card).toMatchObject({
            amount: 2000,
            buyerId: DEMO_CUSTOMER_ID,
            boughtAt: test.clock.now(),
        });
        expect(isCode).toBe(true);
        expect(valueOf(payment).payment).toMatchObject({ amount: 2000, purpose: 'giftCard' });
    });

    it('buys once, and charges once, for one idempotency key', async () => {
        const test = await testGiftCards();

        const first = await test.giftCards.buy(BUY_WITH_DEMO_CARD);
        const again = await test.giftCards.buy(BUY_WITH_DEMO_CARD);

        const counts = await countsOf(test);
        expect(again).toEqual(first);
        expect(counts).toEqual([1, 1]);
    });

    it('gives each gift card its own code', async () => {
        const test = await testGiftCards();
        const second = buyRequest(DEMO_CARD, 'buy-2');

        const first = await test.giftCards.buy(BUY_WITH_DEMO_CARD);
        const other = await test.giftCards.buy(second);

        const firstCode = valueOf(first).code;
        expect(valueOf(other).code).not.toBe(firstCode);
    });

    it('makes no gift card when the card is refused', async () => {
        const test = await testGiftCards();
        test.payments.refuseNextCharge();

        const bought = await test.giftCards.buy(BUY_WITH_DEMO_CARD);

        const counts = await countsOf(test);
        expect(bought).toEqual({ isOk: false, code: PaymentFailure.CardRefused });
        expect(counts).toEqual([0, 0]);
    });

    it('refuses a card the customer has not saved', async () => {
        const test = await testGiftCards();
        const unknown = buyRequest(UNKNOWN_CARD);

        const bought = await test.giftCards.buy(unknown);

        expect(bought).toEqual({ isOk: false, code: PaymentFailure.CardNotFound });
    });

    it('can be paid with a card saved for it', async () => {
        const test = await testGiftCards();
        const saved = await test.payments.saveCard({
            cardNumber: testCardNumber('4444'),
            expiryMonth: toExpiryMonth(1),
            expiryYear: toExpiryYear(2031),
            idempotencyKey: toIdempotencyKey('save-1'),
        });
        const request = buyRequest(valueOf(saved).id);

        const bought = await test.giftCards.buy(request);

        expect(bought.isOk).toBe(true);
    });
});

describe("the Gift Cards fake: the buyer's cards", () => {
    it('lists none for a customer who bought none', async () => {
        const test = await testGiftCards();
        await signIn(test, THIRD_CUSTOMER);

        const listed = await test.giftCards.boughtGiftCards();

        expect(valueOf(listed).size).toBe(0);
    });

    it('lists the cards bought, newest first, with whether each was redeemed', async () => {
        const test = await testGiftCards();
        const first = await boughtCode(test);
        test.clock.advanceBy(ONE_DAY);
        const second = buyRequest(DEMO_CARD, 'buy-2');
        await test.giftCards.buy(second);
        const request = redeemRequest(first);
        await signIn(test, FRIEND);
        await test.giftCards.redeem(request);
        await signIn(test);

        const listed = await test.giftCards.boughtGiftCards();

        const cards = valueOf(listed).toArray();
        const statuses = cards.map((card) => card.status);
        expect(statuses).toEqual([
            GiftCardStatus.Unredeemed,
            GiftCardStatus.Redeemed,
            GiftCardStatus.Unredeemed,
        ]);
        expect(cards[1]).toMatchObject({
            giftCard: { code: first },
            redeemedAt: test.clock.now(),
        });
    });

    it('shows an unredeemed card as expired 12 months after purchase', async () => {
        const test = await testGiftCards();
        await boughtCode(test);
        test.clock.advanceBy(OVER_TWELVE_MONTHS);

        const listed = await test.giftCards.boughtGiftCards();

        expect(valueOf(listed).first()?.status).toBe(GiftCardStatus.Expired);
    });

    it("does not list another customer's cards", async () => {
        const test = await testGiftCards();
        await boughtCode(test);
        await signIn(test, FRIEND);

        const listed = await test.giftCards.boughtGiftCards();

        expect(valueOf(listed).size).toBe(0);
    });
});

describe('the Gift Cards fake: redeeming', () => {
    it("adds the card's amount to the redeeming customer's credits", async () => {
        const test = await testGiftCards();
        const code = await boughtCode(test);
        const request = redeemRequest(code);
        await signIn(test, FRIEND);
        const before = await balanceOf(test);

        const redeemed = await test.giftCards.redeem(request);

        const after = await balanceOf(test);
        expect(redeemed).toMatchObject({
            isOk: true,
            value: { amount: 2000, redeemedBy: FRIEND, redeemedAt: test.clock.now() },
        });
        expect(after - before).toBe(2000);
    });

    it('grants credits that expire 12 months later', async () => {
        const test = await testGiftCards();
        const code = await boughtCode(test);
        const request = redeemRequest(code);
        await signIn(test, FRIEND);

        await test.giftCards.redeem(request);

        const wallet = await test.credits.wallet();
        const grant = valueOf(wallet).grants.find((held) => held.source === CreditSource.GiftCard);
        const lifetime = grant!.expiresAt.epochMilliseconds - grant!.earnedAt.epochMilliseconds;
        expect(grant?.amount).toBe(2000);
        expect(lifetime).toBe(TWELVE_MONTHS_MS);
    });

    it("starts the credits' 12 months at the redemption, not the purchase", async () => {
        const test = await testGiftCards();
        const code = await boughtCode(test);
        const request = redeemRequest(code);
        test.clock.advanceBy(UNDER_TWELVE_MONTHS);

        await test.giftCards.redeem(request);

        const wallet = await test.credits.wallet();
        const [grant] = valueOf(wallet).grants;
        const now = test.clock.now();
        expect(grant?.earnedAt).toEqual(now);
    });

    it('lets the buyer redeem their own card', async () => {
        const test = await testGiftCards();
        const code = await boughtCode(test);
        const request = redeemRequest(code);
        const before = await balanceOf(test);

        const redeemed = await test.giftCards.redeem(request);

        const after = await balanceOf(test);
        expect(valueOf(redeemed).redeemedBy).toBe(DEMO_CUSTOMER_ID);
        expect(after - before).toBe(2000);
    });

    it('refuses a code not redeemed within 12 months of its purchase', async () => {
        const test = await testGiftCards();
        const code = await boughtCode(test);
        const request = redeemRequest(code);
        test.clock.advanceBy(OVER_TWELVE_MONTHS);

        const redeemed = await test.giftCards.redeem(request);

        const balance = await balanceOf(test);
        expect(redeemed).toEqual({ isOk: false, code: GiftCardFailure.Expired });
        expect(balance).toBe(0);
    });

    it('reads a code typed in small letters, without dashes', async () => {
        const test = await testGiftCards();
        const code = await boughtCode(test);
        const typed = code.replaceAll('-', ' ').toLowerCase();
        const request = redeemRequest(typed);
        await signIn(test, FRIEND);

        const redeemed = await test.giftCards.redeem(request);

        expect(redeemed.isOk).toBe(true);
    });

    it('adds credits once: a code redeemed already is refused', async () => {
        const test = await testGiftCards();
        const code = await boughtCode(test);
        const first = redeemRequest(code);
        const second = redeemRequest(code, 'redeem-2');
        await signIn(test, FRIEND);
        await test.giftCards.redeem(first);
        const before = await balanceOf(test);

        const again = await test.giftCards.redeem(second);

        const after = await balanceOf(test);
        expect(again).toEqual({ isOk: false, code: GiftCardFailure.AlreadyRedeemed });
        expect(after).toBe(before);
    });

    it('refuses a code another customer redeemed', async () => {
        const test = await testGiftCards();
        const code = await boughtCode(test);
        const request = redeemRequest(code);
        await signIn(test, FRIEND);
        await test.giftCards.redeem(request);
        await signIn(test, THIRD_CUSTOMER);

        const again = await test.giftCards.redeem(request);

        expect(again).toEqual({ isOk: false, code: GiftCardFailure.AlreadyRedeemed });
    });

    it('gives the same redemption for one idempotency key, adding credits once', async () => {
        const test = await testGiftCards();
        const code = await boughtCode(test);
        const request = redeemRequest(code);
        await signIn(test, FRIEND);
        const first = await test.giftCards.redeem(request);
        const before = await balanceOf(test);

        const again = await test.giftCards.redeem(request);

        const after = await balanceOf(test);
        expect(again).toEqual(first);
        expect(after).toBe(before);
    });

    it.each(['ABCD-EFGH-JKLM', 'not a code', ''])(
        'refuses the unknown code "%s"',
        async (code) => {
            const test = await testGiftCards();
            const request = redeemRequest(code);

            const redeemed = await test.giftCards.redeem(request);

            expect(redeemed).toEqual({ isOk: false, code: GiftCardFailure.CodeNotFound });
        },
    );
});

/** A call of the port, made for a test. */
type Call = (test: ITestGiftCards) => Promise<Result<unknown, FailureCode>>;

const REDEEM_UNKNOWN = redeemRequest('ABCD-EFGH-JKLM');

/** Each call of the port, by name. */
const CALLS: readonly (readonly [string, Call])[] = [
    [
        'buy',
        (test): Promise<Result<unknown, FailureCode>> => test.giftCards.buy(BUY_WITH_DEMO_CARD),
    ],
    [
        'redeem',
        (test): Promise<Result<unknown, FailureCode>> => test.giftCards.redeem(REDEEM_UNKNOWN),
    ],
    [
        'boughtGiftCards',
        (test): Promise<Result<unknown, FailureCode>> => test.giftCards.boughtGiftCards(),
    ],
];

describe('the Gift Cards fake: every call', () => {
    it.each(CALLS)('fails with session.ended when no one is signed in: %s', async (_, call) => {
        const test = await testGiftCards();
        await signOut(test);

        const result = await call(test);

        expect(result).toEqual({ isOk: false, code: 'session.ended' });
    });

    it.each(CALLS)('fails the next call when Demo says so: %s', async (_, call) => {
        const test = await testGiftCards();
        test.backend.failNextCall();

        const failed = await call(test);
        const answered = await test.giftCards.buy(BUY_WITH_DEMO_CARD);

        expect(failed).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
        expect(answered.isOk).toBe(true);
    });
});

describe('the Gift Cards fake: storage', () => {
    it('keeps gift cards across a restart', async () => {
        const first = await testGiftCards();
        const code = await boughtCode(first);
        await first.backend.close();

        const second = await testGiftCards(first.factory);
        await signIn(second, FRIEND);
        const request = redeemRequest(code);
        const redeemed = await second.giftCards.redeem(request);

        expect(redeemed.isOk).toBe(true);
    });

    it('forgets every gift card at a reset', async () => {
        const test = await testGiftCards();
        const code = await boughtCode(test);

        await test.backend.reset();
        await signIn(test, FRIEND);

        const request = redeemRequest(code);
        const redeemed = await test.giftCards.redeem(request);
        expect(redeemed).toEqual({ isOk: false, code: GiftCardFailure.CodeNotFound });
    });
});

describe('the Gift Cards fake: sample data', () => {
    it('pays for each sample gift card with a sample card payment of its amount', async () => {
        const { backend } = await testGiftCards();

        const cards = await backend.store(GIFT_CARDS_STORE).getAll();
        const payments = await backend.store(CARD_PAYMENTS_STORE).getAll();
        const paid = cards.map((card) => `${card.paymentId} ${card.buyerId} ${card.amount}`);
        const payers = payments.map(
            (payment) => `${payment.paymentId} ${payment.customerId} ${payment.amount}`,
        );

        const sortedPayers = payers.toSorted();
        const sortedPaid = paid.toSorted();

        expect(cards).toHaveLength(3);
        expect(sortedPayers).toEqual(sortedPaid);
    });
});
