import { describe, expect, it } from 'vitest';

import { formatWait, SignInStep, signInStep, signInView } from './sign-in-view';
import {
    DummyMobile,
    dummyNational,
    dummyShown,
} from '../../domain/system/albania/dummy-phone-numbers';

/** A dummy number's 9 digits, and how the app shows it (FND-104). */
const OTHER_NATIONAL = dummyNational(DummyMobile.Other);
const OTHER_SHOWN = dummyShown(DummyMobile.Other);

describe('the sign-in step', () => {
    it.each([
        [undefined, SignInStep.Phone],
        ['phone', SignInStep.Phone],
        ['other', SignInStep.Phone],
        ['code', SignInStep.Code],
    ])('for %s is %s', (step, expected) => {
        const found = signInStep(step);

        expect(found).toBe(expected);
    });
});

describe('a wait', () => {
    it.each([
        [30, '0:30'],
        [5, '0:05'],
        [75, '1:15'],
    ])('of %i seconds reads %s', (seconds, expected) => {
        const shown = formatWait(seconds);

        expect(shown).toBe(expected);
    });
});

describe('the sign-in view', () => {
    it('shows the phone step by default', () => {
        const view = signInView(undefined, '');

        expect(view.isCodeStep).toBe(false);
    });

    it('shows the code step when asked', () => {
        const view = signInView('code', '');

        expect(view.isCodeStep).toBe(true);
    });

    it('says which number the code went to', () => {
        const view = signInView('code', OTHER_NATIONAL);

        expect(view.sentTo).toBe(`Sent to ${OTHER_SHOWN}`);
    });

    it('says the code went to the phone when no number is known', () => {
        const view = signInView('code', '12');

        expect(view.sentTo).toBe('Sent to your phone');
    });

    it('says when a new code can be asked for', () => {
        const view = signInView('code', '');

        expect(view.resend).toBe('Resend code in 0:30');
    });
});
