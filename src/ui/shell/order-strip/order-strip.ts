import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Icon } from '../../system/components/icon/icon';
import { IconName } from '../../system/components/icon/icon-shapes';
import { TEXT } from '../../system/text/text';
import type { IOrderStrip } from '../shell-slots';

/**
 * The strip shown while an order is in progress: its status, leading to its tracking screen.
 * Above the bottom bar on a phone, at the top of the content on a tablet.
 */
@Component({
    selector: 'app-order-strip',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Icon, RouterLink],
    templateUrl: './order-strip.html',
    styleUrl: './order-strip.css',
})
export class OrderStrip {
    protected readonly title = TEXT.shell.orderInProgress;
    protected readonly icons = IconName;
    readonly order = input.required<IOrderStrip>();
}
