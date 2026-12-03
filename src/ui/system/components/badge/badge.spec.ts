import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { Badge, BadgeTone } from './badge';

const TONES = Object.values(BadgeTone);

describe('a badge', () => {
    it('is neutral by default', async () => {
        const fixture = TestBed.createComponent(Badge);

        await fixture.whenStable();

        expect((fixture.nativeElement as HTMLElement).classList).toContain('tone-neutral');
    });

    it.each(TONES)('takes the %s colour', async (tone) => {
        const fixture = TestBed.createComponent(Badge);
        fixture.componentRef.setInput('tone', tone);

        await fixture.whenStable();

        expect((fixture.nativeElement as HTMLElement).classList).toContain(`tone-${tone}`);
    });
});
