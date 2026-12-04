import { describe, expect, it } from 'vitest';

import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import { ClockSpeed } from '../../application-core/system/time/clock-speed';
import { SignInCode } from '../../domain/account/sign-in-code';
import { OrderStatus } from '../../domain/orders/order-status';
import type { OrderId } from '../../domain/system/ids/order-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { fail, succeed } from '../../domain/system/results/result';
import type { IDemoState } from './demo-view';
import { chosenAfter, demoView, outcomeMessage, sampleOrderMessage } from './demo-view';

const FIRST = toOrderId('order-1');
const SECOND = toOrderId('order-2');

/** An order snapshot with only what the page reads. */
function snapshot(id: OrderId, number: number, status: OrderStatus): IOrderSnapshot {
    return {
        order: { id, number, restaurantName: 'Pizzeria Vesa' },
        version: { status: () => status },
    } as unknown as IOrderSnapshot;
}

const ORDERS = [snapshot(FIRST, 1042, OrderStatus.Preparing), snapshot(SECOND, 1043, 'onTheWay')];

const STATE: IDemoState = {
    speed: ClockSpeed.Ten,
    orders: ORDERS,
    chosenOrderId: SECOND,
    smsCode: undefined,
    isNextCallFailing: false,
};

describe('the demo view', () => {
    it('offers every clock speed, with the current one selected', () => {
        const view = demoView(STATE);

        const labels = view.speeds.map((option) => option.label);
        const selected = view.speeds.filter((option) => option.isSelected);
        expect(labels).toEqual(['1×', '2×', '5×', '10×', '30×']);
        expect(selected).toEqual([
            {
                speed: 10,
                label: '10×',
                name: 'Run the clock at 10 times real time',
                isSelected: true,
            },
        ]);
    });

    it('lists the orders in progress, with the chosen one selected', () => {
        const view = demoView(STATE);

        expect(view.orders).toEqual([
            { orderId: FIRST, label: 'UB-1042 · Pizzeria Vesa · Preparing', isSelected: false },
            { orderId: SECOND, label: 'UB-1043 · Pizzeria Vesa · On the way', isSelected: true },
        ]);
        expect(view.canActOnOrder).toBe(true);
    });

    it('cannot act on an order when none is chosen', () => {
        const view = demoView({ ...STATE, chosenOrderId: undefined });

        expect(view.canActOnOrder).toBe(false);
    });

    it.each([
        [undefined, ''],
        [null, 'No SMS code has been sent since the app started.'],
        [SignInCode.create({ digits: '482913' }), 'Last SMS code: 482913'],
    ])('shows the SMS code %o as "%s"', (smsCode, line) => {
        const view = demoView({ ...STATE, smsCode });

        expect(view.smsCodeLine).toBe(line);
    });

    it('says when the next call will fail', () => {
        const view = demoView({ ...STATE, isNextCallFailing: true });

        expect(view.isNextCallFailing).toBe(true);
    });
});

describe('the order chosen after the list changes', () => {
    it.each([
        ['keeps the chosen order while it is listed', SECOND, SECOND],
        ['chooses the first when the chosen one is gone', toOrderId('gone'), FIRST],
        ['chooses the first when none was chosen', undefined, FIRST],
    ])('%s', (_case, chosen, expected) => {
        const after = chosenAfter(ORDERS, chosen);

        expect(after).toBe(expected);
    });

    it('is none when no order is listed', () => {
        const after = chosenAfter([], FIRST);

        expect(after).toBeUndefined();
    });
});

describe('the message after a control', () => {
    it.each([
        [succeed(undefined), 'Done: Advance.'],
        [
            fail('order.notFound'),
            'Advance failed. There is no such order for the signed-in customer (order.notFound).',
        ],
    ])('says what %o came to', (outcome, message) => {
        const said = outcomeMessage('Advance', outcome);

        expect(said).toBe(message);
    });

    it.each([
        [succeed(undefined), 'The cart is empty.'],
        [fail('storage.full'), 'Empty the cart failed. The fake refused it (storage.full).'],
    ])('says what %o came to in the control’s own words', (outcome, message) => {
        const said = outcomeMessage('Empty the cart', outcome, 'The cart is empty.');

        expect(said).toBe(message);
    });
});

describe('the message after placing the sample order', () => {
    it.each([
        [
            succeed(undefined),
            'Placed a sample order from Pizzeria Vesa. It moves on with the clock.',
        ],
        [
            fail('restaurant.closed'),
            'Pizzeria Vesa is closed now, so no sample order was placed. Try again while it is open.',
        ],
        [
            fail('network.unavailable'),
            'Place a sample order failed. The fake backend could not be reached (network.unavailable).',
        ],
    ])('says what %o came to', (outcome, message) => {
        const said = sampleOrderMessage(outcome);

        expect(said).toBe(message);
    });
});
