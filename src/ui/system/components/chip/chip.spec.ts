import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { Chip } from './chip';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Chip],
    template: `<button appChip type="button" [isSelected]="isSelected()">
        {{ 'Open now' }}
    </button>`,
})
class Host {
    readonly isSelected = signal(false);
}

describe('a chip', () => {
    it('is a button that is not pressed', async () => {
        const fixture = TestBed.createComponent(Host);

        await fixture.whenStable();

        const chip = (fixture.nativeElement as HTMLElement).querySelector('button')!;
        const ariaPressed = chip.getAttribute('aria-pressed');
        expect(ariaPressed).toBe('false');
        expect(chip.classList).not.toContain('is-selected');
    });

    it('says when it is selected', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.isSelected.set(true);

        await fixture.whenStable();

        const chip = (fixture.nativeElement as HTMLElement).querySelector('button')!;
        const ariaPressed = chip.getAttribute('aria-pressed');
        expect(ariaPressed).toBe('true');
        expect(chip.classList).toContain('is-selected');
    });
});
