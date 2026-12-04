import type { Rating } from '../../domain/ratings/rating';
import { HIGHEST_STARS, LOWEST_STARS } from '../../domain/ratings/numbers';
import { TEXT } from '../system/text/text';

const WORDS = TEXT.orderScreens.rating;

/** One star of a row, as a button. */
export interface IStarView {
    readonly stars: number;
    /** `Food: 3 stars`. */
    readonly label: string;
    readonly isFilled: boolean;
}

/** A row of stars for one aspect: the food or the delivery. */
export interface IStarRowView {
    readonly aspect: string;
    readonly stars: readonly IStarView[];
    /** `Food: 4 out of 5`, once rated; empty before. */
    readonly scoreLabel: string;
}

/** The rating part of a delivered order's screen. */
export interface IRatingFormView {
    /** Whether the order is rated already, so its rating shows rather than the form. */
    readonly isRated: boolean;
    readonly heading: string;
    readonly food: IStarRowView;
    readonly delivery: IStarRowView;
    /** What the customer wrote, once rated; empty for nothing. */
    readonly comment: string;
}

const STAR_COUNTS: readonly number[] = Array.from(
    { length: HIGHEST_STARS - LOWEST_STARS + 1 },
    (_, index) => LOWEST_STARS + index,
);

/** A row of five stars for an aspect, filled up to its score; none filled before rating. */
export function starRowView(aspect: string, score: number | null): IStarRowView {
    return {
        aspect,
        stars: STAR_COUNTS.map((stars): IStarView => ({
            stars,
            label: WORDS.star(aspect, stars),
            isFilled: score !== null && stars <= score,
        })),
        scoreLabel: score === null ? '' : WORDS.score(aspect, score),
    };
}

/**
 * The rating of a delivered order (docs/design/modules/ratings.md): the form, with 1 to 5 stars
 * for the food and the delivery and a comment, until it is rated; the rating given after. The
 * form rates an order from one restaurant: its first food score is the food's; rating each
 * restaurant of a combined delivery comes in I03 (FND-63).
 */
export function ratingFormView(rating: Rating | undefined): IRatingFormView {
    const foodScore = rating?.foodScores.first() ?? null;
    return {
        isRated: rating !== undefined,
        heading: rating === undefined ? WORDS.heading : WORDS.given,
        food: starRowView(WORDS.food, foodScore),
        delivery: starRowView(WORDS.delivery, rating?.deliveryScore ?? null),
        comment: rating?.comment ?? '',
    };
}
