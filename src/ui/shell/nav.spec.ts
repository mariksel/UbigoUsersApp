import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { BottomNav } from './bottom-nav/bottom-nav';
import { SECTIONS, SUPPORT_CHAT } from './sections';
import { SideNav } from './side-nav/side-nav';

async function renderBottomNav(url: string): Promise<HTMLElement> {
    await RouterTestingHarness.create(url);
    const fixture = TestBed.createComponent(BottomNav);
    fixture.componentRef.setInput('items', SECTIONS);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
}

async function renderSideNav(url: string): Promise<HTMLElement> {
    await RouterTestingHarness.create(url);
    const fixture = TestBed.createComponent(SideNav);
    fixture.componentRef.setInput('items', SECTIONS);
    fixture.componentRef.setInput('footItems', [SUPPORT_CHAT]);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
}

const labelsOf = (element: HTMLElement): string[] =>
    [...element.querySelectorAll('a')].map((link) => link.textContent.trim());

const currentOf = (element: HTMLElement): string | undefined =>
    element.querySelector('a[aria-current="page"]')?.textContent.trim();

describe('the navigation', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [provideRouter([{ path: '**', children: [] }])],
        });
    });

    it('has the four top-level sections', () => {
        const labels = SECTIONS.map((section) => section.label);

        expect(labels).toEqual(['Home', 'Search', 'Orders', 'Profile']);
    });

    it('shows the sections on the bottom bar', async () => {
        const element = await renderBottomNav('/');

        const labels = labelsOf(element);
        expect(labels).toEqual(['Home', 'Search', 'Orders', 'Profile']);
        expect(element.querySelector('nav')?.getAttribute('aria-label')).toBe('Main');
    });

    it('marks Home only on its own page', async () => {
        const element = await renderBottomNav('/search');

        const current = currentOf(element);
        expect(current).toBe('Search');
    });

    it('marks a section on the pages under it', async () => {
        const element = await renderBottomNav('/orders/UB-4821');

        const current = currentOf(element);
        expect(current).toBe('Orders');
        expect(element.querySelector('a.is-active')?.textContent.trim()).toBe('Orders');
    });

    it('shows the logo, the sections and support chat in the side navigation', async () => {
        const element = await renderSideNav('/');

        const logo = element.querySelector('app-logo');
        expect(logo).not.toBeNull();
        const labels = labelsOf(element);
        expect(labels).toEqual(['Home', 'Search', 'Orders', 'Profile', 'Support chat']);
        expect(element.querySelector('.foot a')?.textContent.trim()).toBe('Support chat');
    });

    it('marks support chat while it is open', async () => {
        const element = await renderSideNav('/support/c-1');

        const current = currentOf(element);
        expect(current).toBe('Support chat');
    });

    it('leads each entry to its section', async () => {
        const element = await renderSideNav('/');

        const links = [...element.querySelectorAll('a')].map((link) => link.getAttribute('href'));
        expect(links).toEqual(['/', '/search', '/orders', '/profile', '/support']);
        expect(TestBed.inject(Router).url).toBe('/');
    });
});
