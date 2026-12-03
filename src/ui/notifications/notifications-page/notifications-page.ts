import { ChangeDetectionStrategy, Component } from '@angular/core';

import { PlaceholderPage } from '../../shell/placeholder-page/placeholder-page';
import { TEXT } from '../../system/text/text';

/**
 * The notifications list, opened from the bell (FND-40). Built in I03; until then it shows its
 * title.
 */
@Component({
    selector: 'app-notifications-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PlaceholderPage],
    template: '<app-placeholder-page [heading]="heading" />',
})
export class NotificationsPage {
    protected readonly heading = TEXT.pages.notifications;
}
