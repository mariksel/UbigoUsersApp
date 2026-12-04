import type { CardId } from '../../payments/card-id';
import type { Money } from '../../system/money/numbers';

/**
 * How the customer pays what credits leave of an order (FND-79): a saved card, charged in full in
 * the app when the order is placed (FND-100), or cash on delivery.
 */
export const PaymentMethod = {
    /** A saved card, paid in the app. */
    Card: 'card',
    /** Cash, handed to the driver on delivery. */
    Cash: 'cash',
} as const;

/** One of the values of {@link PaymentMethod}. */
export type PaymentMethod = (typeof PaymentMethod)[keyof typeof PaymentMethod];

/** Paying by one of the customer's saved cards. */
export interface ICardPaymentChoice {
    /** Always card. */
    readonly method: typeof PaymentMethod.Card;
    /** The saved card to charge. */
    readonly cardId: CardId;
}

/** Paying cash on delivery. */
export interface ICashPaymentChoice {
    /** Always cash. */
    readonly method: typeof PaymentMethod.Cash;
    /**
     * The amount the customer will pay with, so the driver brings change (REQ-CHK-6); null if
     * not said.
     */
    readonly payWith: Money | null;
}

/** How the customer chooses to pay at checkout: a saved card, or cash on delivery. */
export type PaymentChoice = ICardPaymentChoice | ICashPaymentChoice;
