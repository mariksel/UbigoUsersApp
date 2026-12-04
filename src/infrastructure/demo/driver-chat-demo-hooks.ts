import type { DemoOutcome } from '../../application-core/demo/demo-outcome';
import { toDemoOutcome } from '../../application-core/demo/demo-outcome';
import type { OrderId } from '../../domain/system/ids/order-id';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import { fail } from '../../domain/system/results/result';
import type { FakeDriverChatApi } from '../support/fake-driver-chat-api';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';

/**
 * The demo controls' hook on the driver chat (I02-E08-025): the driver of an order writes any text
 * in its chat now, while it is open (FND-90, FND-100, U206). The Support fake reads the order
 * through the Orders port, which asks the "fail the next call" switch; while that switch is set,
 * the control refuses at once instead, so the failure stays for the screens.
 */
export class DriverChatDemoHooks {
    constructor(
        private readonly driverChat: FakeDriverChatApi,
        private readonly backend: IndexedDbFakeBackendData,
    ) {}

    /** The order's driver writes a message in its chat. */
    async sendDriverMessage(orderId: OrderId, text: string): Promise<DemoOutcome> {
        if (this.backend.isNextCallFailing()) {
            return fail(NetworkFailure.Unavailable);
        }
        const sent = await this.driverChat.addDriverMessage(orderId, text);
        return toDemoOutcome(sent);
    }
}
