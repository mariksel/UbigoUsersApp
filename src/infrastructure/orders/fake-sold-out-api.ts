import type { ReadOrderFailure } from '../../application-core/orders/orders-api';
import type { AnswerSoldOutPromptFailure } from '../../application-core/orders/sold-out-api';
import { SoldOutApi } from '../../application-core/orders/sold-out-api';
import type { ISoldOutChange, ISoldOutItems } from '../../application-core/orders/sold-out-items';
import type { ISubscription } from '../../application-core/system/subscription';
import type { RandomSource } from '../../application-core/system/randomness/random-source';
import type { Clock } from '../../application-core/system/time/clock';
import type { Scheduler } from '../../application-core/system/time/scheduler';
import type { IWakeUp } from '../../application-core/system/time/wake-up';
import type { OrderFailure } from '../../domain/orders/order-failure';
import { PartStatus } from '../../domain/orders/parts/part-status';
import { SoldOutAnswer } from '../../domain/orders/sold-out-answer';
import { SoldOutFailure } from '../../domain/orders/sold-out-failure';
import type { SoldOutPrompt } from '../../domain/orders/sold-out-prompt';
import type { SoldOutPromptId } from '../../domain/orders/sold-out-prompt-id';
import type { OrderLine } from '../../domain/orders/order-line';
import type { Menu } from '../../domain/restaurants/menu';
import type { MenuItem } from '../../domain/restaurants/menu-item';
import type { MenuItemId } from '../../domain/restaurants/menu-item-id';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Count } from '../../domain/system/math/math';
import type { FailureCode, Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import { earlierOf } from '../../domain/system/time/instant';
import { required } from '../../domain/system/validation/required';
import type { ISampleRestaurant } from '../restaurants/sample-restaurants';
import { sampleRestaurant } from '../restaurants/sample-restaurants';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import type { FakeStore } from '../system/fake-backend/fake-store';
import { partStatusAt } from './delivery-rules';
import type { FakeDeliveryPartsApi } from './fake-delivery-parts-api';
import type { FakeOrdersApi, IOrderToStore } from './fake-orders-api';
import { ORDER_EXTRAS_STORE } from './order-extras-store';
import type { IPersistedOrderExtras, IStoredOrderExtras } from './persisted-order-extras';
import { orderExtrasOf, persistedOrderExtras } from './persisted-order-extras';
import type { IStoredOrder } from './persisted-order';
import { partWithLine } from './sold-out-parts';
import type { IAnsweredSoldOut, RaiseSoldOutFailure } from './sold-out-rules';
import {
    answerSoldOut,
    nextSoldOutDeadline,
    raiseSoldOut,
    remainingLinesAt,
    remainingSubtotalAt,
    soldOutEmptiedAt,
    suggestedSubstitute,
    withSoldOutOutcome,
} from './sold-out-rules';

/** Why Demo could not have the restaurant find an item sold out. */
export type RaiseSoldOutHookFailure = RaiseSoldOutFailure | typeof OrderFailure.NotFound;

/** Why Demo could not have the restaurant find an item sold out and suggest one itself. */
export type SuggestSoldOutHookFailure =
    RaiseSoldOutHookFailure | typeof SoldOutFailure.NoSubstitute;

/**
 * How the substitute for a sold-out line is chosen: from the menu of the part holding the line,
 * the line, and the order's extras; undefined when the menu has no such item.
 */
type SubstitutePicker<F extends FailureCode> = (
    menu: Menu | undefined,
    line: OrderLine | undefined,
    extras: IStoredOrderExtras,
) => Result<MenuItem | undefined, F>;

/**
 * What the sold-out fake asks of the Delivery Parts fake: an order's parts, to find the
 * restaurant of a sold-out line, and an order of parts of its own with its sold-out outcome.
 */
export type SoldOutParts = Pick<FakeDeliveryPartsApi, 'deliveryOf' | 'soldOutRevision'>;

/** An order's prompts and what is left of its items at a moment. */
function soldOutItemsOf(
    stored: IStoredOrder,
    extras: IStoredOrderExtras,
    now: Instant,
): ISoldOutItems {
    return Object.freeze({
        prompts: extras.soldOutPrompts,
        remainingLines: remainingLinesAt(stored, extras, now),
        itemsSubtotal: remainingSubtotalAt(stored, extras, now),
    });
}

/**
 * The sold-out prompts fake (docs/design/modules/orders.md,
 * docs/design/integrations/fake-backend.md): each order's prompts are kept with its extras in
 * the `order-extras` store, each with the moment it was raised, so a prompt left unanswered for
 * 5 minutes on the clock removes its item whenever it is next read, as an order's timeline moves
 * on. The Scheduler wakes it when a prompt's time is up, only to tell those watching.
 *
 * An order emptied by sold-out items is cancelled as the restaurant's doing; in a combined
 * delivery, a part emptied so is cancelled on its own, and cancelling from a prompt cancels only
 * the part holding its line, both through the Delivery Parts fake, which plans the route again
 * (U175, U194).
 *
 * Besides the port, it offers what Demo needs: the restaurant finding an item sold out.
 */
export class FakeSoldOutApi extends SoldOutApi {
    private readonly extras: FakeStore<IPersistedOrderExtras>;
    private listeners: readonly ((change: ISoldOutChange) => void)[] = [];
    private wakeUp: IWakeUp | undefined;
    private checkedUpTo: Instant | undefined;

    constructor(
        backend: IndexedDbFakeBackendData,
        private readonly clock: Clock,
        private readonly scheduler: Scheduler,
        private readonly random: RandomSource,
        private readonly orders: FakeOrdersApi,
        private readonly parts: SoldOutParts,
    ) {
        super();
        this.extras = backend.store(ORDER_EXTRAS_STORE);
        backend.afterReset(() => {
            this.checkedUpTo = this.clock.now();
            void this.scheduleNext();
        });
    }

    async getSoldOutItems(orderId: OrderId): Promise<Result<ISoldOutItems, ReadOrderFailure>> {
        const found = await this.orders.customerOrder(orderId);
        if (!found.isOk) {
            return found;
        }
        const extras = await this.extrasOf(orderId);
        const now = this.clock.now();
        const items = soldOutItemsOf(found.value, extras, now);
        return succeed(items);
    }

    async answerPrompt(
        orderId: OrderId,
        promptId: SoldOutPromptId,
        answer: SoldOutAnswer,
    ): Promise<Result<ISoldOutItems, AnswerSoldOutPromptFailure>> {
        const found = await this.orders.customerOrder(orderId);
        if (!found.isOk) {
            return found;
        }
        const revised = await this.orders.reviseOrder(orderId, async (stored, now) => {
            const extras = await this.extrasOf(orderId);
            const answered = answerSoldOut(stored, extras, promptId, answer, now);
            if (!answered.isOk) {
                return answered;
            }
            const outcome = await this.answeredOutcome(stored, answered.value, promptId, now);
            return this.revision(outcome, answered.value.extras);
        });
        if (!revised.isOk) {
            return revised;
        }
        const extras = await this.extrasOf(orderId);
        const now = this.clock.now();
        const items = soldOutItemsOf(revised.value, extras, now);
        void this.scheduleNext();
        return succeed(items);
    }

    watchPrompts(listener: (change: ISoldOutChange) => void): ISubscription {
        this.listeners = [...this.listeners, listener];
        this.checkedUpTo ??= this.clock.now();
        void this.scheduleNext();
        return {
            stop: (): void => {
                this.listeners = this.listeners.filter((watching) => watching !== listener);
            },
        };
    }

    /**
     * Demo's "mark an item sold out with a substitute": the restaurant finds one of an order's
     * lines sold out and suggests an item from its own menu instead (FND-77), while it prepares
     * the order. The customer then has 5 minutes to answer.
     */
    raiseSoldOut(
        orderId: OrderId,
        lineIndex: Count,
        substituteItemId: MenuItemId,
    ): Promise<Result<SoldOutPrompt, RaiseSoldOutHookFailure>> {
        return this.raising(orderId, lineIndex, (menu) => {
            const item = menu?.item(substituteItemId);
            return succeed(item);
        });
    }

    /**
     * Demo's "mark an item sold out": as {@link raiseSoldOut}, the restaurant suggesting the first
     * other item of the line's menu suitable for the customer, an 18+ item only when they
     * confirmed their age (U230); `order.soldOutNoSubstitute` when none is.
     */
    raiseSoldOutSuggesting(
        orderId: OrderId,
        lineIndex: Count,
    ): Promise<Result<SoldOutPrompt, SuggestSoldOutHookFailure>> {
        return this.raising(orderId, lineIndex, (menu, line, extras) => {
            const item =
                menu === undefined || line === undefined
                    ? undefined
                    : suggestedSubstitute(menu, line, extras.arrangements);
            return item === undefined ? fail(SoldOutFailure.NoSubstitute) : succeed(item);
        });
    }

    private async raising<F extends FailureCode>(
        orderId: OrderId,
        lineIndex: Count,
        pick: SubstitutePicker<F>,
    ): Promise<Result<SoldOutPrompt, RaiseSoldOutHookFailure | F>> {
        const id: SoldOutPromptId = this.random.newId('SoldOutPromptId');
        const revised = await this.orders.reviseOrder<RaiseSoldOutFailure | F>(
            orderId,
            async (stored, now) => {
                const extras = await this.extrasOf(orderId);
                const found = await this.lineFound(stored, lineIndex, now);
                if (!found.isOk) {
                    return found;
                }
                const line = stored.order.lines.get(lineIndex);
                const picked = pick(found.value?.menu, line, extras);
                if (!picked.isOk) {
                    return picked;
                }
                const substitute = picked.value;
                const raised = raiseSoldOut(stored, extras, { lineIndex, substitute }, id, now);
                if (!raised.isOk) {
                    return raised;
                }
                const outcome = await this.withOutcome(stored, raised.value, null, now);
                return this.revision(outcome, raised.value);
            },
        );
        if (!revised.isOk) {
            return revised;
        }
        const extras = await this.extrasOf(orderId);
        const kept = extras.soldOutPrompts.last();
        const prompt = required(kept, `the prompt raised on order ${orderId}`);
        const raised = await this.tellRaised(revised.value, prompt);
        void this.scheduleNext();
        return succeed(raised);
    }

    /** Tells those watching the signed-in customer's order of a prompt raised on it. */
    private async tellRaised(stored: IStoredOrder, prompt: SoldOutPrompt): Promise<SoldOutPrompt> {
        const customerId = await this.orders.currentCustomer();
        if (stored.order.customerId === customerId) {
            this.tell({ prompt, at: prompt.raisedAt });
        }
        return prompt;
    }

    private tell(change: ISoldOutChange): void {
        this.listeners.forEach((listener) => {
            listener(change);
        });
    }

    /**
     * The restaurant whose menu a sold-out line's substitute comes from: in a combined delivery,
     * that of the part holding the line, which must be preparing it still, neither collected nor
     * dropped; undefined when the backend no longer knows it.
     */
    private async lineFound(
        stored: IStoredOrder,
        lineIndex: Count,
        now: Instant,
    ): Promise<Result<ISampleRestaurant | undefined, RaiseSoldOutFailure>> {
        const delivery = await this.parts.deliveryOf(stored);
        const part = partWithLine(delivery, lineIndex);
        if (part === undefined) {
            return fail(SoldOutFailure.LineNotFound);
        }
        const status = partStatusAt(part, delivery, stored.timeline, now);
        if (status !== PartStatus.Preparing) {
            return fail(SoldOutFailure.TooLate);
        }
        const sample = sampleRestaurant(part.part.restaurantId);
        return succeed(sample);
    }

    /**
     * An order after the customer answered a prompt, with its sold-out outcome: cancelling from
     * the prompt cancels a single restaurant's order, and only the part holding the line of a
     * combined delivery (U175).
     */
    private async answeredOutcome(
        stored: IStoredOrder,
        answered: IAnsweredSoldOut,
        promptId: SoldOutPromptId,
        now: Instant,
    ): Promise<IOrderToStore> {
        const prompt = answered.extras.soldOutPrompts.find((each) => each.id === promptId);
        const isCancel = prompt?.answer === SoldOutAnswer.CancelOrder;
        const cancelledLine = isCancel ? prompt.lineIndex : null;
        const own = await this.parts.soldOutRevision(stored, answered.extras, cancelledLine, now);
        if (own !== undefined) {
            return own;
        }
        const changed: IStoredOrder = { ...stored, timeline: answered.timeline };
        return this.withOutcome(changed, answered.extras, null, now);
    }

    /**
     * An order with its sold-out outcome as its prompts now stand (U194): cancelled as the
     * restaurant's doing at the moment removing sold-out items leaves it empty, even when that
     * moment, a prompt's 5 minutes running out, is still to come; for an order of parts of its
     * own, each part so, through the Delivery Parts fake, which works out the order's timeline
     * from its parts.
     */
    private async withOutcome(
        stored: IStoredOrder,
        extras: IStoredOrderExtras,
        cancelledLine: number | null,
        now: Instant,
    ): Promise<IOrderToStore> {
        const own = await this.parts.soldOutRevision(stored, extras, cancelledLine, now);
        if (own !== undefined) {
            return own;
        }
        const emptiedAt = soldOutEmptiedAt(stored, extras, false);
        const timeline = withSoldOutOutcome(stored.timeline, emptiedAt);
        return { stored: { ...stored, timeline }, alongside: [] };
    }

    /** An order to store with its changed extras, in one transaction. */
    private revision(
        outcome: IOrderToStore,
        extras: IStoredOrderExtras,
    ): Result<IOrderToStore, never> {
        const record = persistedOrderExtras(outcome.stored.order.id, extras);
        const put = this.extras.putting(record);
        const revision: IOrderToStore = { ...outcome, alongside: [...outcome.alongside, put] };
        return succeed(revision);
    }

    private async extrasOf(orderId: OrderId): Promise<IStoredOrderExtras> {
        const persisted = await this.extras.get(orderId);
        return orderExtrasOf(persisted);
    }

    private async allExtras(): Promise<readonly IStoredOrderExtras[]> {
        const persisted = await this.extras.getAll();
        return persisted.map(orderExtrasOf);
    }

    /**
     * Tells those watching of each prompt on the signed-in customer's orders whose 5 minutes ran
     * out since the last check, so its item is removed, then waits for the next.
     */
    private async tellTimedOut(): Promise<void> {
        const now = this.clock.now();
        const since = required(this.checkedUpTo, 'when the prompts were first watched');
        this.checkedUpTo = now;
        const customerId = await this.orders.currentCustomer();
        const all = await this.allExtras();
        const timedOut = all
            .flatMap((extras) => extras.soldOutPrompts.toArray())
            .filter((prompt) => prompt.answer === null)
            .filter((prompt) => {
                const deadline = prompt.deadline();
                return deadline.isAfter(since) && now.isAtOrAfter(deadline);
            });
        const checks = timedOut.map(async (prompt) => {
            const stored = await this.orders.storedOrder(prompt.orderId);
            return stored?.order.customerId === customerId ? [prompt] : [];
        });
        const owned = await Promise.all(checks);
        owned.flat().forEach((prompt) => {
            this.tell({ prompt, at: prompt.deadline() });
        });
        await this.scheduleNext();
    }

    /** Asks the Scheduler to wake the fake when the next open prompt's time is up. */
    private async scheduleNext(): Promise<void> {
        this.wakeUp?.cancel();
        this.wakeUp = undefined;
        if (this.listeners.length === 0) {
            return;
        }
        const now = this.clock.now();
        const all = await this.allExtras();
        const next = all
            .map((extras) => nextSoldOutDeadline(extras, now))
            .filter((at): at is Instant => at !== undefined)
            .reduce<Instant | undefined>(
                (soonest, at) => (soonest === undefined ? at : earlierOf(soonest, at)),
                undefined,
            );
        if (next !== undefined) {
            this.wakeUp = this.scheduler.wakeAt(next, () => {
                void this.tellTimedOut();
            });
        }
    }
}
