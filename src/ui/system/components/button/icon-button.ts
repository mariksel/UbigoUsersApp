import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { IconButtonLook } from './button-look';

/**
 * A round button holding only an icon, such as back, close or the bell. It is drawn 40 px wide
 * with a 48 px hit area, and its label is its accessible name.
 */
@Component({
    selector: 'button[appIconButton], a[appIconButton]',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '<ng-content />',
    styleUrl: './icon-button.css',
    host: { '[class]': '"look-" + look()', '[attr.aria-label]': 'label()' },
})
export class IconButton {
    readonly label = input.required<string>();
    readonly look = input<IconButtonLook>(IconButtonLook.Plain);
}
