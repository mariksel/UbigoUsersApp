import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    input,
    signal,
} from '@angular/core';
import type { OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';

import { CartStore } from '../../../application-core/cart/cart-store';
import { RestaurantsApi } from '../../../application-core/restaurants/restaurants-api';
import type { Cart } from '../../../domain/cart/cart';
import type { Money } from '../../../domain/system/money/numbers';
import { Button } from '../../system/components/button/button';
import {
    ButtonVariant,
    ButtonWidth,
    IconButtonLook,
} from '../../system/components/button/button-look';
import { IconButton } from '../../system/components/button/icon-button';
import { Icon } from '../../system/components/icon/icon';
import { IconName, IconSize } from '../../system/components/icon/icon-shapes';
import { QuantityStepper } from '../../system/components/quantity-stepper/quantity-stepper';
import { TextField } from '../../system/components/text-field/text-field';
import type { ICurrentDeliveryPlace } from '../../restaurants/delivery-place';
import { TEXT } from '../../system/text/text';
import { cartView, deliveryFeeOf } from '../cart-view';
import type { ICartView } from '../cart-view';

/**
 * The cart, at `/cart` (docs/design/modules/cart.md): the cart kept on the device, its lines with
 * their options and quantities, the note, and the items subtotal, the delivery fee to the current
 * address and the total (FND-39). Read-only until I03: the steppers, the note and the checkout
 * button are shown but do nothing yet (FND-50).
 */
@Component({
    selector: 'app-cart-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Button, Icon, IconButton, QuantityStepper, RouterLink, TextField],
    templateUrl: './cart-page.html',
    styleUrls: ['../../system/components/flow-page.css', './cart-page.css'],
})
export class CartPage implements OnInit {
    private readonly cartStore = inject(CartStore);
    private readonly restaurants = inject(RestaurantsApi);
    private readonly cart = signal<Cart | null | undefined>(undefined);
    private readonly fee = signal<Money | null>(null);
    protected readonly text = TEXT.cart;
    protected readonly homeLink = '/';
    protected readonly back = IconName.Back;
    protected readonly plus = IconName.Plus;
    protected readonly cash = IconName.Cash;
    protected readonly small = IconSize.Small;
    protected readonly extraSmall = IconSize.ExtraSmall;
    protected readonly muted = IconButtonLook.Muted;
    protected readonly textButton = ButtonVariant.Text;
    protected readonly split = ButtonWidth.Split;
    protected readonly isLoading = computed(() => this.cart() === undefined);
    protected readonly view = computed((): ICartView | null => {
        const cart = this.cart();
        if (cart === undefined || cart === null || cart.isEmpty()) {
            return null;
        }
        const fee = this.fee();
        return cartView(cart, fee);
    });
    /** Where the order goes, as the shell resolves it for the route; null when not known. */
    readonly place = input<ICurrentDeliveryPlace | null>(null);

    ngOnInit(): void {
        void this.load();
    }

    private async load(): Promise<void> {
        const cart = await this.cartStore.load();
        this.cart.set(cart ?? null);
        const place = this.place();
        if (cart === undefined || cart.isEmpty() || place === null) {
            return;
        }
        const page = await this.restaurants.restaurant(cart.restaurantId, place.place);
        const fee = deliveryFeeOf(page);
        this.fee.set(fee);
    }
}
