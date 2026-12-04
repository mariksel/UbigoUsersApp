import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/**
 * The code a gift card's buyer shares, and its recipient types into the wallet to redeem it
 * (FND-93): three groups of four letters and digits, such as `K7QM-2XPA-9RTD`. It leaves out
 * the letters I and O and the digits 0 and 1, which are easily misread.
 */
export type GiftCardCode = BrandedId<'GiftCardCode'>;

/** The letters and digits a code is made of. */
export const GIFT_CARD_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/** How many letters and digits each group of a code has. */
export const GIFT_CARD_CODE_GROUP_LENGTH = 4;
/** How many groups a code has. */
export const GIFT_CARD_CODE_GROUPS = 3;

const CHARACTER = `[${GIFT_CARD_CODE_ALPHABET}]`;
const GROUP = `${CHARACTER}{${GIFT_CARD_CODE_GROUP_LENGTH}}`;
const WELL_FORMED = new RegExp(`^${GROUP}(-${GROUP}){${GIFT_CARD_CODE_GROUPS - 1}}$`);
/** Spaces and dashes a customer may type between the letters and digits. */
const SEPARATORS = /[\s-]/g;
const CODE_LENGTH = GIFT_CARD_CODE_GROUP_LENGTH * GIFT_CARD_CODE_GROUPS;
const GROUPS = new RegExp(`.{${GIFT_CARD_CODE_GROUP_LENGTH}}`, 'g');

/** Whether text is a code as it is shown: its groups of capitals and digits, joined by dashes. */
export const isGiftCardCode = (value: string): boolean => WELL_FORMED.test(value);

/** Marks text as a gift card's code, which must be well formed; a malformed one is a bug. */
export function toGiftCardCode(value: string): GiftCardCode {
    if (!isGiftCardCode(value)) {
        throw new RangeError(`A gift card's code must be like K7QM-2XPA-9RTD, not "${value}".`);
    }
    return toBrandedId('GiftCardCode', value);
}

/**
 * A code as a customer typed it, read as a code: in capitals or not, with or without spaces and
 * dashes. Undefined when it cannot be a code.
 */
export function readGiftCardCode(typed: string): GiftCardCode | undefined {
    const characters = typed.replace(SEPARATORS, '').toUpperCase();
    if (characters.length !== CODE_LENGTH) {
        return undefined;
    }
    const grouped = characters.match(GROUPS)?.join('-') ?? '';
    return isGiftCardCode(grouped) ? toGiftCardCode(grouped) : undefined;
}
