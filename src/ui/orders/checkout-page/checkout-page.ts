import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SessionStore } from '../../../application-core/account/session-store';
import { CurrentAddressStore } from '../../../application-core/addresses/current-address-store';
import { CartStore } from '../../../application-core/cart/cart-store';
import { orderItemsOf } from '../../../application-core/orders/cart-items';
import { OrdersApi } from '../../../application-core/orders/orders-api';
import { Button } from '../../system/components/button/button';
import { ButtonWidth, IconButtonLook } from '../../system/components/button/button-look';
import { IconButton } from '../../system/components/button/icon-button';
import { Icon } from '../../system/components/icon/icon';
import { IconName, IconSize } from '../../system/components/icon/icon-shapes';
import { TextField } from '../../system/components/text-field/text-field';
import { TEXT } from '../../system/text/text';
import { checkoutView } from '../checkout-view';
import type { ICheckoutState, ICheckoutView } from '../checkout-view';

/**
 * Checkout, at `/checkout` (docs/design/modules/orders.md): the current delivery address, the
 * delivery time and prices from the backend's quote, cash on delivery with the amount to pay with,
 * and the place-order button. Read-only until I03: the amount to pay with and the button are shown
 * but do nothing yet (FND-50).
 */
@Component({
    selector: 'app-checkout-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Button, Icon, IconButton, RouterLink, TextField],
    templateUrl: './checkout-page.html',
    styleUrls: ['../../system/components/flow-page.css', './checkout-page.css'],
})
export class CheckoutPage implements OnInit {
    private readonly cartStore = inject(CartStore);
    private readonly addresses = inject(CurrentAddressStore);
    private readonly sessions = inject(SessionStore);
    private readonly orders = inject(OrdersApi);
    /** What checkout has read; undefined while loading, null when the cart is empty. */
    private readonly state = signal<ICheckoutState | null | undefined>(undefined);
    protected readonly text = TEXT.checkout;
    protected readonly cartLink = '/cart';
    protected readonly homeLink = '/';
    protected readonly addressPickerLink = '/addresses/pick';
    protected readonly back = IconName.Back;
    protected readonly pin = IconName.Pin;
    protected readonly clock = IconName.Clock;
    protected readonly cash = IconName.Cash;
    protected readonly check = IconName.Check;
    protected readonly phone = IconName.Phone;
    protected readonly info = IconName.Info;
    protected readonly small = IconSize.Small;
    protected readonly extraSmall = IconSize.ExtraSmall;
    protected readonly muted = IconButtonLook.Muted;
    protected readonly split = ButtonWidth.Split;
    protected readonly isLoading = computed(() => this.state() === undefined);
    protected readonly view = computed((): ICheckoutView | null => {
        const state = this.state();
        return state === undefined || state === null ? null : checkoutView(state);
    });

    ngOnInit(): void {
        void this.load();
    }

    private async load(): Promise<void> {
        const cart = await this.cartStore.load();
        if (cart === undefined || cart.isEmpty()) {
            this.state.set(null);
            return;
        }
        const kept = await this.addresses.readDeviceAddresses();
        const session = await this.sessions.readSession();
        const address = kept.current?.address ?? null;
        const items = orderItemsOf(cart);
        const quote =
            address === null
                ? null
                : await this.orders.quote({
                      restaurantId: cart.restaurantId,
                      items,
                      deliveryAddress: address,
                  });
        this.state.set({ cart, address, quote, isSignedIn: session !== null });
    }
}
