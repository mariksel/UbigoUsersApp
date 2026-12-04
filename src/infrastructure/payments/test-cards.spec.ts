import { describe, expect, it } from 'vitest';

import { lastFourOf, TEST_CARDS, TestCardOutcome, testCardNumber, testCardOf } from './test-cards';

describe('the fake payment provider’s test cards', () => {
    it.each([
        [testCardNumber('4242'), 'visa', TestCardOutcome.Approves],
        [testCardNumber('4444', ' '), 'mastercard', TestCardOutcome.Approves],
        [testCardNumber('0002', '-'), 'visa', TestCardOutcome.Refuses],
    ])('knows %s as a %s card that %s', (typed, cardBrand, outcome) => {
        const card = testCardOf(typed);

        expect(card).toMatchObject({ cardBrand, outcome });
    });

    it.each([testCardNumber('1111'), '', testCardNumber('424', ' ')])(
        'knows no card %s',
        (typed) => {
            const card = testCardOf(typed);

            expect(card).toBeUndefined();
        },
    );

    it.each(TEST_CARDS)('gives the last four digits of $cardNumber', (card) => {
        const lastFour = lastFourOf(card);

        const isEnd = card.cardNumber.endsWith(lastFour);
        expect(isEnd).toBe(true);
        expect(lastFour).toHaveLength(4);
    });
});
