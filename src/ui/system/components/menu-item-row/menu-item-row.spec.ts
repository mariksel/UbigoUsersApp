import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { MenuItemRow } from './menu-item-row';
import type { IMenuItem } from './menu-item-view';

const PEPPERONI: IMenuItem = Object.freeze({
    name: 'Pepperoni pizza',
    description: 'Tomato sauce, mozzarella, spicy pepperoni and oregano.',
    priceLek: 950,
    countInCart: 2,
});

async function render(item: IMenuItem): Promise<ComponentFixture<MenuItemRow>> {
    const fixture = TestBed.createComponent(MenuItemRow);
    fixture.componentRef.setInput('item', item);
    await fixture.whenStable();
    return fixture;
}

describe('a menu item row', () => {
    it('shows the name, description and price', async () => {
        const fixture = await render(PEPPERONI);

        const text = (fixture.nativeElement as HTMLElement).textContent;
        expect(text).toContain('Pepperoni pizza');
        expect(text).toContain('Tomato sauce, mozzarella');
        expect(text).toContain('950 ALL');
    });

    it('shows how many are in the cart, and says it to screen readers', async () => {
        const fixture = await render(PEPPERONI);

        const element = fixture.nativeElement as HTMLElement;
        expect(element.querySelector('.in-cart')?.textContent).toBe('2');
        expect(element.querySelector('.visually-hidden')?.textContent).toBe('2 in cart');
    });

    it('shows no count when none is in the cart', async () => {
        const fixture = await render({ ...PEPPERONI, countInCart: 0 });

        const inCart = (fixture.nativeElement as HTMLElement).querySelector('.in-cart');
        expect(inCart).toBeNull();
    });

    it('has an add button named after the dish', async () => {
        const fixture = await render(PEPPERONI);
        let added = 0;
        fixture.componentInstance.added.subscribe(() => (added += 1));
        const add = (fixture.nativeElement as HTMLElement).querySelector('button')!;

        add.click();

        const ariaLabel = add.getAttribute('aria-label');
        expect(ariaLabel).toBe('Add Pepperoni pizza');
        expect(added).toBe(1);
    });
});
