import type { AccountFailure } from '../../application-core/account/account-failure';
import type { DemoFailure } from '../../application-core/demo/demo-failure';
import type { RestaurantFailure } from '../../application-core/restaurants/restaurant-failure';
import type { TrackingFailure } from '../../application-core/tracking/tracking-failure';
import type { CreditFailure } from '../../domain/credits/credit-failure';
import type { GroupOrderFailure } from '../../domain/group-orders/group-order-failure';
import type { MembershipFailure } from '../../domain/membership/membership-failure';
import type { HandoverFailure } from '../../domain/orders/handover-failure';
import type { OrderFailure } from '../../domain/orders/order-failure';
import type { PartFailure } from '../../domain/orders/parts/part-failure';
import type { PickupFailure } from '../../domain/orders/pickup-failure';
import type { ScheduleFailure } from '../../domain/orders/schedule-failure';
import type { SoldOutFailure } from '../../domain/orders/sold-out-failure';
import type { PaymentFailure } from '../../domain/payments/payment-failure';
import type { ProblemReportFailure } from '../../domain/problem-reports/problem-report-failure';
import type { PromotionFailure } from '../../domain/promotions/promotion-failure';
import type { ItemChoiceFailure } from '../../domain/restaurants/item-choice-failure';
import type { SupportFailure } from '../../domain/support/support-failure';
import type { FailureCode } from '../../domain/system/results/result';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import { TEXT } from '../system/text/text';

/**
 * Every failure code of the modules Demo acts on (docs/design/modules/demo.md): the codes a
 * control can come back with. The text catalogue must hold a sentence for each.
 */
type DemoRefusal =
    | AccountFailure
    | NetworkFailure
    | DemoFailure
    | OrderFailure
    | PartFailure
    | PickupFailure
    | HandoverFailure
    | ScheduleFailure
    | SoldOutFailure
    | TrackingFailure
    | SupportFailure
    | PaymentFailure
    | MembershipFailure
    | CreditFailure
    | PromotionFailure
    | GroupOrderFailure
    | ProblemReportFailure
    | ItemChoiceFailure
    | RestaurantFailure;

/** The catalogue's sentences, checked to cover every code of {@link DemoRefusal}. */
const SENTENCES: Readonly<Record<DemoRefusal, string>> = TEXT.demo.refusals;

/** The same sentences by any code, for a code only the fakes have, such as `review.notFound`. */
const ENTRIES = Object.entries(SENTENCES);
const BY_CODE: ReadonlyMap<string, string> = new Map(ENTRIES);

/** Why a control was refused, in plain words, for its failure code. */
export const refusalSentence = (code: FailureCode): string =>
    BY_CODE.get(code) ?? TEXT.demo.refusedUnknown;
