import { NgComponentOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    inject,
    input,
    resource,
    signal,
} from '@angular/core';
import type { Signal, Type } from '@angular/core';
import { RouterLink } from '@angular/router';

import { OrdersApi } from '../../../application-core/orders/orders-api';
import type { IOrderSnapshot } from '../../../application-core/orders/order-snapshot';
import type { OrderId } from '../../../domain/system/ids/order-id';
import { toOrderId } from '../../../domain/system/ids/order-id';
import { AppPath, linkTo } from '../../shell/paths';
import { Button } from '../../system/components/button/button';
import { ButtonVariant } from '../../system/components/button/button-look';
import { IconButton } from '../../system/components/button/icon-button';
import { Icon } from '../../system/components/icon/icon';
import { IconName } from '../../system/components/icon/icon-shapes';
import { TEXT } from '../../system/text/text';
import { LoadState, loadStateOf } from '../load-state';
import type { IOrderPageView } from '../order-page-view';
import { orderPageView } from '../order-page-view';
import { OrderStripFeed } from '../order-strip-feed';
import { Receipt } from '../receipt/receipt';
import { OrderPart, OrderParts } from './order-parts';

/**
 * An order, at `/orders/:orderId` (docs/design/ui/README.md#routes): its tracking while it is in
 * progress, drawn by Tracking; its receipt once it has ended, with the reason when it was declined
 * or cancelled, and the rating, drawn by Ratings, once delivered. It follows the order's changes
 * as they happen, so it moves from tracking to the receipt on delivery.
 */
@Component({
    selector: 'app-order-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Button, Icon, IconButton, NgComponentOutlet, Receipt, RouterLink],
    templateUrl: './order-page.html',
    styleUrl: './order-page.css',
})
export class OrderPage {
    private readonly orders = inject(OrdersApi);
    private readonly parts = inject(OrderParts);
    private readonly stripFeed = inject(OrderStripFeed);
    private readonly snapshot = signal<IOrderSnapshot | undefined>(undefined);
    /** The order's ID; undefined when the route gives none. */
    private readonly id = computed((): OrderId | undefined => {
        const routeId = this.orderId();
        return routeId === '' ? undefined : toOrderId(routeId);
    });
    protected readonly heading = TEXT.pages.order;
    protected readonly text = TEXT.orderScreens.order;
    protected readonly reorder = TEXT.orderScreens.receipt.reorder;
    protected readonly icons = IconName;
    protected readonly secondary = ButtonVariant.Secondary;
    protected readonly states = LoadState;
    protected readonly ordersLink = linkTo(AppPath.Orders);
    protected readonly signInLink = linkTo(AppPath.SignIn);
    protected readonly signIn = TEXT.orderScreens.list.signIn;
    protected readonly retryText = TEXT.orderScreens.list.retry;
    protected readonly state = signal<LoadState>(LoadState.Loading);
    protected readonly view = computed((): IOrderPageView | undefined => {
        const snapshot = this.snapshot();
        return snapshot === undefined ? undefined : orderPageView(snapshot);
    });
    /** The tracking of an order in progress, loaded when first shown. */
    protected readonly tracking = this.partShown(OrderPart.Tracking);
    /** The rating of a delivered order, loaded when first shown. */
    protected readonly rating = this.partShown(OrderPart.Rating);
    /** The order's ID, from the route. */
    readonly orderId = input('');

    constructor() {
        this.stripFeed.start();
        effect((onCleanup) => {
            const orderId = this.id();
            if (orderId === undefined) {
                this.state.set(LoadState.NotFound);
                return;
            }
            const subscription = this.orders.watchOrders((change) => {
                if (change.snapshot.order.id === orderId) {
                    this.snapshot.set(change.snapshot);
                }
            });
            this.stripFeed.showing(orderId);
            void this.load(orderId);
            onCleanup(() => {
                subscription.stop();
                this.stripFeed.showing(undefined);
            });
        });
    }

    /** Reads the order again, as after a failure. */
    protected async retry(): Promise<void> {
        const orderId = this.id();
        if (orderId !== undefined) {
            await this.load(orderId);
        }
    }

    /** A part's component once loaded, while the screen shows it; null otherwise. */
    private partShown(part: OrderPart): Signal<Type<unknown> | null> {
        const loaded = resource({
            params: () => (this.view()?.part === part ? part : undefined),
            loader: ({ params }) => this.parts.load(params),
        });
        return computed(() => {
            const isShown = this.view()?.part === part;
            return isShown && loaded.hasValue() ? loaded.value() : null;
        });
    }

    private async load(orderId: OrderId): Promise<void> {
        this.state.set(LoadState.Loading);
        const read = await this.orders.getOrder(orderId);
        if (!read.isOk) {
            const state = loadStateOf(read.code);
            this.state.set(state);
            return;
        }
        this.snapshot.set(read.value);
        this.state.set(LoadState.Ready);
    }
}
