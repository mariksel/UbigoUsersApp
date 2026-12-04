import type { DemoOutcome } from '../../application-core/demo/demo-outcome';
import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import type { ClockSpeed } from '../../application-core/system/time/clock-speed';
import { CLOCK_SPEEDS } from '../../application-core/system/time/clock-speed';
import type { SignInCode } from '../../domain/account/sign-in-code';
import { OrderFailure } from '../../domain/orders/order-failure';
import type { OrderId } from '../../domain/system/ids/order-id';
import { orderNumberText } from '../orders/order-format';
import { TEXT } from '../system/text/text';
import { refusalSentence } from './refusal-sentence';

/** A clock speed as the page offers it. */
export interface ISpeedOption {
    /** The speed. */
    readonly speed: ClockSpeed;
    /** Its short label: `10×`. */
    readonly label: string;
    /** Its accessible name. */
    readonly name: string;
    /** Whether the clock runs at it. */
    readonly isSelected: boolean;
}

/** An order in progress as the page lists it. */
export interface IOrderOption {
    /** The order. */
    readonly orderId: OrderId;
    /**
     * Its number, as the orders screens write it, its restaurant and its status:
     * `UB-1042 · Pizzeria Vesa · Preparing`.
     */
    readonly label: string;
    /** Whether it is the chosen order. */
    readonly isSelected: boolean;
}

/** What the page shows, worked out from its state. */
export interface IDemoView {
    /** The clock speeds, slowest first. */
    readonly speeds: readonly ISpeedOption[];
    /** The orders in progress, the newest first. */
    readonly orders: readonly IOrderOption[];
    /** Whether an order is chosen, so the order controls can act. */
    readonly canActOnOrder: boolean;
    /** The last SMS code's line, once asked for; empty before. */
    readonly smsCodeLine: string;
    /** Whether the next backend call will fail. */
    readonly isNextCallFailing: boolean;
}

/** The page's state. */
export interface IDemoState {
    /** How fast the clock runs. */
    readonly speed: ClockSpeed;
    /** The orders in progress. */
    readonly orders: readonly IOrderSnapshot[];
    /** The chosen order, if any. */
    readonly chosenOrderId: OrderId | undefined;
    /** The last SMS code once asked for: undefined before, null when there is none. */
    readonly smsCode: SignInCode | null | undefined;
    /** Whether the next backend call will fail. */
    readonly isNextCallFailing: boolean;
}

/** An order's line in the list. */
function orderOption(snapshot: IOrderSnapshot, chosen: OrderId | undefined): IOrderOption {
    const { order, version } = snapshot;
    const status = version.status();
    const statusText = TEXT.orders.status[status];
    const number = orderNumberText(order);
    const label = TEXT.demo.orders.label(number, order.restaurantName, statusText);
    return { orderId: order.id, label, isSelected: order.id === chosen };
}

/** The line that shows the last SMS code. */
function smsCodeLine(code: SignInCode | null | undefined): string {
    if (code === undefined) {
        return '';
    }
    return code === null ? TEXT.demo.account.noSmsCode : TEXT.demo.account.smsCode(code.digits);
}

/** What the demo page shows for its state. */
export function demoView(state: IDemoState): IDemoView {
    const speeds = CLOCK_SPEEDS.map((speed) => ({
        speed,
        label: TEXT.demo.clock.speed(speed),
        name: TEXT.demo.clock.speedLabel(speed),
        isSelected: speed === state.speed,
    }));
    const orders = state.orders.map((snapshot) => orderOption(snapshot, state.chosenOrderId));
    return {
        speeds,
        orders,
        canActOnOrder: orders.some((order) => order.isSelected),
        smsCodeLine: smsCodeLine(state.smsCode),
        isNextCallFailing: state.isNextCallFailing,
    };
}

/** The order chosen after the list changes: the same one if still listed, else the first. */
export function chosenAfter(
    orders: readonly IOrderSnapshot[],
    chosen: OrderId | undefined,
): OrderId | undefined {
    const isStillListed = orders.some((snapshot) => snapshot.order.id === chosen);
    return isStillListed ? chosen : orders[0]?.order.id;
}

/**
 * What the page says after a control acted: what it did, in its own words when it has them, or
 * why it failed, in plain words with the failure code after them.
 */
export function outcomeMessage(
    control: string,
    outcome: DemoOutcome,
    done: string = TEXT.demo.outcome.done(control),
): string {
    if (outcome.isOk) {
        return done;
    }
    const sentence = refusalSentence(outcome.code);
    return TEXT.demo.outcome.failed(control, sentence, outcome.code);
}

/**
 * What the page says after placing the sample order: that it was placed, that Pizzeria Vesa is
 * closed, so there is no order to act on (FND-51), or why else it failed.
 */
export function sampleOrderMessage(outcome: DemoOutcome): string {
    if (!outcome.isOk && outcome.code === OrderFailure.RestaurantClosed) {
        return TEXT.demo.outcome.sampleClosed;
    }
    return outcomeMessage(TEXT.demo.orders.placeSample, outcome, TEXT.demo.outcome.samplePlaced);
}
