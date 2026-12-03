import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { Icon } from '../icon/icon';
import { IconName, IconSize } from '../icon/icon-shapes';
import { ratingView } from './rating-view';
import type { IRatingView } from './rating-view';

/** A star in the rating colour and the score, read out as "Rated 4.7 out of 5". */
@Component({
    selector: 'app-rating',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Icon],
    templateUrl: './rating.html',
    styleUrl: './rating.css',
})
export class Rating {
    protected readonly star = IconName.Star;
    protected readonly iconSize = IconSize.ExtraSmall;
    protected readonly view = computed((): IRatingView => {
        const score = this.score();
        return ratingView(score);
    });
    readonly score = input.required<number | null>();
}
