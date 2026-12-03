import type { DemoOutcome } from '../../application-core/demo/demo-outcome';
import { succeed } from '../../domain/system/results/result';
import type { FakeSupportChatApi } from '../support/fake-support-chat-api';
import { DemoSupportHooks } from './demo-support-hooks';

/** The demo controls' hook on the Support fake. */
export class SupportDemoHooks extends DemoSupportHooks {
    constructor(private readonly support: FakeSupportChatApi) {
        super();
    }

    async sendReplyNow(): Promise<DemoOutcome> {
        await this.support.sendPendingRepliesNow();
        return succeed(undefined);
    }
}
