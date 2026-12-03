import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { SearchField } from './search-field';

describe('the search field', () => {
    it('is a search box named from the catalogue', async () => {
        const fixture = TestBed.createComponent(SearchField);

        await fixture.whenStable();

        const input = (fixture.nativeElement as HTMLElement).querySelector('input')!;
        expect(input.type).toBe('search');
        const ariaLabel = input.getAttribute('aria-label');
        expect(ariaLabel).toBe('Search restaurants or dishes');
        expect(input.placeholder).toBe('Search restaurants or dishes');
    });

    it('reports what is typed', async () => {
        const fixture = TestBed.createComponent(SearchField);
        fixture.componentRef.setInput('value', 'piz');
        await fixture.whenStable();
        const typed: string[] = [];
        fixture.componentInstance.valueChange.subscribe((value) => typed.push(value));
        const input = (fixture.nativeElement as HTMLElement).querySelector('input')!;

        input.value = 'pizza';
        const typing = new Event('input');
        input.dispatchEvent(typing);

        expect(typed).toEqual(['pizza']);
    });
});
