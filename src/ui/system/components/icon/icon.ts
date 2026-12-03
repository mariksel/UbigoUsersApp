import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { ICON_SHAPES, IconSize } from './icon-shapes';
import type { IconName, IIconShape } from './icon-shapes';

/**
 * One of the app's icons, decorative: whatever holds it gives the accessible name. It takes the
 * colour of the text around it.
 */
@Component({
    selector: 'app-icon',
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './icon.html',
    styleUrl: './icon.css',
    host: { '[class]': 'size()' },
})
export class Icon {
    protected readonly shape = computed((): IIconShape => ICON_SHAPES[this.name()]);
    readonly name = input.required<IconName>();
    /** 24 px by default; smaller where the mockups draw it so. */
    readonly size = input<IconSize>(IconSize.Medium);
}
