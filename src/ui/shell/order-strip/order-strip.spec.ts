import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';

import { OrderStrip } from './order-strip';

describe('the order-in-progress strip', () => {
    it('shows the status and leads to the order', async () => {
        TestBed.configureTestingModule({ providers: [provideRouter([])] });
        const fixture = TestBed.createComponent(OrderStrip);
        fixture.componentRef.setInput('order', { status: 'Preparing', link: '/orders/UB-4821' });

        await fixture.whenStable();

        const link = (fixture.nativeElement as HTMLElement).querySelector('a')!;
        const href = link.getAttribute('href');
        expect(href).toBe('/orders/UB-4821');
        expect(link.textContent).toContain('Order in progress');
        expect(link.textContent).toContain('Preparing');
    });
});
