import { List } from 'immutable';

import type { Order } from '../../domain/orders/order';
import { DeliveryFee } from '../../domain/orders/pricing/delivery-fee';
import { OrderBill } from '../../domain/orders/pricing/order-bill';
import { PaymentMethod } from '../../domain/orders/pricing/payment-choice';
import { PriceParts } from '../../domain/orders/pricing/price-parts';
import { NO_MONEY } from '../../domain/system/money/money';

/**
 * The bill of an order placed without checkout's price parts, such as the sample past order: its
 * items and its restaurant's delivery fee, paid in cash with the amount it was to be paid with,
 * as it was placed (FND-8). It had no service fee, promotion, tip or credits.
 */
export function cashOrderBill(order: Order): OrderBill {
    const { prices } = order;
    const deliveryFee = DeliveryFee.create({
        baseRestaurantId: order.restaurantId,
        normalFee: prices.deliveryFee,
        isFreeForMember: false,
        surcharges: List(),
    });
    const priceParts = PriceParts.create({
        foodTotal: prices.itemsSubtotal,
        deliveryFee,
        serviceFee: NO_MONEY,
        discounts: List(),
        tip: NO_MONEY,
        creditsUsed: NO_MONEY,
    });
    return OrderBill.create({
        orderId: order.id,
        priceParts,
        paymentMethod: PaymentMethod.Cash,
        cardPaymentId: null,
        payWith: order.payWith,
        creditSpendId: null,
        tipAfterDelivery: null,
    });
}
