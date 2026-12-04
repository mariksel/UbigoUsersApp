import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';

import { ProfileApi } from '../../../application-core/account/profile-api';
import { NetworkFailure } from '../../../domain/system/results/network-failure';
import { fail } from '../../../domain/system/results/result';
import { signedInProfileApi, signedOutProfileApi, StubProfileApi } from '../account.testing';
import { ProfilePage } from './profile-page';
import { PROFILE_SECTIONS } from './profile-sections';
import { DummyMobile, dummyShown } from '../../../domain/system/albania/dummy-phone-numbers';

/** The demo customer's dummy phone number as the profile shows it (FND-104). */
const DEMO_PHONE_SHOWN = dummyShown(DummyMobile.DemoCustomer);

/** A section another module would add. */
@Component({
    selector: 'app-test-section',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '<p class="test-section">{{ 1 }}</p>',
})
class TestSection {}

async function rendered(api: ProfileApi, hasSection = false): Promise<HTMLElement> {
    const sections = hasSection
        ? [(): Promise<typeof TestSection> => Promise.resolve(TestSection)]
        : [];
    TestBed.configureTestingModule({
        providers: [
            provideRouter([]),
            { provide: ProfileApi, useValue: api },
            { provide: PROFILE_SECTIONS, useValue: sections },
        ],
    });
    const fixture = TestBed.createComponent(ProfilePage);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
}

const buttonNamed = (element: HTMLElement, name: string): HTMLButtonElement | undefined =>
    [...element.querySelectorAll('button')].find((button) => button.textContent.trim() === name);

describe('the profile page', () => {
    it('shows the customer', async () => {
        const api = signedInProfileApi();

        const element = await rendered(api);

        expect(element.querySelector('h1')?.textContent).toBe('Profile');
        expect(element.querySelector('.name')?.textContent).toBe('Arta Hoxha');
        expect(element.querySelector('.phone')?.textContent).toBe(DEMO_PHONE_SHOWN);
    });

    it.each(['Sign out', 'Delete account'])('shows "%s", inactive', async (name) => {
        const api = signedInProfileApi();

        const element = await rendered(api);

        expect(buttonNamed(element, name)?.disabled).toBe(true);
    });

    it('asks a signed-out customer to sign in, with no account actions', async () => {
        const api = signedOutProfileApi();

        const element = await rendered(api);

        const prompt = element.querySelector('app-sign-in-prompt');
        const signOut = buttonNamed(element, 'Sign out');
        expect(prompt).not.toBeNull();
        expect(signOut).toBeUndefined();
    });

    it('says when the profile could not be loaded', async () => {
        const read = fail(NetworkFailure.Unavailable);
        const api = new StubProfileApi(read);

        const element = await rendered(api);

        const alert = element.querySelector('[role="alert"]');
        expect(alert).not.toBeNull();
    });

    it('shows the sections other modules add', async () => {
        const api = signedInProfileApi();

        const element = await rendered(api, true);

        const section = element.querySelector('.test-section');
        expect(section).not.toBeNull();
    });

    it('links to the support chat for help', async () => {
        const api = signedInProfileApi();

        const element = await rendered(api);

        const help = element.querySelector('.list-row');
        expect(help?.getAttribute('href')).toBe('/support');
    });

    it('links to the demo controls', async () => {
        const api = signedOutProfileApi();

        const element = await rendered(api);

        const link = element.querySelector('a.demo-link');
        expect(link?.getAttribute('href')).toBe('/demo');
        expect(link?.textContent.trim()).toBe('Demo controls');
    });
});

describe('the profile sections', () => {
    it('are none unless the route gives some', () => {
        const sections = TestBed.inject(PROFILE_SECTIONS);

        expect(sections).toEqual([]);
    });
});
