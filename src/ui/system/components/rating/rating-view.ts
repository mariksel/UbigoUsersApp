import { formatScore } from '../../text/format';
import { TEXT } from '../../text/text';

/** A rating as shown: the score, or "New" before any rating, and what a screen reader hears. */
export interface IRatingView {
    readonly shown: string;
    readonly label: string;
}

/** How a restaurant's public rating reads (FND-37); `null` while it has no ratings. */
export function ratingView(score: number | null): IRatingView {
    if (score === null) {
        return { shown: TEXT.rating.none, label: TEXT.rating.noneLabel };
    }
    const shown = formatScore(score);
    return { shown, label: TEXT.rating.label(shown) };
}
