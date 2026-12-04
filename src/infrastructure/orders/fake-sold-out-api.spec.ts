import { describe, expect, it } from 'vitest';

import type { ISoldOutChange } from '../../application-core/orders/sold-out-items';
import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import { HandoverFailure } from '../../domain/orders/handover-failure';
import { OrderFailure } from '../../domain/orders/order-failure';
import { OrderStatus } from '../../domain/orders/order-status';
import { SoldOutAnswer } from '../../domain/orders/sold-out-answer';
import { SoldOutFailure } from '../../domain/orders/sold-out-failure';
import type { SoldOutPrompt } from '../../domain/orders/sold-out-prompt';
import { toSoldOutPromptId } from '../../domain/orders/sold-out-prompt-id';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import type { OrderId } from '../../domain/system/ids/order-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toCount } from '../../domain/system/math/math';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import { Duration } from '../../domain/system/time/duration';
import { SampleRestaurantId, SampleShopId } from '../restaurants/sample-restaurants';
import { arrangements, tirane, valueOf } from './arrangements.testing';
import { FakeSoldOutApi } from './fake-sold-out-api';
import type { ITestDeliveries } from './delivery-parts.testing';
import { testDeliveries } from './delivery-parts.testing';
import { BYREK, placing, signIn, SOMEONE_ELSE } from './orders.testing';

const SETTLING_TURNS = 20;
const PETULLA = { ...BYREK, menuItemId: toMenuItemId('lulja-petulla') };
const CHEESE_BYREK = toMenuItemId('lulja-byrek-cheese');
const FIRST_LINE = toCount(0);
const SECOND_LINE = toCount(1);
const NO_LINE = toCount(5);
const RAISED_AT = tirane(13, 2);
const DEADLINE = tirane(13, 7);
const ONE_SECOND = Duration.ofSeconds(1);
const JUST_AFTER_DEADLINE = DEADLINE.plus(ONE_SECOND);
const OTHER_PROMPT = toSoldOutPromptId('other');
/** Apples and tomatoes from Market Fiku, nothing 18+, so no confirmation of age. */
const PRODUCE_ORDER = placing(SampleShopId.MarketFiku, [
    { ...BYREK, menuItemId: toMenuItemId('fiku-apples-1kg') },
    { ...BYREK, menuItemId: toMenuItemId('fiku-tomatoes-1kg') },
]);
/** A beer (18+) and a bag of apples from Market Fiku, the customer's age confirmed. */
const FIKU_ORDER = {
    ...placing(SampleShopId.MarketFiku, [
        { ...BYREK, menuItemId: toMenuItemId('fiku-beer-0-5l') },
        { ...BYREK, menuItemId: toMenuItemId('fiku-apples-1kg') },
    ]),
    arrangements: arrangements({ isAgeConfirmed: true }),
};

interface ITestSoldOut {
    readonly test: ITestDeliveries;
    readonly api: FakeSoldOutApi;
    readonly orderId: OrderId;
}

interface ITestPrompt extends ITestSoldOut {
    readonly prompt: SoldOutPrompt;
}

/** Lets every queued step of the fakes, and the storage under them, finish. */
async function settle(): Promise<void> {
    for (let turn = 0; turn < SETTLING_TURNS; turn += 1) {
        await new Promise((resolve) => {
            setTimeout(resolve, 0);
        });
    }
}

/** A spinach byrek and a petulla from Byrektore Lulja, placed at 13:00, prepared until 13:10. */
async function placedOrder(
    request = placing(SampleRestaurantId.ByrektoreLulja, [BYREK, PETULLA]),
): Promise<ITestSoldOut> {
    const test = testDeliveries();
    await signIn(test);
    const random = new FixedRandomSource([0]);
    const { backend, clock, scheduler, orders, deliveries } = test;
    const api = new FakeSoldOutApi(backend, clock, scheduler, random, orders, deliveries);
    const placed = await test.orders.placeOrder(request);
    const snapshot = valueOf(placed);
    return { test, api, orderId: snapshot.order.id };
}

/** The order with its petulla found sold out at 13:02, a cheese byrek suggested instead. */
async function petullaSoldOut(): Promise<ITestPrompt> {
    const setUp = await placedOrder();
    setUp.test.clock.setTo(RAISED_AT);
    const raised = await setUp.api.raiseSoldOut(setUp.orderId, SECOND_LINE, CHEESE_BYREK);
    const prompt = valueOf(raised);
    return { ...setUp, prompt };
}

/** Watches the prompts, keeping each change told. */
function watching(api: FakeSoldOutApi): { changes: ISoldOutChange[]; stop: () => void } {
    const changes: ISoldOutChange[] = [];
    const subscription = api.watchPrompts((change) => {
        changes.push(change);
    });
    const stop = (): void => {
        subscription.stop();
    };
    return { changes, stop };
}

