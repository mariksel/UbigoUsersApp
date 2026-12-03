import { ChangeDetectionStrategy, Component } from '@angular/core';

import { PlaceholderPage } from '../../shell/placeholder-page/placeholder-page';
import { TEXT } from '../../system/text/text';

/** Search for restaurants and dishes. Built in I03; until then it shows its title. */
@Component({
    selector: 'app-search-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PlaceholderPage],
    template: '<app-placeholder-page [heading]="heading" />',
})
export class SearchPage {
    protected readonly heading = TEXT.pages.search;
}
