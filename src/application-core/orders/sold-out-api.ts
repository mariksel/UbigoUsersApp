import type { SoldOutAnswer } from '../../domain/orders/sold-out-answer';
import type { SoldOutFailure } from '../../domain/orders/sold-out-failure';
import type { SoldOutPromptId } from '../../domain/orders/sold-out-prompt-id';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Result } from '../../domain/system/results/result';
import type { ISubscription } from '../system/subscription';
import type { ReadOrderFailure } from './orders-api';
import type { ISoldOutChange, ISoldOutItems } from './sold-out-items';

/** Why the customer's answer to a sold-out prompt was refused. */
export type AnswerSoldOutPromptFailure =
    | ReadOrderFailure
    | typeof SoldOutFailure.PromptNotFound
    | typeof SoldOutFailure.AlreadyAnswered
    | typeof SoldOutFailure.TooLate;

/**
 * The backend's sold-out prompts (docs/design/modules/orders.md, FND-77): when a restaurant finds
 * an ordered item sold out, it suggests a substitute, and the customer approves it, removes the
 * item, or cancels the order. With no answer in 5 minutes, the item is removed and the total
 * reduced. The fake is `FakeSoldOutApi`; an HTTP adapter replaces it in I04.
 */
export abstract class SoldOutApi {
    /** One of the signed-in customer's orders' prompts and remaining items, as they are now. */
    abstract getSoldOutItems(orderId: OrderId): Promise<Result<ISoldOutItems, ReadOrderFailure>>;

    /**
     * Answers an open prompt within its 5 minutes. Cancelling the order is allowed from the
     * prompt even after the restaurant accepted it.
     */
    abstract answerPrompt(
        orderId: OrderId,
        promptId: SoldOutPromptId,
        answer: SoldOutAnswer,
    ): Promise<Result<ISoldOutItems, AnswerSoldOutPromptFailure>>;

    /**
     * Calls back with each prompt raised on the signed-in customer's orders, and each removed
     * with no answer in 5 minutes, so the app shows the prompt in time.
     */
    abstract watchPrompts(listener: (change: ISoldOutChange) => void): ISubscription;
}