describe('the restaurant finding an item sold out', () => {
    it('raises a prompt the customer sees, keeping the item for now', async () => {
        const { api, orderId, prompt } = await petullaSoldOut();

        const result = await api.getSoldOutItems(orderId);

        const items = valueOf(result);
        const prompts = items.prompts.toArray();
        expect(prompt).toMatchObject({
            lineIndex: 1,
            substituteName: 'Byrek with cheese',
            answer: null,
        });
        expect(prompts).toEqual([prompt]);
        expect(items.remainingLines.size).toBe(2);
    });

    it('tells those watching', async () => {
        const { test, api, orderId } = await placedOrder();
        const watched = watching(api);
        test.clock.setTo(RAISED_AT);

        const raised = await api.raiseSoldOut(orderId, SECOND_LINE, CHEESE_BYREK);

        const prompt = valueOf(raised);
        expect(watched.changes).toEqual([{ prompt, at: RAISED_AT }]);
    });

    it('is refused before the restaurant accepts the order', async () => {
        const { api, orderId } = await placedOrder();

        const raised = await api.raiseSoldOut(orderId, SECOND_LINE, CHEESE_BYREK);

        expect(raised).toEqual({ isOk: false, code: SoldOutFailure.TooLate });
    });

    it('is refused for an order the fake does not have', async () => {
        const { api } = await placedOrder();
        const orderId = toOrderId('nowhere');

        const raised = await api.raiseSoldOut(orderId, SECOND_LINE, CHEESE_BYREK);

        expect(raised).toEqual({ isOk: false, code: OrderFailure.NotFound });
    });

    it('is refused for a line the order does not have', async () => {
        const { test, api, orderId } = await placedOrder();
        test.clock.setTo(RAISED_AT);
        const noLine = toCount(9);

        const raised = await api.raiseSoldOut(orderId, noLine, CHEESE_BYREK);

        expect(raised).toEqual({ isOk: false, code: SoldOutFailure.LineNotFound });
    });

    it("is not told to those watching another customer's orders", async () => {
        const { test, api, orderId } = await placedOrder();
        await signIn(test, SOMEONE_ELSE);
        const watched = watching(api);
        test.clock.setTo(RAISED_AT);

        const raised = await api.raiseSoldOut(orderId, SECOND_LINE, CHEESE_BYREK);

        expect(raised.isOk).toBe(true);
        expect(watched.changes).toEqual([]);
    });

    it('is refused for a substitute not on the menu', async () => {
        const { test, api, orderId } = await placedOrder();
        test.clock.setTo(RAISED_AT);
        const fries = toMenuItemId('kodra-fries');

        const raised = await api.raiseSoldOut(orderId, SECOND_LINE, fries);

        expect(raised).toEqual({ isOk: false, code: OrderFailure.ItemUnavailable });
    });
});

describe('an 18+ substitute (FND-87, U230)', () => {
    /** Apples and tomatoes from Market Fiku, with no confirmation of age, at 13:02. */
    async function produceOrder(): Promise<ITestSoldOut> {
        const setUp = await placedOrder(PRODUCE_ORDER);
        setUp.test.clock.setTo(RAISED_AT);
        return setUp;
    }

    it('is refused for a customer who has not confirmed their age', async () => {
        const { api, orderId } = await produceOrder();
        const beer = toMenuItemId('fiku-beer-0-5l');

        const raised = await api.raiseSoldOut(orderId, FIRST_LINE, beer);

        expect(raised).toEqual({ isOk: false, code: HandoverFailure.AgeNotConfirmed });
    });

    it("is passed over by Demo's suggestion, which picks the next suitable item", async () => {
        const { api, orderId } = await produceOrder();

        const raised = await api.raiseSoldOutSuggesting(orderId, SECOND_LINE);

        const prompt = valueOf(raised);
        expect(prompt.substituteItemId).toBe('fiku-apples-1kg');
        expect(prompt.isSubstituteAgeRestricted).toBe(false);
    });

    it('is not suggested for a line the order does not have', async () => {
        const { api, orderId } = await produceOrder();

        const raised = await api.raiseSoldOutSuggesting(orderId, NO_LINE);

        expect(raised).toEqual({ isOk: false, code: SoldOutFailure.LineNotFound });
    });
});

