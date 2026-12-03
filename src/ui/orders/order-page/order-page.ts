import { ChangeDetectionStrategy, Component } from '@angular/core';

import { PlaceholderPage } from '../../shell/placeholder-page/placeholder-page';
import { TEXT } from '../../system/text/text';

/**
 * An order: tracking while in progress, the receipt and rating after. Built in I03; until then it
 * shows its title.
 */
@Component({
    selector: 'app-order-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PlaceholderPage],
    template: '<app-placeholder-page [heading]="heading" />',
})
export class OrderPage {
    protected readonly heading = TEXT.pages.order;
}
