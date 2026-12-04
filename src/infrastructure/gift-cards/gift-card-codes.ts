import type { RandomSource } from '../../application-core/system/randomness/random-source';
import type { GiftCardCode } from '../../domain/gift-cards/gift-card-code';
import {
    GIFT_CARD_CODE_ALPHABET,
    GIFT_CARD_CODE_GROUP_LENGTH,
    GIFT_CARD_CODE_GROUPS,
    toGiftCardCode,
} from '../../domain/gift-cards/gift-card-code';
import { toCount } from '../../domain/system/math/math';

const ALPHABET_SIZE = toCount(GIFT_CARD_CODE_ALPHABET.length);

/** One group of a code: four letters and digits drawn from the code's alphabet. */
function randomGroup(random: RandomSource): string {
    const characters = Array.from({ length: GIFT_CARD_CODE_GROUP_LENGTH }, () => {
        const index = random.wholeBelow(ALPHABET_SIZE);
        return GIFT_CARD_CODE_ALPHABET.charAt(index);
    });
    return characters.join('');
}

/** A new gift card code, such as `K7QM-2XPA-9RTD`, drawn from the random source. */
export function randomGiftCardCode(random: RandomSource): GiftCardCode {
    const groups = Array.from({ length: GIFT_CARD_CODE_GROUPS }, () => randomGroup(random));
    const code = groups.join('-');
    return toGiftCardCode(code);
}
