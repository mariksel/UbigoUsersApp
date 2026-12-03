import { ChangeDetectionStrategy, Component } from '@angular/core';

import { PlaceholderPage } from '../../shell/placeholder-page/placeholder-page';
import { TEXT } from '../../system/text/text';

/** A restaurant and its menu. Built in I03; until then it shows its title. */
@Component({
    selector: 'app-restaurant-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PlaceholderPage],
    template: '<app-placeholder-page [heading]="heading" />',
})
export class RestaurantPage {
    protected readonly heading = TEXT.pages.restaurant;
}
