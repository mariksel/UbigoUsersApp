import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';

import { CartBar } from './cart-bar';

describe('the cart bar', () => {
    it('leads to the cart with the count and subtotal', async () => {
        TestBed.configureTestingModule({ providers: [provideRouter([])] });
        const fixture = TestBed.createComponent(CartBar);
        fixture.componentRef.setInput('cart', {
            restaurant: 'Pizzeria Vesa',
            itemCount: 3,
            subtotalLek: 3250,
        });

        await fixture.whenStable();

        const link = (fixture.nativeElement as HTMLElement).querySelector('a')!;
        const href = link.getAttribute('href');
        expect(href).toBe('/cart');
        expect(link.textContent).toContain('3');
        expect(link.textContent).toContain('View cart');
        expect(link.textContent).toContain('3,250 ALL');
        const ariaLabel = link.getAttribute('aria-label');
        expect(ariaLabel).toBe('View cart: 3 items from Pizzeria Vesa, 3,250 ALL');
    });
});
