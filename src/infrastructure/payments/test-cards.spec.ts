import { describe, expect, it } from 'vitest';

import { lastFourOf, TEST_CARDS, TestCardOutcome, testCardOf } from './test-cards';

describe('the fake payment provider’s test cards', () => {
    it.each([
        ['4242424242424242', 'visa', TestCardOutcome.Approves],
        ['5555 5555 5555 4444', 'mastercard', TestCardOutcome.Approves],
        ['4000-0000-0000-0002', 'visa', TestCardOutcome.Refuses],
    ])('knows %s as a %s card that %s', (typed, cardBrand, outcome) => {
        const card = testCardOf(typed);

        expect(card).toMatchObject({ cardBrand, outcome });
    });

    it.each(['4111111111111111', '', '4242 4242 4242 424'])('knows no card %s', (typed) => {
        const card = testCardOf(typed);

        expect(card).toBeUndefined();
    });

    it.each(TEST_CARDS)('gives the last four digits of $cardNumber', (card) => {
        const lastFour = lastFourOf(card);

        const isEnd = card.cardNumber.endsWith(lastFour);
        expect(isEnd).toBe(true);
        expect(lastFour).toHaveLength(4);
    });
});
