import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TEXT } from '../../text/text';
import { cartBarView } from './cart-bar-view';
import type { ICartBar, ICartBarView } from './cart-bar-view';

/**
 * The fixed green bar with the item count, "View cart" and the items subtotal, leading to the
 * cart. Phone only: from 600 px the restaurant page shows the order panel instead.
 */
@Component({
    selector: 'app-cart-bar',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterLink],
    templateUrl: './cart-bar.html',
    styleUrl: './cart-bar.css',
})
export class CartBar {
    protected readonly text = TEXT.cartBar;
    protected readonly view = computed((): ICartBarView => {
        const cart = this.cart();
        return cartBarView(cart);
    });
    readonly cart = input.required<ICartBar>();
    readonly link = input('/cart');
}
