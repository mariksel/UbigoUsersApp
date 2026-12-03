import { ChangeDetectionStrategy, Component } from '@angular/core';

import { PlaceholderPage } from '../../shell/placeholder-page/placeholder-page';
import { TEXT } from '../../system/text/text';

/** Home: discovery for the current address. Built in I03; until then it shows its title. */
@Component({
    selector: 'app-home-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PlaceholderPage],
    template: '<app-placeholder-page [heading]="heading" />',
})
export class HomePage {
    protected readonly heading = TEXT.pages.home;
}
