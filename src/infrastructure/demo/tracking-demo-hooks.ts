import type { DemoOutcome } from '../../application-core/demo/demo-outcome';
import { toDemoOutcome } from '../../application-core/demo/demo-outcome';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { FakeTrackingApi } from '../tracking/fake-tracking-api';
import { DemoTrackingHooks } from './demo-tracking-hooks';

/** The demo controls' hook on the Tracking fake. */
export class TrackingDemoHooks extends DemoTrackingHooks {
    constructor(private readonly tracking: FakeTrackingApi) {
        super();
    }

    async moveDriverOn(orderId: OrderId): Promise<DemoOutcome> {
        const result = await this.tracking.moveDriverOn(orderId);
        return toDemoOutcome(result);
    }
}