describe("the customer's answer", () => {
    it.each<[SoldOutAnswer, readonly string[]]>([
        [SoldOutAnswer.ApproveSubstitute, ['Byrek with spinach', 'Byrek with cheese']],
        [SoldOutAnswer.RemoveItem, ['Byrek with spinach']],
    ])('%s leaves %j', async (answer, names) => {
        const { api, orderId, prompt } = await petullaSoldOut();

        const result = await api.answerPrompt(orderId, prompt.id, answer);

        const items = valueOf(result);
        const lineNames = items.remainingLines.map((line) => line.name).toArray();
        const first = items.prompts.first();
        expect(lineNames).toEqual(names);
        expect(first?.answer).toBe(answer);
    });

    it.each([
        ['the 18+ beer, apples suggested', 0, 'fiku-apples-1kg', [false, false]],
        ['the apples, wine suggested', 1, 'fiku-red-wine-0-75l', [true, true]],
    ])("approved for %s carries the substitute's own 18+ mark (U228)", async (...row) => {
        const [, line, id, marks] = row;
        const setUp = await placedOrder(FIKU_ORDER);
        setUp.test.clock.setTo(RAISED_AT);
        const soldOutLine = toCount(line);
        const substitute = toMenuItemId(id);
        const raised = await setUp.api.raiseSoldOut(setUp.orderId, soldOutLine, substitute);
        const prompt = valueOf(raised);

        const result = await setUp.api.answerPrompt(
            setUp.orderId,
            prompt.id,
            SoldOutAnswer.ApproveSubstitute,
        );

        const lines = valueOf(result).remainingLines;
        const shown = lines.map((line) => line.isAgeRestricted).toArray();
        expect(shown).toEqual(marks);
    });

    it('cancelling cancels the order, though the restaurant accepted it', async () => {
        const { test, api, orderId, prompt } = await petullaSoldOut();

        await api.answerPrompt(orderId, prompt.id, SoldOutAnswer.CancelOrder);

        const result = await test.orders.getOrder(orderId);
        const snapshot = valueOf(result);
        const status = snapshot.version.status();
        expect(status).toBe(OrderStatus.Cancelled);
    });

    it('is refused after 5 minutes, when the item has been removed', async () => {
        const { test, api, orderId, prompt } = await petullaSoldOut();
        test.clock.setTo(DEADLINE);

        const result = await api.answerPrompt(orderId, prompt.id, SoldOutAnswer.ApproveSubstitute);

        const read = await api.getSoldOutItems(orderId);
        const items = valueOf(read);
        expect(result).toEqual({ isOk: false, code: SoldOutFailure.AlreadyAnswered });
        expect(items.remainingLines.size).toBe(1);
    });

    it('is refused for a prompt the order does not have', async () => {
        const { api, orderId } = await petullaSoldOut();

        const result = await api.answerPrompt(orderId, OTHER_PROMPT, SoldOutAnswer.RemoveItem);

        expect(result).toEqual({ isOk: false, code: SoldOutFailure.PromptNotFound });
    });

    it('fails when the next call is made to fail', async () => {
        const { test, api, orderId } = await placedOrder();
        test.backend.failNextCall();

        const result = await api.answerPrompt(orderId, OTHER_PROMPT, SoldOutAnswer.RemoveItem);

        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });

    it('cannot be read when the next call is made to fail', async () => {
        const { test, api, orderId } = await placedOrder();
        test.backend.failNextCall();

        const result = await api.getSoldOutItems(orderId);

        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });
});

describe('a prompt left unanswered', () => {
    it('removes its item after 5 minutes, telling those watching', async () => {
        const { test, api, orderId, prompt } = await petullaSoldOut();
        const watched = watching(api);
        await settle();

        test.scheduler.advanceTo(JUST_AFTER_DEADLINE);
        await settle();

        const result = await api.getSoldOutItems(orderId);
        const items = valueOf(result);
        expect(watched.changes).toEqual([{ prompt, at: DEADLINE }]);
        expect(items.remainingLines.size).toBe(1);
    });

    it('wakes the fake at the soonest of several, telling each in turn', async () => {
        const { test, api, orderId, prompt } = await petullaSoldOut();
        const secondAt = RAISED_AT.plus(ONE_SECOND);
        const firstLine = toCount(0);
        test.clock.setTo(secondAt);
        const second = await api.raiseSoldOut(orderId, firstLine, CHEESE_BYREK);
        const later = valueOf(second);
        const watched = watching(api);
        await settle();

        test.scheduler.advanceTo(DEADLINE);
        await settle();
        const firstTold = [...watched.changes];
        test.scheduler.advanceTo(JUST_AFTER_DEADLINE);
        await settle();

        expect(firstTold).toEqual([{ prompt, at: DEADLINE }]);
        expect(watched.changes).toEqual([
            { prompt, at: DEADLINE },
            { prompt: later, at: JUST_AFTER_DEADLINE },
        ]);
    });

    it('is not told to another customer', async () => {
        const { test, api } = await petullaSoldOut();
        await signIn(test, SOMEONE_ELSE);
        const watched = watching(api);
        await settle();

        test.scheduler.advanceTo(DEADLINE);
        await settle();

        expect(watched.changes).toEqual([]);
    });

    it('is no longer told once the watching stops', async () => {
        const { test, api } = await petullaSoldOut();
        const watched = watching(api);
        await settle();

        watched.stop();
        test.scheduler.advanceTo(DEADLINE);
        await settle();

        expect(watched.changes).toEqual([]);
    });
});

describe('the reset', () => {
    it('forgets every prompt', async () => {
        const { test, api, orderId } = await petullaSoldOut();

        await test.backend.reset();
        await settle();

        const found = await api.getSoldOutItems(orderId);
        expect(found.isOk).toBe(false);
    });
});
