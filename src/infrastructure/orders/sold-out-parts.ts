import { CancelledBy } from '../../domain/orders/cancelled-by';
import type { Instant } from '../../domain/system/time/instant';
import type { IStoredOrderExtras } from './persisted-order-extras';
import { linesEmptiedAt } from './sold-out-rules';
import type { IStoredDelivery, IStoredPart } from './stored-delivery';

/**
 * The places, in the order, of each part's lines placed with it: an order's lines are its placed
 * parts' lines in turn, so its sold-out prompts name lines by these places. A part added after
 * placing has none, as the restaurant finds nothing sold out in it.
 */
export function placedLineIndexes(delivery: IStoredDelivery): readonly (readonly number[])[] {
    const sizes = delivery.parts.map((stored) =>
        stored.part.wasAddedOn() ? 0 : stored.part.lines.size,
    );
    return sizes.map((size, partIndex) => {
        const offset = sizes.slice(0, partIndex).reduce((sum, each) => sum + each, 0);
        return Array.from({ length: size }, (_, lineIndex) => offset + lineIndex);
    });
}

/** The part placed with a delivery that holds one of its order's lines, or undefined for none. */
export function partWithLine(
    delivery: IStoredDelivery,
    lineIndex: number,
): IStoredPart | undefined {
    const indexes = placedLineIndexes(delivery);
    const partIndex = indexes.findIndex((lines) => lines.includes(lineIndex));
    return partIndex < 0 ? undefined : delivery.parts[partIndex];
}

/** A part cancelled on its own at a moment, by whom, or no longer when not. */
function partCancelled(
    stored: IStoredPart,
    cancelledAt: Instant | null,
    cancelledBy: CancelledBy | null,
): IStoredPart {
    return Object.freeze({ ...stored, cancelledAt, cancelledBy });
}

/** One part with its sold-out outcome, from the places of its lines placed with it. */
function partOutcome(
    stored: IStoredPart,
    extras: IStoredOrderExtras,
    lineIndexes: readonly number[],
): IStoredPart {
    if (stored.cancelledBy !== null && stored.cancelledBy !== CancelledBy.SoldOut) {
        return stored;
    }
    const emptiedAt = linesEmptiedAt(extras, lineIndexes);
    if (emptiedAt !== undefined) {
        const isSame =
            stored.cancelledBy === CancelledBy.SoldOut && stored.cancelledAt?.equals(emptiedAt);
        return isSame === true ? stored : partCancelled(stored, emptiedAt, CancelledBy.SoldOut);
    }
    return stored.cancelledBy === null ? stored : partCancelled(stored, null, null);
}

/**
 * A delivery's parts with their sold-out outcomes as its prompts stand (FND-77, FND-100, U175,
 * U194): a part every line of which is removed as sold out, by the customer's answer or when a
 * prompt's 5 minutes are up, is cancelled on its own as the restaurant's doing, "Cancelled, sold
 * out", at the moment the last goes, which may still be to come while a prompt is open; such a
 * cancellation is taken back once a substitute is approved after all. A part the customer
 * cancelled stays as it is. Undefined when nothing changes.
 */
export function withSoldOutParts(
    delivery: IStoredDelivery,
    extras: IStoredOrderExtras,
): IStoredDelivery | undefined {
    const indexes = placedLineIndexes(delivery);
    const parts = delivery.parts.map((stored, partIndex) =>
        partOutcome(stored, extras, indexes[partIndex] ?? []),
    );
    const isChanged = parts.some((stored, partIndex) => stored !== delivery.parts[partIndex]);
    return isChanged ? Object.freeze({ ...delivery, parts: Object.freeze(parts) }) : undefined;
}

/**
 * A delivery with the part holding one of its order's lines cancelled now by the customer, as
 * cancelling from a sold-out prompt cancels only that restaurant's part of a combined delivery
 * (U175); undefined when no part placed with it holds the line.
 */
export function withPartCancelledFromPrompt(
    delivery: IStoredDelivery,
    lineIndex: number,
    now: Instant,
): IStoredDelivery | undefined {
    const holding = partWithLine(delivery, lineIndex);
    if (holding === undefined) {
        return undefined;
    }
    const parts = delivery.parts.map((stored) =>
        stored === holding ? partCancelled(stored, now, CancelledBy.Customer) : stored,
    );
    return Object.freeze({ ...delivery, parts: Object.freeze(parts) });
}
