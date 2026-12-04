import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';

import { ALBANIA_PREFIX } from '../../../domain/system/albania/phone-number';
import { SignInPage } from './sign-in-page';
import {
    DummyMobile,
    dummyNational,
    dummyShown,
} from '../../../domain/system/albania/dummy-phone-numbers';

async function rendered(step?: string, phone?: string): Promise<HTMLElement> {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(SignInPage);
    fixture.componentRef.setInput('step', step);
    fixture.componentRef.setInput('phone', phone);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
}

/** A dummy number's 9 digits, and how the app shows it (FND-104). */
const OTHER_NATIONAL = dummyNational(DummyMobile.Other);
const OTHER_SHOWN = dummyShown(DummyMobile.Other);
/** A number as typed in the phone step: the national digits, grouped as the app shows them. */
const TYPED = OTHER_SHOWN.replace(`${ALBANIA_PREFIX} `, '');

const buttonOf = (element: HTMLElement): HTMLButtonElement =>
    element.querySelector('.footer button')!;

describe('the sign-in page', () => {
    it('shows the phone step first', async () => {
        const element = await rendered();

        expect(element.querySelector('h1')?.textContent).toBe('Sign in');
        const phoneInput = element.querySelector('app-phone-input');
        expect(phoneInput).not.toBeNull();
    });

    it('shows "Send code", inactive', async () => {
        const element = await rendered();

        const button = buttonOf(element);
        expect(button.textContent).toContain('Send code');
        expect(button.disabled).toBe(true);
    });

    it('keeps the number typed', async () => {
        const element = await rendered();
        const input = element.querySelector('input')!;

        input.value = TYPED;
        const typed = new Event('input');
        input.dispatchEvent(typed);
        await Promise.resolve();

        expect(input.value).toBe(TYPED);
    });

    it('shows the code step when the address asks for it', async () => {
        const element = await rendered('code', OTHER_NATIONAL);

        expect(element.querySelector('h1')?.textContent).toBe('Enter the code');
        expect(element.querySelector('.intro')?.textContent).toContain(`Sent to ${OTHER_SHOWN}`);
        expect(element.querySelector('.resend')?.textContent).toBe('Resend code in 0:30');
    });

    it('shows "Verify and continue", inactive', async () => {
        const element = await rendered('code');

        const button = buttonOf(element);
        expect(button.textContent).toContain('Verify and continue');
        expect(button.disabled).toBe(true);
    });

    it('goes back to the phone step, keeping the number', async () => {
        const element = await rendered('code', OTHER_NATIONAL);

        const change = element.querySelector('.intro a');
        expect(change?.getAttribute('href')).toBe(
            `/sign-in?phone=${dummyNational(DummyMobile.Other)}`,
        );
    });

    it('keeps the code typed', async () => {
        const element = await rendered('code');
        const input = element.querySelector('input')!;

        input.value = '4829';
        const typed = new Event('input');
        input.dispatchEvent(typed);
        await Promise.resolve();

        expect(input.value).toBe('4829');
    });
});
