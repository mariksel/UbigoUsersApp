import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    input,
    signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { RestaurantsApi } from '../../../application-core/restaurants/restaurants-api';
import type { ISearchResults } from '../../../application-core/restaurants/search-results';
import { Clock } from '../../../application-core/system/time/clock';
import { FoodArt } from '../../system/components/food-art/food-art';
import { RestaurantCard } from '../../system/components/restaurant-card/restaurant-card';
import { SearchField } from '../../system/components/search-field/search-field';
import { TEXT } from '../../system/text/text';
import type { ICurrentDeliveryPlace } from '../delivery-place';
import { searchView } from '../search-view';
import type { ISearchView } from '../search-view';

/** A search and what the backend found for it. */
interface ISearch {
    readonly text: string;
    readonly results: ISearchResults;
}

/**
 * Search (REQ-DISC-3): restaurants and dishes that deliver to the current address and match the
 * text typed, restaurants first, each leading to its restaurant's page.
 */
@Component({
    selector: 'app-search-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FoodArt, RestaurantCard, RouterLink, SearchField],
    templateUrl: './search-page.html',
    styleUrl: './search-page.css',
})
export class SearchPage {
    private readonly restaurants = inject(RestaurantsApi);
    private readonly clock = inject(Clock);
    private readonly found = signal<ISearch | undefined>(undefined);
    protected readonly text = TEXT.restaurants.search;
    protected readonly typed = signal('');
    protected readonly hasFailed = signal(false);
    protected readonly view = computed((): ISearchView | undefined => {
        const found = this.found();
        const now = this.clock.now();
        return found === undefined ? undefined : searchView(found.results, found.text, now);
    });
    /** The current address, resolved by the route; null before one is set. */
    readonly place = input<ICurrentDeliveryPlace | null>(null);

    protected async search(text: string): Promise<void> {
        this.typed.set(text);
        const current = this.place();
        if (current === null || text.trim() === '') {
            this.found.set(undefined);
            return;
        }
        const result = await this.restaurants.search(current.place, text);
        if (this.typed() !== text) {
            return;
        }
        this.hasFailed.set(!result.isOk);
        this.found.set(result.isOk ? { text, results: result.value } : undefined);
    }
}
