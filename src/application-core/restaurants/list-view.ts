import type { ListFilter } from './list-filter';
import type { ListSort } from './list-sort';

/** How a list of restaurants is sorted and filtered, for discovery and search (FND-83). */
export interface IListView {
    /** The sort, or `null` for discovery's own order: open first, then soonest to open. */
    readonly sort: ListSort | null;
    /**
     * The filters turned on, none for every place; several show only the places that match all
     * of them (FND-100).
     */
    readonly filters: readonly ListFilter[];
}

/** A list in discovery's own order, unfiltered. */
export const UNSORTED_VIEW: IListView = Object.freeze({ sort: null, filters: [] });
