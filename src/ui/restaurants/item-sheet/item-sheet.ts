import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
    output,
    signal,
} from '@angular/core';

import type { MenuItem } from '../../../domain/restaurants/menu-item';
import type { OptionId } from '../../../domain/restaurants/option-id';
import { toOptionId } from '../../../domain/restaurants/option-id';
import { Button } from '../../system/components/button/button';
import { ButtonWidth } from '../../system/components/button/button-look';
import { FoodArt } from '../../system/components/food-art/food-art';
import { OptionSelector } from '../../system/components/option-selector/option-selector';
import { QuantityStepper } from '../../system/components/quantity-stepper/quantity-stepper';
import { Sheet } from '../../system/components/sheet/sheet';
import { TEXT } from '../../system/text/text';
import { itemSheetView, toggleOption } from '../item-sheet-view';
import type { IItemSheetView } from '../item-sheet-view';

/**
 * An item's details in a sheet (REQ-MENU-4 to REQ-MENU-6): its picture, name, description and
 * price, its sizes, options and add-ons with their limits, and the price of one as they are
 * chosen. The quantity and "Add to cart" are shown but do nothing until the cart comes in I03.
 */
@Component({
    selector: 'app-item-sheet',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Button, FoodArt, OptionSelector, QuantityStepper, Sheet],
    templateUrl: './item-sheet.html',
    styleUrl: './item-sheet.css',
})
export class ItemSheet {
    private readonly chosen = signal<readonly OptionId[]>([]);
    protected readonly text = TEXT.restaurants.item;
    protected readonly split = ButtonWidth.Split;
    protected readonly view = computed((): IItemSheetView => {
        const item = this.item();
        const chosen = this.chosen();
        return itemSheetView(item, chosen);
    });
    readonly item = input.required<MenuItem>();
    /** The picture's key. */
    readonly art = input.required<string>();
    readonly closed = output();

    protected toggle(optionId: string): void {
        const item = this.item();
        const id = toOptionId(optionId);
        this.chosen.update((chosen) => toggleOption(item, chosen, id));
    }
}
