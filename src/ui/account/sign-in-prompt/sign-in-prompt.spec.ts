import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';

import { SignInPrompt } from './sign-in-prompt';

async function rendered(title?: string): Promise<HTMLElement> {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(SignInPrompt);
    if (title !== undefined) {
        fixture.componentRef.setInput('title', title);
    }
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
}

describe('the sign-in prompt', () => {
    it('says why to sign in', async () => {
        const element = await rendered();

        expect(element.querySelector('.title')?.textContent).toBe('Sign in to see your account');
    });

    it('takes a title of its own', async () => {
        const element = await rendered('Sign in to chat with support');

        expect(element.querySelector('.title')?.textContent).toBe('Sign in to chat with support');
    });

    it('links to sign-in', async () => {
        const element = await rendered();

        const link = element.querySelector('a');
        expect(link?.getAttribute('href')).toBe('/sign-in');
        expect(link?.textContent.trim()).toBe('Sign in');
    });
});
