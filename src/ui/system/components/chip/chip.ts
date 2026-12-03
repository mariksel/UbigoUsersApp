import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * A pill filter, on a native button that says whether it is pressed. Selected chips are dark;
 * the chip is 36 px tall with a 48 px hit area.
 */
@Component({
    selector: 'button[appChip]',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '<ng-content />',
    styleUrl: './chip.css',
    host: { '[class.is-selected]': 'isSelected()', '[attr.aria-pressed]': 'isSelected()' },
})
export class Chip {
    readonly isSelected = input(false);
}
