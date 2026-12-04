import { isWhole } from '../system/math/math';
import { refuse } from '../system/validation/refuse';

/** Restaurants' branded numbers, each made only by a creator that checks it. */

/** A food score a customer gives, in whole stars from 1 to 5 (FND-37). */
export type Stars = number & { readonly brand: 'Stars' };
/** An average of food scores, from 1 to 5, to one decimal (FND-37). */
export type AverageScore = number & { readonly brand: 'AverageScore' };
/** A time of day in Europe/Tirane, as whole minutes since midnight, from 0 to 1439. */
export type MinuteOfDay = number & { readonly brand: 'MinuteOfDay' };

/** A restaurant's price level, from 1, the cheapest, to 3 (FND-83). */
export type PriceLevel = number & { readonly brand: 'PriceLevel' };

const LOWEST_STARS = 1;
const HIGHEST_STARS = 5;
/** The highest price level. */
export const HIGHEST_PRICE_LEVEL = 3;
/** Minutes in a day, so the last minute of the day is one less. */
export const MINUTES_PER_DAY = 1440;
/** Minutes in an hour. */
export const MINUTES_PER_HOUR = 60;

/** A food score, which must be a whole number of stars from 1 to 5. */
export function toStars(value: number): Stars {
    if (!(isWhole(value, LOWEST_STARS) && value <= HIGHEST_STARS)) {
        return refuse('A food score', value, `a whole number of stars from 1 to ${HIGHEST_STARS}`);
    }
    return value as Stars;
}

/** An average food score, which must be a number from 1 to 5. */
export function toAverageScore(value: number): AverageScore {
    if (!(value >= LOWEST_STARS && value <= HIGHEST_STARS)) {
        return refuse('An average food score', value, `a number from 1 to ${HIGHEST_STARS}`);
    }
    return value as AverageScore;
}

/** A price level, which must be a whole number from 1 to 3. */
export function toPriceLevel(value: number): PriceLevel {
    if (!(isWhole(value, 1) && value <= HIGHEST_PRICE_LEVEL)) {
        return refuse('A price level', value, `a whole number from 1 to ${HIGHEST_PRICE_LEVEL}`);
    }
    return value as PriceLevel;
}

/** A time of day, which must be a whole number of minutes from 0 to 1439. */
export function toMinuteOfDay(value: number): MinuteOfDay {
    if (!(isWhole(value, 0) && value < MINUTES_PER_DAY)) {
        return refuse('A time of day', value, 'a whole number of minutes from 0 to 1439');
    }
    return value as MinuteOfDay;
}
