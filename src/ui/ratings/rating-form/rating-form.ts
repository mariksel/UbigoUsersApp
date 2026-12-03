import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    input,
    resource,
} from '@angular/core';

import { RatingsApi } from '../../../application-core/ratings/ratings-api';
import type { Rating } from '../../../domain/ratings/rating';
import type { OrderId } from '../../../domain/system/ids/order-id';
import { Button } from '../../system/components/button/button';
import { ButtonWidth } from '../../system/components/button/button-look';
import { Icon } from '../../system/components/icon/icon';
import { IconName } from '../../system/components/icon/icon-shapes';
import { TextField } from '../../system/components/text-field/text-field';
import { TEXT } from '../../system/text/text';
import type { IRatingFormView } from '../rating-form-view';
import { ratingFormView } from '../rating-form-view';

/**
 * The rating of a delivered order (docs/design/modules/ratings.md): 1 to 5 stars for the food and
 * the delivery and an optional comment, or the rating already given. The stars and the send
 * button are shown but do nothing until I03 (FND-50).
 */
@Component({
    selector: 'app-rating-form',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Button, Icon, TextField],
    templateUrl: './rating-form.html',
    styleUrl: './rating-form.css',
})
export class RatingForm {
    private readonly ratings = inject(RatingsApi);
    private readonly given = resource({
        params: () => this.orderId(),
        loader: ({ params }) => this.ratings.ratingOf(params),
    });
    protected readonly text = TEXT.orderScreens.rating;
    protected readonly star = IconName.Star;
    protected readonly block = ButtonWidth.Block;
    protected readonly view = computed((): IRatingFormView | undefined => {
        const read = this.given.hasValue() ? this.given.value() : undefined;
        if (read?.isOk !== true) {
            return undefined;
        }
        const rating: Rating | undefined = read.value;
        return ratingFormView(rating);
    });
    /** The delivered order rated. */
    readonly orderId = input.required<OrderId>();
}
