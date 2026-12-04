import type { Money } from '../system/money/numbers';
import { toMoney } from '../system/money/numbers';

/** The fixed amounts a gift card comes in, in lek (FND-93). */
export const GiftCardAmount = {
    /** 1,000 ALL. */
    OneThousand: 1000,
    /** 2,000 ALL. */
    TwoThousand: 2000,
    /** 5,000 ALL. */
    FiveThousand: 5000,
} as const;

/** One of the values of {@link GiftCardAmount}. */
export type GiftCardAmount = (typeof GiftCardAmount)[keyof typeof GiftCardAmount];

const AMOUNTS: readonly GiftCardAmount[] = Object.values(GiftCardAmount);

/** Every amount a gift card comes in, smallest first. */
export const GIFT_CARD_AMOUNTS: readonly GiftCardAmount[] = Object.freeze(AMOUNTS);

/** Whether an amount of money is one a gift card comes in. */
export const isGiftCardAmount = (amount: Money): boolean =>
    GIFT_CARD_AMOUNTS.some((offered) => offered === amount);

/** A gift card's amount as money. */
export const giftCardMoney = (amount: GiftCardAmount): Money => toMoney(amount);
