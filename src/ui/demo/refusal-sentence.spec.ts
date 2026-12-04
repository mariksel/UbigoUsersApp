import { describe, expect, it } from 'vitest';

import { TEXT } from '../system/text/text';
import { refusalSentence } from './refusal-sentence';

describe('the sentence for a refused control', () => {
    it.each([
        ['session.ended', 'Nobody is signed in, or the session has ended'],
        ['payment.cardExpired', 'The saved card has expired'],
        ['problemReport.overOrderTotal', 'The refund is more than the food and delivery paid'],
        ['review.replyEmpty', 'The reply has no text'],
    ] as const)('says %s in plain words', (code, sentence) => {
        const said = refusalSentence(code);

        expect(said).toBe(sentence);
    });

    it('says the fake refused it, for a code with no sentence', () => {
        const said = refusalSentence('cart.otherRestaurant');

        expect(said).toBe(TEXT.demo.refusedUnknown);
    });

    it('holds a plain sentence for every code, with no code in it and no full stop', () => {
        const sentences = Object.values(TEXT.demo.refusals);

        const unplain = sentences.filter(
            (sentence) => sentence.endsWith('.') || /\w\.\w/u.test(sentence),
        );

        expect(sentences.length).toBeGreaterThan(100);
        expect(unplain).toEqual([]);
    });
});
