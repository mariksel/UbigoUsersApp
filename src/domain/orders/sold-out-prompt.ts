import { List } from 'immutable';

import type { MenuItemId } from '../restaurants/menu-item-id';
import type { MenuOption } from '../restaurants/menu-option';
import type { FieldsOf } from '../system/classes/fields-of';
import type { OrderId } from '../system/ids/order-id';
import type { Count } from '../system/math/math';
import type { Money } from '../system/money/numbers';
import { Duration } from '../system/time/duration';
import type { Instant } from '../system/time/instant';
import { OrderLine } from './order-line';
import { SoldOutAnswer } from './sold-out-answer';
import type { SoldOutPromptId } from './sold-out-prompt-id';

const ANSWER_MINUTES = 5;

/** How long the customer has to answer a sold-out prompt: 5 minutes (FND-77). */
export const SOLD_OUT_ANSWER_TIME = Duration.ofMinutes(ANSWER_MINUTES);

/** Whether an answer and its time are both given, or both not, within the time to answer. */
function isAnsweredInTime(fields: FieldsOf<SoldOutPrompt>): boolean {
    const { answer, answeredAt, raisedAt } = fields;
    if (answer === null || answeredAt === null) {
        return answer === null && answeredAt === null;
    }
    const deadline = raisedAt.plus(SOLD_OUT_ANSWER_TIME);
    return answeredAt.isAtOrAfter(raisedAt) && answeredAt.isBefore(deadline);
}

/**
 * A restaurant's finding that an ordered item is sold out, with the substitute it suggests, and
 * the customer's answer (FND-77): approve the substitute, remove the item, or cancel the order. If
 * the customer has not answered within 5 minutes, the item is removed. An approved substitute is
 * charged at its own menu price (FND-100).
 */
export class SoldOutPrompt {
    /**
     * A prompt from its fields. An answer comes with its time, which is within the 5 minutes to
     * answer.
     */
    static create(fields: FieldsOf<SoldOutPrompt>): SoldOutPrompt {
        if (!isAnsweredInTime(fields) || fields.substituteName.trim() === '') {
            throw new RangeError(
                `Sold-out prompt ${fields.id} needs a substitute and a timely answer.`,
            );
        }
        return new SoldOutPrompt(
            fields.id,
            fields.orderId,
            fields.lineIndex,
            fields.substituteItemId,
            fields.substituteName,
            fields.substitutePrice,
            fields.isSubstituteAgeRestricted,
            fields.raisedAt,
            fields.answer,
            fields.answeredAt,
        );
    }

    declare private readonly brand: never;

    private constructor(
        /** Which prompt it is. */
        readonly id: SoldOutPromptId,
        /** The order it is about. */
        readonly orderId: OrderId,
        /** Which of the order's lines is sold out, from 0, in the order's own line order. */
        readonly lineIndex: Count,
        /** The menu item the restaurant suggests instead. */
        readonly substituteItemId: MenuItemId,
        /** The suggested item's name, as the prompt shows it. */
        readonly substituteName: string,
        /** The suggested item's menu price when the prompt was raised, which it is charged at. */
        readonly substitutePrice: Money,
        /** Whether the suggested item is marked 18+ on its menu (FND-87, U228). */
        readonly isSubstituteAgeRestricted: boolean,
        /** When the restaurant raised it. */
        readonly raisedAt: Instant,
        /** The customer's answer, or null while there is none. */
        readonly answer: SoldOutAnswer | null,
        /** When the customer answered, or null. */
        readonly answeredAt: Instant | null,
    ) {
        Object.freeze(this);
    }

    /** When the 5 minutes to answer are up, and an unanswered prompt removes the item. */
    deadline(): Instant {
        return this.raisedAt.plus(SOLD_OUT_ANSWER_TIME);
    }

    /**
     * The answer in force at a moment: the customer's, once given; removing the item, once the
     * 5 minutes are up with no answer; undefined while the prompt is still open.
     */
    answerAt(now: Instant): SoldOutAnswer | undefined {
        if (this.answer !== null && this.answeredAt !== null && now.isAtOrAfter(this.answeredAt)) {
            return this.answer;
        }
        const deadline = this.deadline();
        return now.isAtOrAfter(deadline) ? SoldOutAnswer.RemoveItem : undefined;
    }

    /** When the answer in force at a moment came, or undefined while the prompt is open. */
    settledAt(now: Instant): Instant | undefined {
        const answer = this.answerAt(now);
        if (answer === undefined) {
            return undefined;
        }
        return this.answeredAt ?? this.deadline();
    }

    /** Whether the prompt waits for the customer's answer at a moment. */
    isOpenAt(now: Instant): boolean {
        const answer = this.answerAt(now);
        return answer === undefined;
    }

    /**
     * The line that replaces the sold-out one once the substitute is approved: the substitute at
     * its own menu price, in the same quantity (FND-100), with its own menu item's 18+ mark
     * (FND-87, U228).
     */
    substituteLineFor(soldOut: OrderLine): OrderLine {
        return OrderLine.create({
            menuItemId: this.substituteItemId,
            name: this.substituteName,
            price: this.substitutePrice,
            options: List<MenuOption>(),
            quantity: soldOut.quantity,
            isAgeRestricted: this.isSubstituteAgeRestricted,
        });
    }

    /** The prompt with the customer's answer, given while it is open. */
    answered(answer: SoldOutAnswer, at: Instant): SoldOutPrompt {
        return SoldOutPrompt.create({ ...this.fields(), answer, answeredAt: at });
    }

    private fields(): FieldsOf<SoldOutPrompt> {
        return {
            id: this.id,
            orderId: this.orderId,
            lineIndex: this.lineIndex,
            substituteItemId: this.substituteItemId,
            substituteName: this.substituteName,
            substitutePrice: this.substitutePrice,
            isSubstituteAgeRestricted: this.isSubstituteAgeRestricted,
            raisedAt: this.raisedAt,
            answer: this.answer,
            answeredAt: this.answeredAt,
        };
    }
}
