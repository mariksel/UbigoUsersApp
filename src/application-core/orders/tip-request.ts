import type { CardId } from '../../domain/payments/card-id';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { Money } from '../../domain/system/money/numbers';
import type { TipPaidWith } from '../../domain/orders/pricing/after-delivery-tip';

/** A tip paid by a saved card. */
export interface ICardTipPayment {
    /** Always card. */
    readonly paidWith: typeof TipPaidWith.Card;
    /** The saved card to charge. */
    readonly cardId: CardId;
}

/** A tip paid with credits. */
export interface ICreditsTipPayment {
    /** Always credits. */
    readonly paidWith: typeof TipPaidWith.Credits;
}

/** How a tip after delivery is paid: by a saved card, or with credits (FND-80). */
export type TipPayment = ICardTipPayment | ICreditsTipPayment;

/** A tip for the driver added after delivery, together with the rating (FND-80). */
export interface IAddTipRequest {
    /** The delivered order. */
    readonly orderId: OrderId;
    /** The tip, all of it for the driver, above 0. */
    readonly amount: Money;
    /** How it is paid. */
    readonly payment: TipPayment;
    /** So a retry adds and charges the tip once (O-3). */
    readonly idempotencyKey: IdempotencyKey;
}
