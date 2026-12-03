import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    inject,
    input,
    signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import type { IOrderSnapshot } from '../../../application-core/orders/order-snapshot';
import { TrackingApi } from '../../../application-core/tracking/tracking-api';
import type { TrackedOrder } from '../../../domain/tracking/tracked-order';
import { MapViewHost } from '../../maps/map-view-host';
import { AppPath, linkTo } from '../../shell/paths';
import { Button } from '../../system/components/button/button';
import {
    ButtonVariant,
    ButtonWidth,
    IconButtonLook,
} from '../../system/components/button/button-look';
import { IconButton } from '../../system/components/button/icon-button';
import { Icon } from '../../system/components/icon/icon';
import { IconName, IconSize } from '../../system/components/icon/icon-shapes';
import { StatusStepper } from '../../system/components/status-stepper/status-stepper';
import { TEXT } from '../../system/text/text';
import type { ITrackingView } from '../tracking-view';
import { trackingView } from '../tracking-view';

/**
 * The tracking screen of an order in progress (docs/design/modules/tracking.md), as in the
 * tracking and tracking-waiting mockups: the map with the restaurant, the address and, from when
 * one is assigned, the driver moving live; the arrival time of day; the status steps; the cancel
 * button while the order waits for the restaurant; and the way to support. It follows the
 * order's tracking as the simulated clock runs. The cancel button does nothing until I03.
 */
@Component({
    selector: 'app-tracking-panel',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Button, Icon, IconButton, MapViewHost, RouterLink, StatusStepper],
    templateUrl: './tracking-panel.html',
    styleUrl: './tracking-panel.css',
})
export class TrackingPanel {
    private readonly tracking = inject(TrackingApi);
    private readonly tracked = signal<TrackedOrder | undefined>(undefined);
    private readonly orderId = computed(() => this.snapshot().order.id);
    protected readonly text = TEXT.orderScreens.tracking;
    protected readonly back = TEXT.orderScreens.order.back;
    protected readonly icons = IconName;
    protected readonly small = IconSize.Small;
    protected readonly floating = IconButtonLook.Floating;
    protected readonly danger = ButtonVariant.Danger;
    protected readonly block = ButtonWidth.Block;
    protected readonly ordersLink = linkTo(AppPath.Orders);
    protected readonly supportLink = linkTo(AppPath.Support);
    protected readonly view = computed((): ITrackingView => {
        const snapshot = this.snapshot();
        const tracked = this.tracked();
        return trackingView(snapshot, tracked);
    });
    /** The order tracked, as it is now. */
    readonly snapshot = input.required<IOrderSnapshot>();

    constructor() {
        effect((onCleanup) => {
            const orderId = this.orderId();
            const subscription = this.tracking.watchOrder(orderId, (tracked) => {
                this.tracked.set(tracked);
            });
            onCleanup(() => {
                subscription.stop();
            });
        });
    }
}
