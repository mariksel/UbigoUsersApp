import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';

import { DemoBadge } from './demo-badge';
import { demoBadgeText } from './demo-badge-text';

describe('demoBadgeText', () => {
    it('says "Demo" at real speed', () => {
        const text = demoBadgeText(1);

        expect(text).toBe('Demo');
    });

    it('adds the clock speed when it is not 1×', () => {
        const text = demoBadgeText(10);

        expect(text).toBe('Demo · 10×');
    });
});

describe('the demo badge', () => {
    it('leads to the demo controls', async () => {
        TestBed.configureTestingModule({ providers: [provideRouter([])] });
        const fixture = TestBed.createComponent(DemoBadge);
        fixture.componentRef.setInput('clockSpeed', 60);

        await fixture.whenStable();

        const link = (fixture.nativeElement as HTMLElement).querySelector('a')!;
        const href = link.getAttribute('href');
        expect(href).toBe('/demo');
        expect(link.textContent).toBe('Demo · 60×');
    });
});
