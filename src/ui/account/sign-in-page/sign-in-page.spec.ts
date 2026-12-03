import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';

import { SignInPage } from './sign-in-page';

async function rendered(step?: string, phone?: string): Promise<HTMLElement> {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(SignInPage);
    fixture.componentRef.setInput('step', step);
    fixture.componentRef.setInput('phone', phone);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
}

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

        input.value = '69 123 4567';
        const typed = new Event('input');
        input.dispatchEvent(typed);
        await Promise.resolve();

        expect(input.value).toBe('69 123 4567');
    });

    it('shows the code step when the address asks for it', async () => {
        const element = await rendered('code', '691234567');

        expect(element.querySelector('h1')?.textContent).toBe('Enter the code');
        expect(element.querySelector('.intro')?.textContent).toContain('Sent to +355 69 123 4567');
        expect(element.querySelector('.resend')?.textContent).toBe('Resend code in 0:30');
    });

    it('shows "Verify and continue", inactive', async () => {
        const element = await rendered('code');

        const button = buttonOf(element);
        expect(button.textContent).toContain('Verify and continue');
        expect(button.disabled).toBe(true);
    });

    it('goes back to the phone step, keeping the number', async () => {
        const element = await rendered('code', '691234567');

        const change = element.querySelector('.intro a');
        expect(change?.getAttribute('href')).toBe('/sign-in?phone=691234567');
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
