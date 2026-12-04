import type { CustomerId } from '../../domain/account/customer-id';
import type { CancelledBy } from '../../domain/orders/cancelled-by';
import type { DeclineReason } from '../../domain/orders/decline-reason';
import type { DeliveryPart } from '../../domain/orders/parts/delivery-part';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Money } from '../../domain/system/money/numbers';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import type { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import type { IDeliveryPlan } from './delivery-plan';

/** One restaurant's part as the fake keeps it, with how its restaurant answers it. */
export interface IStoredPart {
    /** What was ordered from the restaurant. */
    readonly part: DeliveryPart;
    /** How long the restaurant takes to prepare it. */
    readonly preparationTime: Duration;
    /**
     * The restaurant's normal delivery fee to the address, for when it is the first part still
     * going ahead (FND-58, FND-59).
     */
    readonly deliveryFee: Money;
    /** When its restaurant answers. */
    readonly answerAt: Instant;
    /** Why its restaurant declines it, or null when it accepts. */
    readonly declineReason: DeclineReason | null;
    /**
     * When it was cancelled on its own, or null: by the customer while it waited (FND-61), or
     * when removing sold-out items leaves it empty, which may still be to come while a prompt is
     * open (U194).
     */
    readonly cancelledAt: Instant | null;
    /**
     * Who cancelled it on its own: the customer, or the restaurant when sold-out items left it
     * empty (`soldOut`, U194); null exactly when `cancelledAt` is.
     */
    readonly cancelledBy: CancelledBy | null;
}

/**
 * A delivery's parts as the fake keeps them beside its order: each part, and the route the
 * driver follows through their stops (docs/design/integrations/fake-backend.md).
 */
export interface IStoredDelivery {
    /** The order the parts make up. */
    readonly orderId: OrderId;
    /** The customer who placed it. */
    readonly customerId: CustomerId;
    /** Where its driver sets off from. */
    readonly driverStart: GeoPoint;
    /** Each part, in the order placed then added: the cart's first restaurant first. */
    readonly parts: readonly IStoredPart[];
    /** The route as planned now. */
    readonly plan: IDeliveryPlan;
    /** The idempotency keys of the additions made, so a retried addition adds nothing more. */
    readonly addOnKeys: readonly IdempotencyKey[];
}
