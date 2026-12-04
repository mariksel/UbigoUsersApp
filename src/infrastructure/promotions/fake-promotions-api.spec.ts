import { List, Set } from 'immutable';
import type { Mock } from 'vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AccountFailure } from '../../application-core/account/account-failure';
import type { IRedeemCodeRequest } from '../../application-core/promotions/promo-code-request';
import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import { ManualClock } from '../../application-core/system/time/manual-clock.testing';
import { toCustomerId } from '../../domain/account/customer-id';
import { CreditSource } from '../../domain/credits/credit-source';
import type { IDeliveredOrder } from '../../domain/promotions/delivered-order';
import { toPromoCodeText } from '../../domain/promotions/numbers';
import { CodeAudience } from '../../domain/promotions/promo-code-terms';
import type { Promotion } from '../../domain/promotions/promotion';
import { BenefitKind } from '../../domain/promotions/promotion-benefit';
import { PromotionFailure } from '../../domain/promotions/promotion-failure';
import { toPromotionId } from '../../domain/promotions/promotion-id';
import { PromotionKind } from '../../domain/promotions/promotion-kind';
import { PromotionScope } from '../../domain/promotions/promotion-scope';
import {
    TEST_NOW,
    TEST_ORDER,
    TEST_RESTAURANT,
    testCode,
    testDeal,
} from '../../domain/promotions/promotions.testing';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import { succeed } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import type { ICreditGrants } from '../credits/credit-grants';
import { OTHER_CUSTOMER_ID, StubSignedIn, TEST_CUSTOMER_ID } from '../credits/signed-in.testing';
import type { ITestFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { customerPromotionKey } from './customer-promotion-key';
import { FakePromotionsApi } from './fake-promotions-api';
import { isPersistedPromoCodeUse } from './persisted-promo-code-use';
import { isPersistedSavedCode } from './persisted-saved-code';
import { isPersistedStampCard } from './persisted-stamp-card';
import { PROMO_CODE_USES_STORE, SAVED_CODES_STORE, STAMP_CARDS_STORE } from './promotions-stores';

type StorageFactory = ITestFakeBackend['factory'];

const HOUR = Duration.ofMinutes(60);
const ONLY_HERE = PromotionScope.create({
    restaurants: Set([TEST_RESTAURANT]),
    categories: null,
    cities: null,
});
const DEAL = testDeal();
const ENDED_DEAL = testDeal({ id: toPromotionId('deal-ended'), endsAt: TEST_NOW });
const CODE = testCode({}, { usesPerCustomer: toCount(1), totalUses: toCount(2) });
const OTHER_CODE = testCode({ id: toPromotionId('code-2') }, { text: toPromoCodeText('other') });
const SENT_CODE = testCode(
    { id: toPromotionId('code-sent') },
    {
        text: toPromoCodeText('foryou'),
        audience: CodeAudience.SentTo,
        sentTo: Set([TEST_CUSTOMER_ID]),
    },
);
const CREDITS_CARD = testDeal({
    id: toPromotionId('stamps-credits'),
    kind: PromotionKind.LoyaltyStamps,
    scope: ONLY_HERE,
    stampsNeeded: toCount(2),
    benefit: { kind: BenefitKind.CreditsReward, amount: toMoney(300) },
});
const DISH_CARD = testDeal({
    id: toPromotionId('stamps-dish'),
    kind: PromotionKind.LoyaltyStamps,
    scope: ONLY_HERE,
    stampsNeeded: toCount(2),
    benefit: { kind: BenefitKind.FreeDish, menuItemId: toMenuItemId('pizza-margherita') },
});
const CATALOGUE = List<Promotion>([
    DEAL,
    ENDED_DEAL,
    CODE,
    OTHER_CODE,
    SENT_CODE,
    CREDITS_CARD,
    DISH_CARD,
]);

interface ITestPromotions {
    readonly backend: IndexedDbFakeBackendData;
    readonly factory: StorageFactory;
    readonly clock: ManualClock;
    readonly signedIn: StubSignedIn;
    readonly grant: Mock<ICreditGrants['grant']>;
    readonly promotions: FakePromotionsApi;
}

const OPENED: IndexedDbFakeBackendData[] = [];

/** The Promotions fake over a fake backend, offering promotions, with a spy for grants. */
function testPromotions(catalogue = CATALOGUE, factory?: StorageFactory): ITestPromotions {
    const fake = testFakeBackend(factory);
    OPENED.push(fake.backend);
    const clock = new ManualClock();
    const signedIn = new StubSignedIn();
    const random = new FixedRandomSource([0.5]);
    const granted = succeed(null as never);
    const grant = vi.fn<ICreditGrants['grant']>(() => Promise.resolve(granted));
    const grants: ICreditGrants = { grant };
    const promotions = new FakePromotionsApi({
        backend: fake.backend,
        signedIn,
        clock,
        random,
        grants,
        promotions: catalogue,
    });
    return { backend: fake.backend, factory: fake.factory, clock, signedIn, grant, promotions };
}

const redeemOf = (key: string, orderId = 'order-1', code = 'save100'): IRedeemCodeRequest => ({
    idempotencyKey: toIdempotencyKey(key),
    orderId: toOrderId(orderId),
    code,
    order: TEST_ORDER,
});

const deliveredOf = (orderId: string): IDeliveredOrder => ({
    orderId: toOrderId(orderId),
    customerId: TEST_CUSTOMER_ID,
    restaurantIds: [TEST_RESTAURANT],
});

/** Uses a code on an order. */
async function redeemed(
    promotions: FakePromotionsApi,
    key: string,
    orderId?: string,
): Promise<void> {
    const request = redeemOf(key, orderId);
    await promotions.redeemCode(request);
}

/** Tells the fake of a delivered order. */
async function delivered(promotions: FakePromotionsApi, orderId: string): Promise<void> {
    const order = deliveredOf(orderId);
    await promotions.recordDelivered(order);
}

afterEach(async () => {
    const closing = OPENED.splice(0).map((backend) => backend.close());
    await Promise.all(closing);
});

describe('the promotions fake', () => {
    it('lists the deals and stamp cards running now, but not codes', async () => {
        const { promotions } = testPromotions();

        const result = await promotions.currentPromotions();

        expect(result.isOk && result.value.toArray()).toEqual([DEAL, CREDITS_CARD, DISH_CARD]);
    });

    it('gives an order the automatic promotions that fit it', async () => {
        const { promotions } = testPromotions();

        const result = await promotions.automaticPromotions(TEST_ORDER);

        expect(result.isOk && result.value.toArray()).toEqual([DEAL]);
    });

    it('checks a code typed in any case, with spaces around it', async () => {
        const { promotions } = testPromotions();
        const request = { code: ' Save100 ', order: TEST_ORDER };

        const result = await promotions.checkCode(request);

        expect(result).toEqual({ isOk: true, value: CODE });
    });

    it('refuses a code it does not know', async () => {
        const { promotions } = testPromotions();
        const request = { code: 'NOPE', order: TEST_ORDER };

        const result = await promotions.checkCode(request);

        expect(result).toEqual({ isOk: false, code: PromotionFailure.CodeUnknown });
    });

    it('uses a code on an order, once for each key', async () => {
        const { promotions, backend } = testPromotions();
        const request = redeemOf('key-1');
        const first = await promotions.redeemCode(request);

        const again = await promotions.redeemCode(request);
        const stored = await backend.store(PROMO_CODE_USES_STORE).getAll();

        expect(first.isOk).toBe(true);
        expect(again).toEqual(first);
        expect(stored).toHaveLength(1);
        const isEveryUse = stored.every(isPersistedPromoCodeUse);
        expect(isEveryUse).toBe(true);
    });

    it("counts a customer's uses toward the code's limit for each customer", async () => {
        const { promotions } = testPromotions();
        await redeemed(promotions, 'key-1', 'order-1');
        const request = redeemOf('key-2', 'order-2');

        const result = await promotions.redeemCode(request);

        expect(result).toEqual({ isOk: false, code: PromotionFailure.CustomerLimitReached });
    });

    it("counts every customer's uses toward the code's total", async () => {
        const { promotions, signedIn } = testPromotions();
        await redeemed(promotions, 'key-1', 'order-1');
        signedIn.current = OTHER_CUSTOMER_ID;
        await redeemed(promotions, 'key-2', 'order-2');
        signedIn.current = toCustomerId('customer-3');
        const request = { code: 'save100', order: TEST_ORDER };

        const result = await promotions.checkCode(request);

        expect(result).toEqual({ isOk: false, code: PromotionFailure.UsedUp });
    });

    it("gives a code's use back when its order does not go ahead", async () => {
        const { promotions } = testPromotions();
        await redeemed(promotions, 'key-1', 'order-1');
        const orderId = toOrderId('order-1');
        await promotions.releaseCode(orderId);
        const request = redeemOf('key-2', 'order-2');

        const result = await promotions.redeemCode(request);

        expect(result.isOk).toBe(true);
    });

    it('refuses a second code on an order: one code per order', async () => {
        const { promotions } = testPromotions();
        await redeemed(promotions, 'key-1');
        const request = redeemOf('key-2', 'order-1', 'other');

        const result = await promotions.redeemCode(request);

        expect(result).toEqual({ isOk: false, code: PromotionFailure.OneCodePerOrder });
    });

    it("extends an order's code to items added to it, as the same use", async () => {
        const { promotions, backend } = testPromotions();
        const placing = redeemOf('key-1');
        const first = await promotions.redeemCode(placing);
        const otherRestaurant = toRestaurantId('another-restaurant');
        const order = { ...TEST_ORDER, restaurantId: otherRestaurant };
        const adding = { ...redeemOf('key-2'), order };

        const extended = await promotions.redeemCode(adding);
        const stored = await backend.store(PROMO_CODE_USES_STORE).getAll();

        expect(extended).toEqual(first);
        expect(stored).toHaveLength(1);
    });

    it("refuses to extend an order's code to added items its conditions do not allow", async () => {
        const limited = testCode({ minimumFoodTotal: toMoney(500) });
        const catalogue = List([limited]);
        const { promotions } = testPromotions(catalogue);
        await redeemed(promotions, 'key-1');
        const order = { ...TEST_ORDER, foodTotal: toMoney(0) };
        const adding = { ...redeemOf('key-2'), order };

        const result = await promotions.redeemCode(adding);

        expect(result).toEqual({ isOk: false, code: PromotionFailure.BelowMinimum });
    });

    it('refuses an unknown code when placing', async () => {
        const { promotions } = testPromotions();
        const request = redeemOf('key-1', 'order-1', 'nope');

        const result = await promotions.redeemCode(request);

        expect(result).toEqual({ isOk: false, code: PromotionFailure.CodeUnknown });
    });

    it('saves a code typed in the wallet, and refuses one it does not know', async () => {
        const { promotions } = testPromotions();

        const saved = await promotions.saveCode('other');
        const unknown = await promotions.saveCode('nope');
        const wallet = await promotions.customerPromotions();

        expect(saved).toEqual({ isOk: true, value: OTHER_CODE });
        expect(unknown).toEqual({ isOk: false, code: PromotionFailure.CodeUnknown });
        expect(wallet.isOk && wallet.value.codes.toArray()).toEqual([OTHER_CODE, SENT_CODE]);
    });

    it('puts a code typed at checkout in the wallet, until it is used up', async () => {
        const { promotions } = testPromotions();
        const request = { code: 'save100', order: TEST_ORDER };
        await promotions.checkCode(request);

        const before = await promotions.customerPromotions();
        await redeemed(promotions, 'key-1');
        const after = await promotions.customerPromotions();

        expect(before.isOk && before.value.codes.toArray()).toEqual([CODE, SENT_CODE]);
        expect(after.isOk && after.value.codes.toArray()).toEqual([SENT_CODE]);
    });

    it("adds a code to a customer's wallet for Ubigo, but not a deal", async () => {
        const { promotions, backend } = testPromotions();

        const isAdded = await promotions.addCodeToWallet(TEST_CUSTOMER_ID, OTHER_CODE.id);
        const isDealAdded = await promotions.addCodeToWallet(TEST_CUSTOMER_ID, DEAL.id);
        const stored = await backend.store(SAVED_CODES_STORE).getAll();

        expect(isAdded).toBe(true);
        expect(isDealAdded).toBe(false);
        const isEverySaved = stored.every(isPersistedSavedCode);
        expect(isEverySaved).toBe(true);
    });

    it('stops listing a code in the wallet once it has ended', async () => {
        const ending = testCode(
            { id: toPromotionId('code-ending'), endsAt: TEST_NOW.plus(HOUR) },
            {
                text: toPromoCodeText('soon'),
                audience: CodeAudience.SentTo,
                sentTo: Set([TEST_CUSTOMER_ID]),
            },
        );
        const catalogue = List([ending]);
        const { promotions, clock } = testPromotions(catalogue);
        clock.advanceBy(HOUR);

        const result = await promotions.customerPromotions();

        expect(result.isOk && result.value.codes.size).toBe(0);
    });

    it('stamps a card for each delivered order, once per order, and grants credits on the Nth', async () => {
        const { promotions, grant } = testPromotions();
        await delivered(promotions, 'order-1');
        await delivered(promotions, 'order-1');

        const once = await promotions.customerPromotions();
        await delivered(promotions, 'order-2');
        const after = await promotions.customerPromotions();

        const cardsOnce = once.isOk ? once.value.stampCards.toArray() : [];
        const cardsAfter = after.isOk ? after.value.stampCards.toArray() : [];
        const stampsOnce = cardsOnce.map((card) => card.stamps);
        const stampsAfter = cardsAfter.map((card) => [card.stamps, card.freeDishesEarned]);
        const reward: unknown = expect.objectContaining({
            customerId: TEST_CUSTOMER_ID,
            source: CreditSource.PromotionReward,
            amount: 300,
        });
        expect(stampsOnce).toEqual([1, 1]);
        expect(stampsAfter).toEqual([
            [0, 0],
            [0, 1],
        ]);
        expect(grant).toHaveBeenCalledTimes(1);
        expect(grant).toHaveBeenCalledWith(reward);
    });

    it('stamps no card for an order from another restaurant', async () => {
        const { promotions, backend } = testPromotions();
        const elsewhere = toRestaurantId('elsewhere');
        const order = { ...deliveredOf('order-1'), restaurantIds: [elsewhere] };

        const before = await backend.store(STAMP_CARDS_STORE).getAll();
        await promotions.recordDelivered(order);
        const stored = await backend.store(STAMP_CARDS_STORE).getAll();

        expect(stored).toEqual(before);
    });

    type Call = readonly [string, (fake: FakePromotionsApi) => Promise<unknown>];

    const calls: readonly Call[] = [
        [
            "the customer's promotions",
            (fake: FakePromotionsApi): Promise<unknown> => fake.customerPromotions(),
        ],
        [
            'the automatic promotions',
            (fake: FakePromotionsApi): Promise<unknown> => fake.automaticPromotions(TEST_ORDER),
        ],
        ['saving a code', (fake: FakePromotionsApi): Promise<unknown> => fake.saveCode('save100')],
        [
            'a code check',
            (fake: FakePromotionsApi): Promise<unknown> => {
                const request = { code: 'save100', order: TEST_ORDER };
                return fake.checkCode(request);
            },
        ],
        [
            'a code use',
            (fake: FakePromotionsApi): Promise<unknown> => {
                const request = redeemOf('key-1');
                return fake.redeemCode(request);
            },
        ],
    ];

    it.each<Call>([
        [
            'the current promotions',
            (fake: FakePromotionsApi): Promise<unknown> => fake.currentPromotions(),
        ],
        ...calls,
    ])('fails %s when the next call is set to fail, once', async (_case, call) => {
        const { promotions, backend } = testPromotions();
        backend.failNextCall();

        const failed = await call(promotions);
        const next = await promotions.currentPromotions();

        expect(failed).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
        expect(next.isOk).toBe(true);
    });

    it.each(calls)('refuses %s when no one is signed in', async (_case, call) => {
        const { promotions, signedIn } = testPromotions();
        signedIn.current = undefined;

        const result = await call(promotions);

        expect(result).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });

    it('keeps code uses across a restart, and a reset empties them', async () => {
        const first = testPromotions();
        await redeemed(first.promotions, 'key-1');
        await first.backend.close();

        const reopened = testPromotions(CATALOGUE, first.factory);
        const store = reopened.backend.store(PROMO_CODE_USES_STORE);
        const kept = await store.getAll();
        await reopened.backend.reset();
        const afterReset = await store.getAll();

        expect(kept).toHaveLength(1);
        expect(afterReset).toHaveLength(0);
    });
});

describe("the promotions fake's stored records and samples", () => {
    const card = {
        schemaVersion: 1,
        customerId: 'c-1',
        promotionId: 'p-1',
        stamps: 2,
        freeDishesEarned: 0,
        stampedOrderIds: ['o-1'],
    };

    it.each([
        ['a stamp card', card, true],
        ['negative stamps', { ...card, stamps: -1 }, false],
        ['stamped orders not in a list', { ...card, stampedOrderIds: 'o-1' }, false],
        ['another version', { ...card, schemaVersion: 2 }, false],
    ])('checks %s', (_case, record, isExpected) => {
        const isCard = isPersistedStampCard(record);

        expect(isCard).toBe(isExpected);
    });

    it('keys a record by its customer and promotion', () => {
        const key = customerPromotionKey('c-1', 'p-1');

        expect(key).toBe('c-1 p-1');
    });

    it.each([
        [
            'a code use with a bad time',
            isPersistedPromoCodeUse,
            {
                schemaVersion: 1,
                idempotencyKey: 'k',
                promotionId: 'p',
                customerId: 'c',
                orderId: 'o',
                usedAt: 'never',
            },
        ],
        [
            'a saved code with a bad time',
            isPersistedSavedCode,
            { schemaVersion: 1, customerId: 'c', promotionId: 'p', savedAt: 'never' },
        ],
    ])('refuses %s', (_case, isRecord, record) => {
        const isValid = isRecord(record);

        expect(isValid).toBe(false);
    });
});
