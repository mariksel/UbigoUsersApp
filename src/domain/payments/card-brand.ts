/** The card networks a saved card can belong to, as its number shows. */
export const CardBrand = {
    /** A Visa card. */
    Visa: 'visa',
    /** A Mastercard card. */
    Mastercard: 'mastercard',
} as const;

/** One of the values of {@link CardBrand}. */
export type CardBrand = (typeof CardBrand)[keyof typeof CardBrand];
