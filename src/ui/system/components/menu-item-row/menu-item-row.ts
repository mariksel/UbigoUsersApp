import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { Icon } from '../icon/icon';
import { IconName, IconSize } from '../icon/icon-shapes';
import { menuItemView } from './menu-item-view';
import type { IMenuItem, IMenuItemView } from './menu-item-view';

/**
 * A dish on the menu: name, a two-line description, price, and a square image with an add button.
 * A green badge shows how many are in the cart. The image is the row's content.
 */
@Component({
    selector: 'app-menu-item-row',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Icon],
    templateUrl: './menu-item-row.html',
    styleUrl: './menu-item-row.css',
})
export class MenuItemRow {
    protected readonly plus = IconName.Plus;
    protected readonly iconSize = IconSize.Small;
    protected readonly view = computed((): IMenuItemView => {
        const item = this.item();
        return menuItemView(item);
    });
    readonly item = input.required<IMenuItem>();
    readonly added = output();
}
