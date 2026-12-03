import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * An on-off switch, on a native button with the switch role, so it says whether it is on: a
 * 52 × 32 px track with a 48 px hit area, green when on. Whatever holds it names it, with
 * `aria-label` or `aria-labelledby`.
 */
@Component({
    selector: 'button[appSwitch]',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '<span class="thumb"></span>',
    styleUrl: './switch.css',
    host: {
        role: 'switch',
        '[class.is-on]': 'isOn()',
        '[attr.aria-checked]': 'isOn()',
    },
})
export class Switch {
    readonly isOn = input(false);
}
