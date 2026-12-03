import { ViewportScroller } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    inject,
    input,
    signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import type { IRestaurantPage } from '../../../application-core/restaurants/restaurant-page';
import { RestaurantsApi } from '../../../application-core/restaurants/restaurants-api';
import { Clock } from '../../../application-core/system/time/clock';
import type { MenuItem } from '../../../domain/restaurants/menu-item';
import { isWellFormedId } from '../../../domain/system/ids/branded-id';
import { toRestaurantId } from '../../../domain/system/ids/restaurant-id';
import { AppPath, linkTo } from '../../shell/paths';
import { IconButtonLook } from '../../system/components/button/button-look';
import { IconButton } from '../../system/components/button/icon-button';
import { FoodArt } from '../../system/components/food-art/food-art';
import { Icon } from '../../system/components/icon/icon';
import { IconName, IconSize } from '../../system/components/icon/icon-shapes';
import { MenuItemRow } from '../../system/components/menu-item-row/menu-item-row';
import { TEXT } from '../../system/text/text';
import type { ICurrentDeliveryPlace } from '../delivery-place';
import { ItemSheet } from '../item-sheet/item-sheet';
import { restaurantView } from '../restaurant-view';
import type { IDishRow, IRestaurantView } from '../restaurant-view';

/** The dish whose options the sheet shows, and its picture. */
interface IOpenItem {
    readonly item: MenuItem;
    readonly art: string;
}

/** Where loading the restaurant got to. */
const LoadState = {
    Loading: 'loading',
    Loaded: 'loaded',
    NotFound: 'not-found',
    Failed: 'failed',
} as const;

/** One of the values of {@link LoadState}. */
type LoadState = (typeof LoadState)[keyof typeof LoadState];

/**
 * A restaurant's page (REQ-MENU-1 to REQ-MENU-7): its picture, name, cuisine and neighbourhood,
 * whether it is open, its rating, delivery time and fee to the current address, and its menu by
 * category, with tabs that jump between them. A dish opens its options in the item sheet.
 */
@Component({
    selector: 'app-restaurant-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FoodArt, Icon, IconButton, ItemSheet, MenuItemRow, RouterLink],
    templateUrl: './restaurant-page.html',
    styleUrl: './restaurant-page.css',
})
export class RestaurantPage {
    private readonly restaurants = inject(RestaurantsApi);
    private readonly clock = inject(Clock);
    private readonly scroller = inject(ViewportScroller);
    private readonly page = signal<IRestaurantPage | undefined>(undefined);
    protected readonly text = TEXT.restaurants.restaurant;
    protected readonly title = TEXT.pages.restaurant;
    protected readonly icons = IconName;
    protected readonly smallIcon = IconSize.Small;
    protected readonly tinyIcon = IconSize.ExtraSmall;
    protected readonly floating = IconButtonLook.Floating;
    protected readonly home = linkTo(AppPath.Home);
    protected readonly states = LoadState;
    protected readonly state = signal<LoadState>(LoadState.Loading);
    protected readonly openItem = signal<IOpenItem | undefined>(undefined);
    protected readonly view = computed((): IRestaurantView | undefined => {
        const page = this.page();
        const now = this.clock.now();
        return page === undefined ? undefined : restaurantView(page, now);
    });
    /** The restaurant's ID, from the route. */
    readonly restaurantId = input('');
    /** The current address, resolved by the route; null before one is set. */
    readonly place = input<ICurrentDeliveryPlace | null>(null);

    constructor() {
        effect(() => {
            const restaurantId = this.restaurantId();
            const place = this.place();
            void this.load(restaurantId, place);
        });
    }

    protected jumpTo(anchor: string): void {
        this.scroller.scrollToAnchor(anchor);
    }

    protected open(dish: IDishRow): void {
        const page = this.page();
        const item = page?.menu.allItems().find((candidate) => candidate.id === dish.id);
        this.openItem.set(item === undefined ? undefined : { item, art: dish.art });
    }

    protected closeItem(): void {
        this.openItem.set(undefined);
    }

    private async load(
        restaurantId: string,
        current: ICurrentDeliveryPlace | null,
    ): Promise<void> {
        if (!isWellFormedId(restaurantId)) {
            this.state.set(LoadState.NotFound);
            return;
        }
        const id = toRestaurantId(restaurantId);
        const place = current === null ? null : current.place;
        const result = await this.restaurants.restaurant(id, place);
        if (result.isOk) {
            this.page.set(result.value);
            this.state.set(LoadState.Loaded);
            return;
        }
        this.state.set(
            result.code === 'restaurant.notFound' ? LoadState.NotFound : LoadState.Failed,
        );
    }
}
