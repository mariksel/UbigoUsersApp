import type { RandomSource } from '../../application-core/system/randomness/random-source';
import type { JoinToken } from '../../domain/group-orders/join-token';
import {
    JOIN_CODE_ALPHABET,
    JOIN_CODE_GROUP_LENGTH,
    JOIN_CODE_GROUPS,
    toJoinToken,
} from '../../domain/group-orders/join-token';
import { toCount } from '../../domain/system/math/math';

const ALPHABET_SIZE = toCount(JOIN_CODE_ALPHABET.length);
const CODE_LENGTH = JOIN_CODE_GROUP_LENGTH * JOIN_CODE_GROUPS;
/** A multiplier that spreads a character's code over the alphabet when an old token is read. */
const SPREAD = 31;

/** A code's characters, as their places in the alphabet, in groups joined by dashes. */
function codeOf(places: readonly number[]): JoinToken {
    const characters = places.map((place) => JOIN_CODE_ALPHABET.charAt(place));
    const groups = Array.from({ length: JOIN_CODE_GROUPS }, (_, index) => {
        const start = index * JOIN_CODE_GROUP_LENGTH;
        return characters.slice(start, start + JOIN_CODE_GROUP_LENGTH).join('');
    });
    const code = groups.join('-');
    return toJoinToken(code);
}

/** A new join code, such as `7K2M-QX9P`, drawn from the random source (FND-100, U207). */
export function randomJoinToken(random: RandomSource): JoinToken {
    const places = Array.from({ length: CODE_LENGTH }, () => random.wholeBelow(ALPHABET_SIZE));
    return codeOf(places);
}

/**
 * The join code a group order stored before codes took their form gets: worked out from its old
 * token, a UUID, so the same old token always gives the same code.
 */
export function joinTokenFromOld(oldToken: string): JoinToken {
    const characters = Array.from(oldToken);
    const places = Array.from({ length: CODE_LENGTH }, (_, position) =>
        characters.reduce(
            (total, character, index) =>
                index % CODE_LENGTH === position
                    ? (total * SPREAD + character.charCodeAt(0)) % ALPHABET_SIZE
                    : total,
            position,
        ),
    );
    return codeOf(places);
}
