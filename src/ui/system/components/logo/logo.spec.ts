import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { Logo } from './logo';
import { LogoTone } from './logo-art';

async function render(tone?: LogoTone): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(Logo);
    if (tone !== undefined) {
        fixture.componentRef.setInput('tone', tone);
    }
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
}

describe('the logo', () => {
    it('is an image named Ubigo', async () => {
        const element = await render();

        const svg = element.querySelector('svg');
        expect(svg?.getAttribute('role')).toBe('img');
        expect(svg?.getAttribute('aria-label')).toBe('Ubigo');
    });

    it('shows the full-colour logo through its artwork box', async () => {
        const element = await render();

        expect(element.querySelector('svg')?.getAttribute('viewBox')).toBe('624 297 1312 848');
        expect(element.querySelector('image')?.getAttribute('href')).toBe('/brand/ubigo-logo.svg');
    });

    it('shows the white logo for the brand green', async () => {
        const element = await render(LogoTone.White);

        expect(element.querySelector('image')?.getAttribute('href')).toBe(
            '/brand/ubigo-logo-white.svg',
        );
    });
});
