import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Badge } from '../../system/components/badge/badge';
import { Icon } from '../../system/components/icon/icon';
import { IconName } from '../../system/components/icon/icon-shapes';
import { TEXT } from '../../system/text/text';
import type { IReceiptView } from '../receipt-view';

/**
 * The receipt of an order that has ended (docs/design/modules/orders.md): the restaurant, the
 * items with their options, the delivery fee, the total paid in cash, the address and the times,
 * and why it was declined or cancelled.
 */
@Component({
    selector: 'app-receipt',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Badge, Icon],
    templateUrl: './receipt.html',
    styleUrl: './receipt.css',
})
export class Receipt {
    protected readonly text = TEXT.orderScreens.receipt;
    protected readonly icons = IconName;
    readonly receipt = input.required<IReceiptView>();
}
