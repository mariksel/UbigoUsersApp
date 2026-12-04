import { List, Set } from 'immutable';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import {
    MANUAL_CLOCK_START,
    ManualClock,
} from '../../application-core/system/time/manual-clock.testing';
import { CreditSource } from '../../domain/credits/credit-source';
import { DeliveryFee } from '../../domain/orders/pricing/delivery-fee';
import type { Promotion } from '../../domain/promotions/promotion';
import { BenefitKind } from '../../domain/promotions/promotion-benefit';
import { PromotionKind } from '../../domain/promotions/promotion-kind';
import { PromotionFailure } from '../../domain/promotions/promotion-failure';
import { toPromotionId } from '../../domain/promotions/promotion-id';
import { toPromotionPercent } from '../../domain/promotions/numbers';
import { testCode, testDeal } from '../../domain/promotions/promotions.testing';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toCount } from '../../domain/system/math/math';
import { succeed } from '../../domain/system/results/result';
import { NO_MONEY } from '../../domain/system/money/money';
import { toMoney } from '../../domain/system/money/numbers';
import type { ICreditGrants } from '../credits/credit-grants';
import { CREDITS_STORE } from '../credits/credits-store';
import { FakeCreditsApi } from '../credits/fake-credits-api';
import { StubSignedIn, TEST_CUSTOMER_ID } from '../credits/signed-in.testing';
import { FakePromotionsApi } from '../promotions/fake-promotions-api';
import { SampleRestaurantId } from '../restaurants/sample-restaurants';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { pricedCheckoutParts } from './checkout-pricing';
import { CreditsOrderCredits } from './credits-order-credits';
import type { IOrderPromotionsRequest } from './order-promotions';
import { BYREK } from './orders.testing';
import { PromotionsOrderPromotions } from './promotions-order-promotions';
import { DEMO_HOME_ADDRESS } from './sample-orders';

const ORDER_ID = toOrderId('order-1');
const OPENED: IndexedDbFakeBackendData[] = [];

afterEach(async () => {
    const closing = OPENED.splice(0).map((backend) => backend.close());
    await Promise.all(closing);
});

function credits(): { readonly fake: FakeCreditsApi; readonly seam: CreditsOrderCredits } {
    const { backend } = testFakeBackend();
    OPENED.push(backend);
    const clock = new ManualClock();
    const random = new FixedRandomSource([0.1, 0.2, 0.3, 0.4, 0.5]);
    const signedIn = new StubSignedIn();
    const fake = new FakeCreditsApi(backend, signedIn, clock, random);
    return { fake, seam: new CreditsOrderCredits(fake, clock) };
}

const key = toIdempotencyKey;

describe("Orders' credits, served by the Credits fake", () => {
    it('spends, returns part, returns the rest, and erases a deleted customer (U191, U202)', async () => {
        const { fake, seam } = credits();
        const grant = {
            idempotencyKey: key('grant-1'),
            customerId: TEST_CUSTOMER_ID,
            source: CreditSource.SupportGoodwill,
            amount: toMoney(1000),
        };
        await fake.grant(grant);
        const spending = {
            idempotencyKey: key('spend-1'),
            orderId: ORDER_ID,
            amount: toMoney(600),
            orderTotal: toMoney(900),
        };
        const spent = await seam.spend(TEST_CUSTOMER_ID, spending);
        const spendId = spent.isOk ? spent.value : undefined;
        const part = { spendId: spendId!, amount: toMoney(200), idempotencyKey: key('part-1') };

        await seam.returnPart(TEST_CUSTOMER_ID, part);
        const afterPart = await seam.balanceAt(TEST_CUSTOMER_ID, MANUAL_CLOCK_START);
        const request = {
            idempotencyKey: key('order-back-1'),
            customerId: TEST_CUSTOMER_ID,
            orderId: ORDER_ID,
            amount: toMoney(150),
        };
        const back = await fake.returnOrderCredits(request);
        const again = await fake.returnOrderCredits(request);
        await seam.returnSpend(TEST_CUSTOMER_ID, { spendId: spendId!, idempotencyKey: key('r') });
        const afterAll = await seam.balanceAt(TEST_CUSTOMER_ID, MANUAL_CLOCK_START);
        const none = await fake.returnOrderCredits({ ...request, idempotencyKey: key('x') });
        await fake.eraseCustomer(TEST_CUSTOMER_ID);
        const erased = await seam.balanceAt(TEST_CUSTOMER_ID, MANUAL_CLOCK_START);
        const hasOrder = await fake.hasActiveOrder();

        expect([afterPart, back, again, afterAll, none, erased]).toEqual([
            600, 150, 150, 1000, 0, 0,
        ]);
        expect(hasOrder).toBe(false);
    });

    it('gains no part returns from version 1 of its store', () => {
        const migrate = CREDITS_STORE.migrations[0]?.migrate;
        const old = { schemaVersion: 1, spends: [{ id: 'spend-1' }] };

        const migrated = migrate?.(old);

        expect(migrated).toMatchObject({ spends: [{ id: 'spend-1', partReturns: [] }] });
    });
});

const CASHBACK = testDeal({
    id: toPromotionId('cashback'),
    benefit: { kind: BenefitKind.Cashback, percent: toPromotionPercent(5) },
});

