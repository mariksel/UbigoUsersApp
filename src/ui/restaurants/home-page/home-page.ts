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

import type { IDiscovery } from '../../../application-core/restaurants/discovery';
import { RestaurantsApi } from '../../../application-core/restaurants/restaurants-api';
import { Clock } from '../../../application-core/system/time/clock';
import type { Cuisine } from '../../../domain/restaurants/cuisine';
import { AppPath, linkTo } from '../../shell/paths';
import { Button } from '../../system/components/button/button';
import { ButtonVariant, IconButtonLook } from '../../system/components/button/button-look';
import { IconButton } from '../../system/components/button/icon-button';
import { CategoryTile } from '../../system/components/category-tile/category-tile';
import { FoodArt } from '../../system/components/food-art/food-art';
import { Icon } from '../../system/components/icon/icon';
import { IconName, IconSize } from '../../system/components/icon/icon-shapes';
import { Logo } from '../../system/components/logo/logo';
import { RestaurantCard } from '../../system/components/restaurant-card/restaurant-card';
import { TEXT } from '../../system/text/text';
import type { ICurrentDeliveryPlace } from '../delivery-place';
import { addressHeader, homeView } from '../home-view';
import type { IAddressHeader, IHomeView } from '../home-view';

/**
 * Home (REQ-DISC-1 to REQ-DISC-6): the current address, which opens the address picker; the bell,
 * which opens the notifications; the search; the food categories, which filter the list; and the
 * restaurants that deliver to the address, quickest first in a row, then all of them.
 */
@Component({
    selector: 'app-home-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Button, CategoryTile, FoodArt, Icon, IconButton, Logo, RestaurantCard, RouterLink],
    templateUrl: './home-page.html',
    styleUrl: './home-page.css',
})
export class HomePage {
    private readonly restaurants = inject(RestaurantsApi);
    private readonly clock = inject(Clock);
    private readonly discovery = signal<IDiscovery | undefined>(undefined);
    protected readonly text = TEXT.restaurants.home;
    protected readonly title = TEXT.pages.home;
    protected readonly icons = IconName;
    protected readonly smallIcon = IconSize.Small;
    protected readonly outline = ButtonVariant.Outline;
    protected readonly muted = IconButtonLook.Muted;
    protected readonly searchText = TEXT.search.placeholder;
    protected readonly links = {
        addressPicker: linkTo(AppPath.AddressPicker),
        notifications: linkTo(AppPath.Notifications),
        search: linkTo(AppPath.Search),
    };
    protected readonly category = signal<Cuisine | null>(null);
    protected readonly hasFailed = signal(false);
    protected readonly view = computed((): IHomeView | undefined => {
        const discovery = this.discovery();
        const category = this.category();
        const now = this.clock.now();
        return discovery === undefined ? undefined : homeView(discovery, category, now);
    });
    protected readonly header = computed((): IAddressHeader => {
        const place = this.place();
        return addressHeader(place);
    });
    /** The current address, resolved by the route; null before one is set. */
    readonly place = input<ICurrentDeliveryPlace | null>(null);

    constructor() {
        effect(() => {
            const place = this.place();
            const category = this.category();
            void this.discover(place, category);
        });
    }

    protected chooseCategory(category: Cuisine | null): void {
        this.category.set(category);
    }

    protected retry(): void {
        const place = this.place();
        const category = this.category();
        void this.discover(place, category);
    }

    private async discover(
        current: ICurrentDeliveryPlace | null,
        category: Cuisine | null,
    ): Promise<void> {
        if (current === null) {
            return;
        }
        this.hasFailed.set(false);
        const result = await this.restaurants.discover(current.place, category);
        if (result.isOk) {
            this.discovery.set(result.value);
            return;
        }
        this.hasFailed.set(true);
    }
}
