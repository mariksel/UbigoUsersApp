import { CardBrand } from '../../domain/payments/card-brand';
import type { CardLastFour } from '../../domain/payments/numbers';
import { toCardLastFour } from '../../domain/payments/numbers';

/** How the fake payment provider answers a charge to a card. */
export const TestCardOutcome = {
    /** Every charge is approved. */
    Approves: 'approves',
    /** Every charge is refused, so the app's refusal can be seen. */
    Refuses: 'refuses',
} as const;

/** One of the values of {@link TestCardOutcome}. */
export type TestCardOutcome = (typeof TestCardOutcome)[keyof typeof TestCardOutcome];

/**
 * A dummy card number the fake payment provider accepts. These are the payment industry's
 * well-known test numbers: obviously not real cards, and no real card has them (FND-94).
 */
export interface ITestCard {
    /** The whole number, digits only. Only this catalogue holds it; it is never stored. */
    readonly cardNumber: string;
    /** The card's brand. */
    readonly cardBrand: CardBrand;
    /** How the fake provider answers a charge to it. */
    readonly outcome: TestCardOutcome;
}

/**
 * The only card numbers the fake payment provider accepts (docs/design/modules/payments.md):
 * a Visa and a Mastercard that are always charged, and a Visa that is always refused.
 */
export const TEST_CARDS: readonly ITestCard[] = Object.freeze([
    {
        cardNumber: '4242424242424242',
        cardBrand: CardBrand.Visa,
        outcome: TestCardOutcome.Approves,
    },
    {
        cardNumber: '5555555555554444',
        cardBrand: CardBrand.Mastercard,
        outcome: TestCardOutcome.Approves,
    },
    {
        cardNumber: '4000000000000002',
        cardBrand: CardBrand.Visa,
        outcome: TestCardOutcome.Refuses,
    },
]);

/** Spaces and dashes a customer may type between a card number's digits. */
const SEPARATORS = /[\s-]/g;
const LAST_FOUR = 4;

/** The test card a typed number is, ignoring spaces and dashes; undefined for any other. */
export function testCardOf(typed: string): ITestCard | undefined {
    const digits = typed.replace(SEPARATORS, '');
    return TEST_CARDS.find((card) => card.cardNumber === digits);
}

/** The last four digits of a test card's number: all the app keeps of it. */
export function lastFourOf(card: ITestCard): CardLastFour {
    const digits = card.cardNumber.slice(-LAST_FOUR);
    return toCardLastFour(digits);
}
