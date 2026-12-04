/**
 * The key of a record about one customer and one promotion, such as a stamp card or a saved code:
 * the customer, then the promotion, which IDs cannot contain a space in.
 */
export const customerPromotionKey = (customerId: string, promotionId: string): string =>
    `${customerId} ${promotionId}`;
