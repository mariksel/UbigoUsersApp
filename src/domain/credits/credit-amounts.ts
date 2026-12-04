import type { Money } from '../system/money/numbers';
import { excessOf, smallerMoney } from './amounts';

/**
 * The most credits a customer can choose to spend on an order: the balance, but no more than the
 * order's whole total, which credits may pay all of (FND-67, FND-100).
 */
export const mostCreditsFor = (balance: Money, orderTotal: Money): Money =>
    smallerMoney(balance, orderTotal);

/**
 * How many of the credits spent on an order come back when its total drops but it still goes
 * ahead, as when part of a combined delivery drops: the cash due, or the card, goes down first,
 * and credits come back only for the amount by which they exceed the new total (FND-69,
 * FND-100).
 */
export const creditsBackOnDrop = (creditsSpent: Money, newTotal: Money): Money =>
    excessOf(creditsSpent, newTotal);
