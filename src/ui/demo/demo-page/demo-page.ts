import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import { Router } from '@angular/router';

import type { DemoOutcome } from '../../../application-core/demo/demo-outcome';
import type { IOrderSnapshot } from '../../../application-core/orders/order-snapshot';
import { ClockSpeed } from '../../../application-core/system/time/clock-speed';
import { DemoService } from '../../../application/demo/demo-service';
import type { SignInCode } from '../../../domain/account/sign-in-code';
import type { OrderId } from '../../../domain/system/ids/order-id';
import { Button } from '../../system/components/button/button';
import { ButtonVariant } from '../../system/components/button/button-look';
import { AppReload } from '../../system/app-reload';
import { Chip } from '../../system/components/chip/chip';
import { TEXT } from '../../system/text/text';
import { DemoFeatures } from '../demo-features/demo-features';
import { chosenAfter, demoView, outcomeMessage, sampleOrderMessage } from '../demo-view';

/**
 * The demo controls of the fake backend, at `/demo` (docs/design/modules/demo.md,
 * docs/design/ui/README.md#demo-controls): reset the demo data, the clock's speed, the order
 * controls and a sample order, the support reply, signing the demo customer in, the last SMS code,
 * ending the session, filling and emptying the sample cart, failing the next call, and the
 * controls for the extended features (`DemoFeatures`). It exists only while the fakes are bound.
 */
@Component({
    selector: 'app-demo-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Button, Chip, DemoFeatures],
    templateUrl: './demo-page.html',
    styleUrl: './demo-page.css',
})
export class DemoPage implements OnInit {
    private readonly demo = inject(DemoService);
    private readonly router = inject(Router);
    private readonly appReload = inject(AppReload);
    private readonly speed = signal<ClockSpeed>(ClockSpeed.One);
    private readonly orders = signal<readonly IOrderSnapshot[]>([]);
    private readonly smsCode = signal<SignInCode | null | undefined>(undefined);
    private readonly isNextCallFailing = signal(false);
    protected readonly chosenOrderId = signal<OrderId | undefined>(undefined);
    /** Counts the page's readings of the orders, so the feature controls read theirs again. */
    protected readonly readings = signal(0);
    protected readonly heading = TEXT.pages.demo;
    protected readonly text = TEXT.demo;
    protected readonly secondary = ButtonVariant.Secondary;
    protected readonly outline = ButtonVariant.Outline;
    protected readonly danger = ButtonVariant.Danger;
    protected readonly isConfirmingReset = signal(false);
    protected readonly isBusy = signal(false);
    protected readonly message = signal('');
    protected readonly view = computed(() =>
        demoView({
            speed: this.speed(),
            orders: this.orders(),
            chosenOrderId: this.chosenOrderId(),
            smsCode: this.smsCode(),
            isNextCallFailing: this.isNextCallFailing(),
        }),
    );

    ngOnInit(): void {
        const speed = this.demo.clockSpeed();
        const isNextCallFailing = this.demo.isNextCallFailing();
        this.speed.set(speed);
        this.isNextCallFailing.set(isNextCallFailing);
        void this.refreshOrders();
    }

    protected async setSpeed(speed: ClockSpeed): Promise<void> {
        await this.demo.setClockSpeed(speed);
        const message = TEXT.demo.outcome.speedSet(speed);
        this.speed.set(speed);
        this.message.set(message);
    }

    protected chooseOrder(orderId: OrderId): void {
        this.chosenOrderId.set(orderId);
    }

    protected async refreshOrders(): Promise<void> {
        const orders = await this.demo.ordersInProgress();
        const chosen = this.chosenOrderId();
        const stillChosen = chosenAfter(orders, chosen);
        this.orders.set(orders);
        this.chosenOrderId.set(stillChosen);
        this.readings.update((count) => count + 1);
    }

    protected async advanceOrder(): Promise<void> {
        await this.actOnChosenOrder(TEXT.demo.orders.advance, (orderId) =>
            this.demo.advanceOrder(orderId),
        );
    }

    protected async cancelAsSupport(): Promise<void> {
        await this.actOnChosenOrder(TEXT.demo.orders.cancelAsSupport, (orderId) =>
            this.demo.cancelAsSupport(orderId),
        );
    }

    protected async moveDriverOn(): Promise<void> {
        await this.actOnChosenOrder(TEXT.demo.orders.moveDriverOn, (orderId) =>
            this.demo.moveDriverOn(orderId),
        );
    }

    protected async declineNextOrder(): Promise<void> {
        await this.act(TEXT.demo.orders.declineNext, () => this.demo.declineNextOrder());
    }

    protected async placeSampleOrder(): Promise<void> {
        await this.whileBusy(async () => {
            const outcome = await this.demo.placeSampleOrder();
            const message = sampleOrderMessage(outcome);
            this.message.set(message);
        });
        this.chosenOrderId.set(undefined);
        await this.refreshOrders();
    }

    protected async sendSupportReplyNow(): Promise<void> {
        await this.act(TEXT.demo.support.sendReplyNow, () => this.demo.sendSupportReplyNow());
    }

    protected async signInAsDemoCustomer(): Promise<void> {
        await this.act(
            TEXT.demo.account.signInAsDemo,
            () => this.demo.signInAsDemoCustomer(),
            TEXT.demo.outcome.signedIn,
        );
        await this.refreshOrders();
    }

    protected async fillSampleCart(): Promise<void> {
        await this.act(
            TEXT.demo.cart.fillSample,
            () => this.demo.fillSampleCart(),
            TEXT.demo.outcome.cartFilled,
        );
    }

    protected async emptyCart(): Promise<void> {
        await this.act(
            TEXT.demo.cart.empty,
            () => this.demo.emptyCart(),
            TEXT.demo.outcome.cartEmptied,
        );
    }

    protected async endSession(): Promise<void> {
        await this.act(TEXT.demo.account.endSession, () => this.demo.endSession());
        await this.refreshOrders();
    }

    protected showSmsCode(): void {
        const code = this.demo.lastSmsCode();
        this.smsCode.set(code ?? null);
    }

    protected failNextCall(): void {
        this.demo.failNextCall();
        this.isNextCallFailing.set(true);
        this.message.set(TEXT.demo.outcome.failNextArmed);
    }

    protected askToReset(): void {
        this.isConfirmingReset.set(true);
    }

    protected keepData(): void {
        this.isConfirmingReset.set(false);
    }

    protected async reset(): Promise<void> {
        this.isBusy.set(true);
        try {
            await this.demo.resetDemoData();
            this.isConfirmingReset.set(false);
            await this.router.navigateByUrl('/');
            this.appReload.reload();
        } finally {
            this.isBusy.set(false);
        }
    }

    private async actOnChosenOrder(
        control: string,
        action: (orderId: OrderId) => Promise<DemoOutcome>,
    ): Promise<void> {
        const orderId = this.chosenOrderId();
        if (orderId === undefined) {
            return;
        }
        await this.act(control, () => action(orderId));
        await this.refreshOrders();
    }

    private async act(
        control: string,
        action: () => Promise<DemoOutcome>,
        done?: string,
    ): Promise<void> {
        await this.whileBusy(async () => {
            const outcome = await action();
            const message = outcomeMessage(control, outcome, done);
            this.message.set(message);
        });
    }

    /** Does some work with the controls disabled until it ends. */
    private async whileBusy(work: () => Promise<void>): Promise<void> {
        this.isBusy.set(true);
        try {
            await work();
        } finally {
            this.isBusy.set(false);
        }
    }
}
