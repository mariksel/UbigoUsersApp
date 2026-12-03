import { formatLek } from '../../text/format';
import { TEXT } from '../../text/text';

/** What a menu item row shows, as plain data from the menu. */
export interface IMenuItem {
    readonly name: string;
    readonly description: string;
    /** The price, in whole lek. */
    readonly priceLek: number;
    /** How many are in the cart already; 0 shows no count. */
    readonly countInCart: number;
}

/** The row's words: the price, the add button's name, and the count read out. */
export interface IMenuItemView {
    readonly price: string;
    readonly addLabel: string;
    readonly hasCount: boolean;
    readonly countLabel: string;
}

/** The words a menu item row shows for its item. */
export const menuItemView = (item: IMenuItem): IMenuItemView => ({
    price: formatLek(item.priceLek),
    addLabel: TEXT.menuItem.add(item.name),
    hasCount: item.countInCart > 0,
    countLabel: TEXT.menuItem.inCart(item.countInCart),
});
