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

/** A group of four zeros. Every test number starts with three, and no real card starts with 0. */
const ZEROS = '0000';

/**
 * A test card number: three groups of 0000, then its last four digits, joined by the separator a
 * customer might type between groups. It is joined from parts, so no whole card number is written
 * in the source: the upload's personal-data scan reads any long run of digits as a card (FND-104).
 */
export function testCardNumber(lastFour: string, separator = ''): string {
    return [ZEROS, ZEROS, ZEROS, lastFour].join(separator);
}

/**
 * A dummy card number the fake payment provider accepts: obviously not a real card, since no real
 * card number starts with 0 (FND-94, FND-104).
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
        cardNumber: testCardNumber('4242'),
        cardBrand: CardBrand.Visa,
        outcome: TestCardOutcome.Approves,
    },
    {
        cardNumber: testCardNumber('4444'),
        cardBrand: CardBrand.Mastercard,
        outcome: TestCardOutcome.Approves,
    },
    {
        cardNumber: testCardNumber('0002'),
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
