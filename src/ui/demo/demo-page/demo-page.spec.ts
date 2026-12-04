import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import type { Mock } from 'vitest';
import { describe, expect, it, vi } from 'vitest';

import type { DemoControls } from '../../../application-core/demo/demo-controls';
import type { DemoOutcome } from '../../../application-core/demo/demo-outcome';
import type { IOrderSnapshot } from '../../../application-core/orders/order-snapshot';
import { ClockSpeed } from '../../../application-core/system/time/clock-speed';
import { DemoService } from '../../../application/demo/demo-service';
import { SignInCode } from '../../../domain/account/sign-in-code';
import { OrderStatus } from '../../../domain/orders/order-status';
import type { OrderId } from '../../../domain/system/ids/order-id';
import { toOrderId } from '../../../domain/system/ids/order-id';
import { fail, succeed } from '../../../domain/system/results/result';
import { AppReload } from '../../system/app-reload';
import { Button } from '../../system/components/button/button';
import { Chip } from '../../system/components/chip/chip';
import { DemoPage } from './demo-page';
import { DummyMobile, dummyShown } from '../../../domain/system/albania/dummy-phone-numbers';

/** The controls for the extended features, left out: they have their own tests. */
@Component({
    selector: 'app-demo-features',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '',
})
class NoDemoFeatures {
    readonly orderId = input<OrderId | undefined>(undefined);
    readonly revision = input(0);
    readonly orderChanged = output();
    readonly said = output<string>();
}

/** A reload that only counts itself, as the browser's would end the test. */
class CountingReload extends AppReload {
    count = 0;

    reload(): void {
        this.count += 1;
    }
}

const ORDER = toOrderId('order-1');
const DONE: DemoOutcome = succeed(undefined);
const CODE = SignInCode.create({ digits: '482913' });
const SNAPSHOT = {
    order: {
        id: ORDER,
        number: 1042,
        restaurantName: 'Pizzeria Vesa',
        placedAt: { epochMilliseconds: 1 },
    },
    version: { status: () => OrderStatus.Preparing, isActive: () => true },
} as unknown as IOrderSnapshot;

/** The demo controls' calls the tests check. */
interface IRecorded {
    readonly resetDemoData: Mock<() => Promise<void>>;
    readonly setClockSpeed: Mock<(speed: ClockSpeed) => Promise<void>>;
    readonly advanceOrder: Mock<(orderId: OrderId) => Promise<DemoOutcome>>;
    readonly cancelAsSupport: Mock<(orderId: OrderId) => Promise<DemoOutcome>>;
    readonly moveDriverOn: Mock<(orderId: OrderId) => Promise<DemoOutcome>>;
    readonly declineNextOrder: Mock<() => Promise<DemoOutcome>>;
    readonly sendSupportReplyNow: Mock<() => Promise<DemoOutcome>>;
    readonly endSession: Mock<() => Promise<DemoOutcome>>;
    readonly placeSampleOrder: Mock<() => Promise<DemoOutcome>>;
    readonly signInAsDemoCustomer: Mock<() => Promise<DemoOutcome>>;
    readonly fillSampleCart: Mock<() => Promise<DemoOutcome>>;
    readonly emptyCart: Mock<() => Promise<DemoOutcome>>;
    readonly failNextCall: Mock<() => void>;
}

/** Demo controls that record each call, as the page's service sees them, with the calls. */
function recordingControls(): { controls: DemoControls; recorded: IRecorded } {
    let speed: ClockSpeed = ClockSpeed.One;
    let isFailing = false;
    const done = (): Promise<DemoOutcome> => Promise.resolve(DONE);
    const recorded: IRecorded = {
        resetDemoData: vi.fn(() => Promise.resolve()),
        setClockSpeed: vi.fn((next: ClockSpeed) => {
            speed = next;
            return Promise.resolve();
        }),
        advanceOrder: vi.fn(done),
        cancelAsSupport: vi.fn(done),
        declineNextOrder: vi.fn(done),
        moveDriverOn: vi.fn(done),
        sendSupportReplyNow: vi.fn(done),
        endSession: vi.fn(done),
        placeSampleOrder: vi.fn(done),
        signInAsDemoCustomer: vi.fn(done),
        fillSampleCart: vi.fn(done),
        emptyCart: vi.fn(done),
        failNextCall: vi.fn(() => {
            isFailing = true;
        }),
    };
    const controls: DemoControls = {
        ...recorded,
        clockSpeed: () => speed,
        ordersInProgress: () => Promise.resolve([SNAPSHOT]),
        lastSmsCode: () => CODE,
        isNextCallFailing: () => isFailing,
    };
    return { controls, recorded };
}

/** Lets the page settle after its promises. */
async function settled(fixture: ComponentFixture<DemoPage>): Promise<void> {
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
}

/** The page over recording controls, rendered and settled. */
async function renderPage(): Promise<{
    element: HTMLElement;
    recorded: IRecorded;
    fixture: ComponentFixture<DemoPage>;
}> {
    const { controls, recorded } = recordingControls();
    const service = new DemoService(controls);
    TestBed.configureTestingModule({
        providers: [
            provideRouter([]),
            { provide: DemoService, useValue: service },
            { provide: AppReload, useClass: CountingReload },
        ],
    });
    TestBed.overrideComponent(DemoPage, { set: { imports: [Button, Chip, NoDemoFeatures] } });
    const fixture = TestBed.createComponent(DemoPage);
    await settled(fixture);
    const element = fixture.nativeElement as HTMLElement;
    return { element, recorded, fixture };
}

