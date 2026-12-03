import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { BannerTone } from './banner';
import type { IBanner } from './banner';
import { NotificationBanner } from './notification-banner';

const ACCEPTED: IBanner = Object.freeze({
    source: 'Ubigo',
    time: 'now',
    title: 'Pizzeria Vesa accepted your order',
    text: 'Ready in about 20 min.',
    tone: BannerTone.Normal,
});

async function render(banner: IBanner): Promise<ComponentFixture<NotificationBanner>> {
    const fixture = TestBed.createComponent(NotificationBanner);
    fixture.componentRef.setInput('banner', banner);
    await fixture.whenStable();
    return fixture;
}

const elementOf = (fixture: ComponentFixture<NotificationBanner>): HTMLElement =>
    fixture.nativeElement as HTMLElement;

function pointer(type: string, clientX: number): Event {
    const event = new MouseEvent(type, { clientX, bubbles: true });
    return event;
}

describe('a notification banner', () => {
    it('shows the source, time, title and text', async () => {
        const fixture = await render(ACCEPTED);

        const text = elementOf(fixture).querySelector('.content')?.textContent;
        expect(text).toContain('Ubigo');
        expect(text).toContain('now');
        expect(text).toContain('Pizzeria Vesa accepted your order');
        expect(text).toContain('Ready in about 20 min.');
    });

    it('shows the app icon with the white logo', async () => {
        const fixture = await render(ACCEPTED);

        const logo = elementOf(fixture).querySelector('.app-icon app-logo');
        expect(logo).not.toBeNull();
        expect(elementOf(fixture).classList).not.toContain('is-error');
    });

    it('turns red for bad news', async () => {
        const fixture = await render({ ...ACCEPTED, tone: BannerTone.Error });

        expect(elementOf(fixture).classList).toContain('is-error');
        const icon = elementOf(fixture).querySelector('.app-icon app-icon');
        expect(icon).not.toBeNull();
    });

    it('opens what it is about when tapped', async () => {
        const fixture = await render(ACCEPTED);
        let opened = 0;
        fixture.componentInstance.opened.subscribe(() => (opened += 1));

        elementOf(fixture).querySelector<HTMLButtonElement>('.content')!.click();

        expect(opened).toBe(1);
    });

    it('is dismissed with its close button', async () => {
        const fixture = await render(ACCEPTED);
        let dismissed = 0;
        fixture.componentInstance.dismissed.subscribe(() => (dismissed += 1));
        const close = elementOf(fixture).querySelector<HTMLButtonElement>('.dismiss')!;

        close.click();

        const ariaLabel = close.getAttribute('aria-label');
        expect(ariaLabel).toBe('Dismiss notification');
        expect(dismissed).toBe(1);
    });

    it('is dismissed by a swipe sideways', async () => {
        const fixture = await render(ACCEPTED);
        let dismissed = 0;
        fixture.componentInstance.dismissed.subscribe(() => (dismissed += 1));
        const down = pointer('pointerdown', 200);
        const up = pointer('pointerup', 300);

        elementOf(fixture).dispatchEvent(down);
        elementOf(fixture).dispatchEvent(up);

        expect(dismissed).toBe(1);
    });

    it('stays after a short drag', async () => {
        const fixture = await render(ACCEPTED);
        let dismissed = 0;
        fixture.componentInstance.dismissed.subscribe(() => (dismissed += 1));
        const down = pointer('pointerdown', 200);
        const up = pointer('pointerup', 220);

        elementOf(fixture).dispatchEvent(down);
        elementOf(fixture).dispatchEvent(up);

        expect(dismissed).toBe(0);
    });

    it('ignores a pointer lifted without being pressed on it', async () => {
        const fixture = await render(ACCEPTED);
        let dismissed = 0;
        fixture.componentInstance.dismissed.subscribe(() => (dismissed += 1));
        const up = pointer('pointerup', 300);

        elementOf(fixture).dispatchEvent(up);

        expect(dismissed).toBe(0);
    });
});
