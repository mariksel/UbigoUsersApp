import type { List } from 'immutable';

import type { OrderLine } from '../../domain/orders/order-line';
import type { SoldOutPrompt } from '../../domain/orders/sold-out-prompt';
import type { Money } from '../../domain/system/money/numbers';
import type { Instant } from '../../domain/system/time/instant';

/** An order's sold-out prompts and what is left of its items, as the backend gives them now. */
export interface ISoldOutItems {
    /** The restaurant's prompts on the order, oldest first, answered or open (FND-77). */
    readonly prompts: List<SoldOutPrompt>;
    /** The order's lines still in it: those removed, by answer or no answer, are left out. */
    readonly remainingLines: List<OrderLine>;
    /** The remaining lines' prices together. */
    readonly itemsSubtotal: Money;
}

/** A sold-out prompt raised, or settled with no answer in 5 minutes, as the backend pushes it. */
export interface ISoldOutChange {
    /** The prompt as it is now. */
    readonly prompt: SoldOutPrompt;
    /** When it was raised, or when its 5 minutes ran out. */
    readonly at: Instant;
}
