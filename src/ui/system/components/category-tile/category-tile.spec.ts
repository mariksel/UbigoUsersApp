import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { CategoryTile } from './category-tile';

describe('a category tile', () => {
    it('is a button named by its label', async () => {
        const fixture = TestBed.createComponent(CategoryTile);
        fixture.componentRef.setInput('label', 'Pizza');

        await fixture.whenStable();

        const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
        const text = button.textContent.trim();
        expect(text).toBe('Pizza');
        const ariaPressed = button.getAttribute('aria-pressed');
        expect(ariaPressed).toBe('false');
    });

    it('says when it is the category chosen', async () => {
        const fixture = TestBed.createComponent(CategoryTile);
        fixture.componentRef.setInput('label', 'Pizza');
        fixture.componentRef.setInput('isSelected', true);

        await fixture.whenStable();

        const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
        const ariaPressed = button.getAttribute('aria-pressed');
        expect(ariaPressed).toBe('true');
        expect(button.classList).toContain('is-selected');
    });

    it('reports when it is chosen', async () => {
        const fixture = TestBed.createComponent(CategoryTile);
        fixture.componentRef.setInput('label', 'Pizza');
        await fixture.whenStable();
        let chosen = 0;
        fixture.componentInstance.chosen.subscribe(() => (chosen += 1));

        (fixture.nativeElement as HTMLElement).querySelector('button')!.click();

        expect(chosen).toBe(1);
    });
});
