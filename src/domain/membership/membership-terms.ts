import type { Money } from '../system/money/numbers';
import { toMoney } from '../system/money/numbers';
import { Duration } from '../system/time/duration';

const MONTHLY_PRICE_LEK = 1500;
const TRIAL_DAYS = 14;
const HOURS_PER_DAY = 24;
const MINUTES_PER_HOUR = 60;
const FREE_DELIVERY_ABOVE_LEK = 700;
const RENEWAL_RETRY_DAYS = 3;
const MINUTES_PER_DAY = HOURS_PER_DAY * MINUTES_PER_HOUR;

/** What the membership costs each month, charged to the member's card (FND-78). */
export const MEMBERSHIP_MONTHLY_PRICE: Money = toMoney(MONTHLY_PRICE_LEK);

/** How long the free trial lasts from joining, before the first month is charged (FND-78). */
export const MEMBERSHIP_TRIAL: Duration = Duration.ofMinutes(TRIAL_DAYS * MINUTES_PER_DAY);

/**
 * How long a month's charge, once refused, is retried from the month's start; if no retry is
 * charged by then, the membership ends (FND-100, answering U170).
 */
export const MEMBERSHIP_RENEWAL_RETRY: Duration = Duration.ofMinutes(
    RENEWAL_RETRY_DAYS * MINUTES_PER_DAY,
);

/**
 * The food total a member's order must be above for its base delivery fee to be free: the food
 * before discounts, Ubigo products included (FND-78, FND-97, FND-100).
 */
export const MEMBER_FREE_DELIVERY_ABOVE: Money = toMoney(FREE_DELIVERY_ABOVE_LEK);

/**
 * Whether an order's base delivery fee is free: only for a member, and only when the food total
 * before discounts is above 700 ALL. Multi-restaurant surcharges are charged all the same
 * (FND-78); an order of Ubigo products alone has its flat fee free on the same terms (FND-97).
 */
export const hasFreeBaseDelivery = (isMember: boolean, foodTotalBeforeDiscounts: Money): boolean =>
    isMember && foodTotalBeforeDiscounts > MEMBER_FREE_DELIVERY_ABOVE;
