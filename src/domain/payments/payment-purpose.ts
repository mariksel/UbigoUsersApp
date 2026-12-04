/**
 * What a card payment pays for (docs/design/modules/payments.md): an order (FND-79, FND-100), a
 * tip added after delivery (FND-80), the membership (FND-78) or a gift card (FND-93).
 */
export const PaymentPurpose = {
    /** An order, charged in full when it is placed (FND-100). */
    Order: 'order',
    /** A tip for the driver, added after delivery (FND-80). */
    DriverTip: 'driverTip',
    /** The monthly membership (FND-78). */
    Membership: 'membership',
    /** A gift card bought for someone else (FND-93). */
    GiftCard: 'giftCard',
} as const;

/** One of the values of {@link PaymentPurpose}. */
export type PaymentPurpose = (typeof PaymentPurpose)[keyof typeof PaymentPurpose];
