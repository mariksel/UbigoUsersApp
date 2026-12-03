import type { Count } from '../../domain/system/math/math';
import type { IOrderSnapshot } from './order-snapshot';

/** Which page of the order history to read, as the backend pages its lists (O-3). */
export interface IOrderPageRequest {
    /** The page, from 1. */
    readonly pageNumber: Count;
    /** How many orders a page holds, from 1. */
    readonly pageSize: Count;
}

/** One page of the order history: active orders first, then past ones, newest first. */
export interface IOrderPage {
    /** The orders on this page. */
    readonly items: readonly IOrderSnapshot[];
    /** Which page it is, from 1. */
    readonly pageNumber: Count;
    /** How many orders a page holds. */
    readonly pageSize: Count;
    /** How many orders there are on every page together. */
    readonly totalCount: Count;
}