function promotions(extra: readonly Promotion[] = []): {
    readonly seam: PromotionsOrderPromotions;
    readonly grant: ReturnType<typeof vi.fn<ICreditGrants['grant']>>;
} {
    const { backend } = testFakeBackend();
    OPENED.push(backend);
    const granted = succeed(null as never);
    const grant = vi.fn<ICreditGrants['grant']>(() => Promise.resolve(granted));
    const fake = new FakePromotionsApi({
        backend,
        signedIn: new StubSignedIn(),
        clock: new ManualClock(),
        random: new FixedRandomSource([0.5]),
        grants: { grant },
        promotions: List([testCode(), CASHBACK, ...extra]),
    });
    return { seam: new PromotionsOrderPromotions(fake), grant };
}

/** Lulja's byrek, to the demo home, as the promotions read it. */
function requestWith(promoCode: string | null): IOrderPromotionsRequest {
    const request = {
        parts: [{ restaurantId: SampleRestaurantId.ByrektoreLulja, items: [BYREK, BYREK] }],
        deliveryAddress: DEMO_HOME_ADDRESS,
        promoCode,
        tip: { kind: 'none' as const },
        creditsToUse: toMoney(0),
    };
    const priced = pricedCheckoutParts(request, MANUAL_CLOCK_START);
    const parts = priced.isOk ? priced.value : [];
    return {
        customerId: TEST_CUSTOMER_ID,
        parts: parts.map(({ sample, lines }) => ({ restaurant: sample.restaurant, lines })),
        deliveryFee: DeliveryFee.none(),
        deliveryAddress: DEMO_HOME_ADDRESS,
        promoCode,
        freeDishReward: null,
        isMember: false,
        earlierOrderCount: toCount(2),
        at: MANUAL_CLOCK_START,
    };
}

describe("Orders' promotions, served by the Promotions fake", () => {
    it('prices the code, counts its use once placed, and gives it back (U167)', async () => {
        const { seam } = promotions();
        const request = requestWith('save100');

        const discounts = await seam.discountsFor(request, null);
        const placeKey = key('place-1');
        const redeemed = await seam.redeem(request, ORDER_ID, placeKey);
        await seam.releaseCode(ORDER_ID);
        const wrongCode = requestWith('nope');
        const unknown = await seam.discountsFor(wrongCode, null);

        const amounts = discounts.isOk ? discounts.value.map((each) => each.amount) : [];
        expect(amounts).toEqual([100]);
        expect(redeemed.isOk).toBe(true);
        expect(unknown).toEqual({ isOk: false, code: PromotionFailure.CodeUnknown });
    });

    it('tells what item-level deals take off each line, the code aside (U201)', async () => {
        const byrekHalfOff = testDeal({
            id: toPromotionId('byrek-half-off'),
            benefit: {
                kind: BenefitKind.PercentOffDishes,
                menuItemIds: Set.of(BYREK.menuItemId),
                percent: toPromotionPercent(50),
            },
        });
        const { seam } = promotions([byrekHalfOff]);
        const request = requestWith('save100');

        const shares = await seam.itemDealsOnLines(request, null);

        expect(shares).toEqual([[75, 75]]);
    });

    it('grants cashback on delivery, rounded to the nearest 10 ALL (U168, U187)', async () => {
        const { seam, grant } = promotions();
        const request = requestWith(null);

        const food = toMoney(290);
        await seam.recordDelivered(request, ORDER_ID, food);

        const amounts = grant.mock.calls.map(([asked]) => [asked.source, asked.amount]);
        expect(amounts).toEqual([[CreditSource.Cashback, 10]]);
    });

    it("grants a campaign's credits reward on delivery, beside cashback, and no credits for a deal", async () => {
        const campaign = testDeal({
            id: toPromotionId('campaign-credits'),
            kind: PromotionKind.Campaign,
            minimumFoodTotal: toMoney(200),
            benefit: { kind: BenefitKind.CreditsReward, amount: toMoney(300) },
        });
        const deal = testDeal();
        const { seam, grant } = promotions([deal, campaign]);
        const request = requestWith(null);
        const food = toMoney(290);

        await seam.recordDelivered(request, ORDER_ID, food);

        const amounts = grant.mock.calls.map(([asked]) => [asked.source, asked.amount]);
        expect(amounts).toEqual([
            [CreditSource.Cashback, 10],
            [CreditSource.PromotionReward, 300],
        ]);
    });

    it('grants no campaign reward to an order the campaign did not fit', async () => {
        const campaign = testDeal({
            id: toPromotionId('campaign-credits'),
            kind: PromotionKind.Campaign,
            isMemberOnly: true,
            benefit: { kind: BenefitKind.CreditsReward, amount: toMoney(300) },
        });
        const { seam, grant } = promotions([campaign]);
        const request = requestWith(null);
        const food = toMoney(290);

        await seam.recordDelivered(request, ORDER_ID, food);

        const sources = grant.mock.calls.map(([asked]) => asked.source);
        expect(sources).toEqual([CreditSource.Cashback]);
    });

    it('grants no cashback on an order whose promotions took all its food', async () => {
        const { seam, grant } = promotions();
        const request = requestWith(null);

        await seam.recordDelivered(request, ORDER_ID, NO_MONEY);

        expect(grant).not.toHaveBeenCalled();
    });
});
