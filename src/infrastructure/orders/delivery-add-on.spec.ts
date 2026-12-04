import { describe, expect, it } from 'vitest';

import { Duration } from '../../domain/system/time/duration';
import { tirane } from './arrangements.testing';
import { LATER_WITHOUT_ASKING, needsConfirming } from './delivery-add-on';

const NOW = tirane(13, 30);
const MILLISECOND = Duration.ofMilliseconds(1);

describe('an addition making the delivery later (FND-60, U160)', () => {
    it.each([
        ['no later', Duration.none, false],
        ['exactly 5 minutes later', LATER_WITHOUT_ASKING, false],
        ['just over 5 minutes later', LATER_WITHOUT_ASKING.plus(MILLISECOND), true],
    ])('needs the customer to confirm when %s: %s', (_name, later, shouldConfirm) => {
        const quoted = NOW.plus(later);

        const isAsking = needsConfirming(NOW, quoted);

        expect(isAsking).toBe(shouldConfirm);
    });

    it('waits up to 5 minutes without asking', () => {
        const fiveMinutes = Duration.ofMinutes(5);

        expect(LATER_WITHOUT_ASKING).toEqual(fiveMinutes);
    });
});