/** The button whose text is this. */
function button(element: HTMLElement, text: string): HTMLButtonElement {
    const buttons = [...element.querySelectorAll('button')];
    return buttons.find((candidate) => candidate.textContent.trim() === text)!;
}

/** Clicks the button whose text is this, and lets the page settle. */
async function click(
    fixture: ComponentFixture<DemoPage>,
    element: HTMLElement,
    text: string,
): Promise<void> {
    const target = button(element, text);
    target.click();
    await settled(fixture);
}

/** The page's status message. */
const statusOf = (element: HTMLElement): string =>
    element.querySelector('[role="status"]')!.textContent.trim();

describe('the demo page', () => {
    it('shows the clock speeds, with 1× pressed', async () => {
        const { element } = await renderPage();

        const pressed = element.querySelector('[aria-pressed="true"]')!;

        const label = pressed.textContent.trim();
        expect(label).toBe('1×');
    });

    it('changes the clock speed', async () => {
        const { element, recorded, fixture } = await renderPage();

        await click(fixture, element, '30×');

        const status = statusOf(element);
        expect(recorded.setClockSpeed).toHaveBeenCalledWith(ClockSpeed.Thirty);
        expect(status).toBe('The clock runs at 30× now.');
    });

    it('lists the orders in progress, the first chosen', async () => {
        const { element } = await renderPage();

        const chosen = button(element, 'UB-1042 · Pizzeria Vesa · Preparing');

        const isPressed = chosen.getAttribute('aria-pressed');
        expect(isPressed).toBe('true');
    });

    it.each([
        ['Advance to the next step', 'advanceOrder'],
        ['Move the driver on', 'moveDriverOn'],
        ['Cancel as support', 'cancelAsSupport'],
    ] as const)('"%s" acts on the chosen order', async (text, control) => {
        const { element, recorded, fixture } = await renderPage();
        await click(fixture, element, 'UB-1042 · Pizzeria Vesa · Preparing');

        await click(fixture, element, text);

        const status = statusOf(element);
        expect(recorded[control]).toHaveBeenCalledWith(ORDER);
        expect(status).toBe(`Done: ${text}.`);
    });

    it.each([
        ['Decline the next order', 'declineNextOrder'],
        ['Send the support reply now', 'sendSupportReplyNow'],
        ['End the session', 'endSession'],
    ] as const)('"%s" acts', async (text, control) => {
        const { element, recorded, fixture } = await renderPage();

        await click(fixture, element, text);

        expect(recorded[control]).toHaveBeenCalledOnce();
    });

    it.each([
        [
            'Place a sample order',
            'placeSampleOrder',
            'Placed a sample order from Pizzeria Vesa. It moves on with the clock.',
        ],
        [
            'Sign in as the demo customer',
            'signInAsDemoCustomer',
            `Signed in as the demo customer, ${dummyShown(DummyMobile.DemoCustomer)}.`,
        ],
        [
            'Fill the sample cart',
            'fillSampleCart',
            'The cart holds the sample cart from Pizzeria Vesa.',
        ],
        ['Empty the cart', 'emptyCart', 'The cart is empty.'],
    ] as const)('"%s" acts and says what it did', async (text, control, message) => {
        const { element, recorded, fixture } = await renderPage();

        await click(fixture, element, text);

        const status = statusOf(element);
        expect(recorded[control]).toHaveBeenCalledOnce();
        expect(status).toBe(message);
    });

    it('says the sample order was not placed while Pizzeria Vesa is closed', async () => {
        const { element, recorded, fixture } = await renderPage();
        const closed: DemoOutcome = fail('restaurant.closed');
        recorded.placeSampleOrder.mockResolvedValueOnce(closed);

        await click(fixture, element, 'Place a sample order');

        const status = statusOf(element);
        expect(status).toBe(
            'Pizzeria Vesa is closed now, so no sample order was placed. Try again while it is open.',
        );
    });

    it('shows the last SMS code', async () => {
        const { element, fixture } = await renderPage();

        await click(fixture, element, 'Show the last SMS code');

        expect(element.textContent).toContain('Last SMS code: 482913');
    });

    it('makes the next call fail, and says so', async () => {
        const { element, recorded, fixture } = await renderPage();

        await click(fixture, element, 'Fail the next call');

        const failButton = button(element, 'Fail the next call');
        expect(recorded.failNextCall).toHaveBeenCalledOnce();
        expect(failButton.disabled).toBe(true);
        expect(element.textContent).toContain('The next backend call will fail with');
    });

    it('asks before resetting, and keeps the data when told to', async () => {
        const { element, recorded, fixture } = await renderPage();

        await click(fixture, element, 'Reset demo data');
        await click(fixture, element, 'Keep the data');

        const resetButton = button(element, 'Reset demo data');
        expect(recorded.resetDemoData).not.toHaveBeenCalled();
        expect(resetButton).toBeDefined();
    });

    it('resets the demo data once confirmed, and reloads the app at Home', async () => {
        const { element, recorded, fixture } = await renderPage();
        const router = TestBed.inject(Router);
        const navigate = vi.spyOn(router, 'navigateByUrl');

        await click(fixture, element, 'Reset demo data');
        await click(fixture, element, 'Reset');

        expect(recorded.resetDemoData).toHaveBeenCalledOnce();
        expect(navigate).toHaveBeenCalledWith('/');
        const reload = TestBed.inject(AppReload) as CountingReload;
        expect(reload.count).toBe(1);
    });
});
