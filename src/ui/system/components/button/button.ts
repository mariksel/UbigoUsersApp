import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { ButtonVariant, ButtonWidth } from './button-look';

/**
 * The design system's button, on a native button or link so it keeps their keyboard use and
 * role: 48 px tall, primary green by default. Its content is its label, and a price can sit at
 * the right end of a split button.
 */
@Component({
    selector: 'button[appButton], a[appButton]',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '<ng-content />',
    styleUrl: './button.css',
    host: {
        '[class]': '"variant-" + variant() + " width-" + width()',
        '[class.is-small]': 'isSmall()',
    },
})
export class Button {
    readonly variant = input<ButtonVariant>(ButtonVariant.Primary);
    readonly width = input<ButtonWidth>(ButtonWidth.Auto);
    /** 36 px tall, for secondary actions inside a row; its hit area stays 48 px. */
    readonly isSmall = input(false);
}
