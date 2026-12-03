import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Badge, BadgeTone } from '../badge/badge';
import { Icon } from '../icon/icon';
import { IconName, IconSize } from '../icon/icon-shapes';
import { Rating } from '../rating/rating';
import { restaurantCardView } from './restaurant-card-view';
import type { IRestaurantCard, IRestaurantCardView } from './restaurant-card-view';

/**
 * A restaurant in a list: its image with the delivery time, name, rating, cuisine and delivery
 * fee, leading to its page. A closed one has a greyed image, a "Closed" badge, and its next
 * opening time. The image is the card's content, 16:9.
 */
@Component({
    selector: 'app-restaurant-card',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Badge, Icon, Rating, RouterLink],
    templateUrl: './restaurant-card.html',
    styleUrl: './restaurant-card.css',
    host: { '[class.is-compact]': 'isCompact()' },
})
export class RestaurantCard {
    protected readonly icons = IconName;
    protected readonly iconSize = IconSize.ExtraSmall;
    protected readonly surface = BadgeTone.Surface;
    protected readonly view = computed((): IRestaurantCardView => {
        const restaurant = this.restaurant();
        return restaurantCardView(restaurant);
    });
    readonly restaurant = input.required<IRestaurantCard>();
    /** 240 px wide, for a row that scrolls sideways. */
    readonly isCompact = input(false);
}
