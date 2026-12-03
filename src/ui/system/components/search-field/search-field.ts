import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { TEXT } from '../../text/text';
import { Icon } from '../icon/icon';
import { IconName, IconSize } from '../icon/icon-shapes';

/** The filled pill with a search icon, on Home and the Search tab. */
@Component({
    selector: 'app-search-field',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Icon],
    templateUrl: './search-field.html',
    styleUrl: './search-field.css',
})
export class SearchField {
    protected readonly icon = IconName.Search;
    protected readonly iconSize = IconSize.Small;
    readonly value = input('');
    readonly label = input<string>(TEXT.search.label);
    readonly placeholder = input<string>(TEXT.search.placeholder);
    readonly valueChange = output<string>();
}
