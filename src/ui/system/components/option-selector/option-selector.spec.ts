import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { OptionChoice } from './option-group-view';
import type { IOptionGroup } from './option-group-view';
import { OptionSelector } from './option-selector';

const SIZE: IOptionGroup = Object.freeze({
    id: 'size',
    title: 'Size',
    choice: OptionChoice.One,
    maxChoices: 1,
    isRequired: true,
    options: [
        { id: 'small', label: 'Small · 26 cm', extraPriceLek: 0, isSelected: false },
        { id: 'medium', label: 'Medium · 30 cm', extraPriceLek: 200, isSelected: true },
    ],
});

const EXTRAS: IOptionGroup = Object.freeze({
    id: 'extras',
    title: 'Extras',
    choice: OptionChoice.UpTo,
    maxChoices: 1,
    isRequired: false,
    options: [
        { id: 'mozzarella', label: 'Extra mozzarella', extraPriceLek: 150, isSelected: true },
        { id: 'olives', label: 'Olives', extraPriceLek: 100, isSelected: false },
    ],
});

async function render(group: IOptionGroup): Promise<ComponentFixture<OptionSelector>> {
    const fixture = TestBed.createComponent(OptionSelector);
    fixture.componentRef.setInput('group', group);
    await fixture.whenStable();
    return fixture;
}

const inputsOf = (fixture: ComponentFixture<OptionSelector>): HTMLInputElement[] => [
    ...(fixture.nativeElement as HTMLElement).querySelectorAll('input'),
];

describe('an option selector', () => {
    it('is a group named by its title, hint and badge', async () => {
        const fixture = await render(SIZE);

        const legend = (fixture.nativeElement as HTMLElement).querySelector('legend')!;
        expect(legend.textContent).toContain('Size');
        expect(legend.textContent).toContain('Choose 1');
        expect(legend.textContent).toContain('Required');
    });

    it('offers radio buttons to choose one, showing the choice', async () => {
        const fixture = await render(SIZE);

        const inputs = inputsOf(fixture);
        const typeList = inputs.map((input) => input.type);
        expect(typeList).toEqual(['radio', 'radio']);
        const checkedList = inputs.map((input) => input.checked);
        expect(checkedList).toEqual([false, true]);
        const nameList = inputs.map((input) => input.name);
        expect(nameList).toEqual(['size', 'size']);
    });

    it('labels each option with its extra price', async () => {
        const fixture = await render(SIZE);

        const labels = [...(fixture.nativeElement as HTMLElement).querySelectorAll('label')];
        expect(labels[1]!.textContent).toContain('Medium · 30 cm');
        expect(labels[1]!.textContent).toContain('+200 ALL');
    });

    it('offers checkboxes to choose up to a number, closing the rest when full', async () => {
        const fixture = await render(EXTRAS);

        const inputs = inputsOf(fixture);
        const typeList = inputs.map((input) => input.type);
        expect(typeList).toEqual(['checkbox', 'checkbox']);
        const disabledList = inputs.map((input) => input.disabled);
        expect(disabledList).toEqual([false, true]);
    });

    it('reports the option toggled', async () => {
        const fixture = await render(SIZE);
        const toggled: string[] = [];
        fixture.componentInstance.toggled.subscribe((id) => toggled.push(id));

        inputsOf(fixture)[0]!.click();

        expect(toggled).toEqual(['small']);
    });
});
