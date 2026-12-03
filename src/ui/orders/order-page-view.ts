import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import { OrderStatus } from '../../domain/orders/order-status';
import { OrderPart } from './order-page/order-parts';
import type { IReceiptView } from './receipt-view';
import { receiptView } from './receipt-view';

/** What an order's screen shows. */
export interface IOrderPageView {
    /** Whether it shows the tracking of an order in progress, rather than its receipt. */
    readonly isTracking: boolean;
    /** The part another module draws: tracking, the rating, or none. */
    readonly part: OrderPart | undefined;
    /** What the part is given. */
    readonly partInputs: Readonly<Record<string, unknown>>;
    /** The receipt of an order that has ended; null while it is in progress. */
    readonly receipt: IReceiptView | null;
}

/**
 * An order's screen (docs/design/ui/README.md#routes): tracking while it is in progress; the
 * receipt once it has ended, with the rating once delivered; the reason when declined or
 * cancelled.
 */
export function orderPageView(snapshot: IOrderSnapshot): IOrderPageView {
    const { order, version } = snapshot;
    if (version.isActive()) {
        return {
            isTracking: true,
            part: OrderPart.Tracking,
            partInputs: { snapshot },
            receipt: null,
        };
    }
    const isDelivered = version.status() === OrderStatus.Delivered;
    return {
        isTracking: false,
        part: isDelivered ? OrderPart.Rating : undefined,
        partInputs: { orderId: order.id },
        receipt: receiptView(snapshot),
    };
}
