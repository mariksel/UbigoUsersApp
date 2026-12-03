import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { Badge } from '../badge/badge';
import { optionGroupView } from './option-group-view';
import type { IOptionGroup, IOptionGroupView } from './option-group-view';

/**
 * A group of an item's options: radio rows to choose one, or checkbox rows to choose up to a
 * number, with the extra price of each and a "Required" or "Optional" badge. It reports the
 * option toggled; the screen decides what is chosen.
 */
@Component({
    selector: 'app-option-selector',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Badge],
    templateUrl: './option-selector.html',
    styleUrl: './option-selector.css',
})
export class OptionSelector {
    protected readonly view = computed((): IOptionGroupView => {
        const group = this.group();
        return optionGroupView(group);
    });
    readonly group = input.required<IOptionGroup>();
    /** The id of the option chosen or unchosen. */
    readonly toggled = output<string>();
}
