import type { OrderBill } from '../../domain/orders/pricing/order-bill';
import type { PriceParts } from '../../domain/orders/pricing/price-parts';
import type { Money } from '../../domain/system/money/numbers';
import type { IOrderSnapshot } from './order-snapshot';

/**
 * An order's receipt summary, which the app shows instead of a fiscal invoice (FND-92): the order
 * as it is now, how it was paid when placed, what it costs now, and what came back since.
 */
export interface IOrderReceipt {
    /** The order and its status. */
    readonly snapshot: IOrderSnapshot;
    /** Its price parts when placed, how it is paid, and any tip added after delivery. */
    readonly bill: OrderBill;
    /**
     * Its price parts now, once parts dropped, sold-out items were substituted or removed, 18+
     * items were not handed over, or items were added (FND-100); the bill's while none has.
     */
    readonly priceParts: PriceParts;
    /** What went back to the card since it was placed (U147). */
    readonly cardRefunded: Money;
    /** The credits that came back since it was placed (U148). */
    readonly creditsReturned: Money;
}
