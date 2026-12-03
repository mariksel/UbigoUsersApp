import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { PEPPERONI, testItem } from '../../../domain/restaurants/menu.testing';
import type { MenuItem } from '../../../domain/restaurants/menu-item';
import { ItemSheet } from './item-sheet';

async function render(item: MenuItem = PEPPERONI): Promise<ComponentFixture<ItemSheet>> {
    const fixture = TestBed.createComponent(ItemSheet);
    fixture.componentRef.setInput('item', item);
    fixture.componentRef.setInput('art', 'pizza');
    await fixture.whenStable();
    return fixture;
}

describe('the item sheet', () => {
    it('updates the price as options are chosen', async () => {
        const fixture = await render();
        const element = fixture.nativeElement as HTMLElement;
        const inputs = element.querySelectorAll<HTMLInputElement>('app-option-selector input');

        const change = new Event('change');
        inputs[1]!.dispatchEvent(change);
        inputs[3]!.dispatchEvent(change);
        await fixture.whenStable();
        const add = element.querySelector<HTMLButtonElement>('button.add')!;

        expect(add.textContent).toContain('1,300 ALL');
        expect(add.disabled).toBe(true);
    });

    it('says when the item is unavailable', async () => {
        const item = testItem('lemonade', 250, [], false);

        const fixture = await render(item);
        const element = fixture.nativeElement as HTMLElement;

        expect(element.textContent).toContain('This item is unavailable right now.');
    });

    it('closes when asked', async () => {
        const fixture = await render();
        const element = fixture.nativeElement as HTMLElement;
        let isClosed = false;
        fixture.componentInstance.closed.subscribe(() => {
            isClosed = true;
        });

        element.querySelector<HTMLButtonElement>('.close')!.click();

        expect(isClosed).toBe(true);
    });
});
