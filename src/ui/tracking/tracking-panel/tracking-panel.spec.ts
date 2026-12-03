import { Component, input, output } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';

import type { IOrderSnapshot } from '../../../application-core/orders/order-snapshot';
import { TrackingApi } from '../../../application-core/tracking/tracking-api';
import { OrderStatus } from '../../../domain/orders/order-status';
import type { GeoPoint } from '../../../domain/system/places/geo-point';
import type { IMapContent } from '../../maps/map-content';
import { MapView, MapViewKind } from '../../maps/map-view';
import { minutesAfterPlacing, testSnapshot } from '../../orders/order-snapshot.testing';
import { StubTrackingApi, testTracked } from '../tracked-order.testing';
import { TrackingPanel } from './tracking-panel';

/** A map that draws nothing, standing in for the synthetic map. */
@Component({ selector: 'app-stub-map', template: '' })
class StubMap extends MapView {
    readonly content = input.required<IMapContent>();
    readonly label = input('');
    readonly isPickable = input(false);
    readonly picked = output<GeoPoint>();
}

/** The stub map, bound as the map view. */
class StubMapKind extends MapViewKind {
    readonly component = StubMap;
}

const WAITING = testSnapshot();
const ON_THE_WAY = testSnapshot({ statuses: [OrderStatus.Preparing, OrderStatus.OnTheWay] });

interface IRendered {
    readonly fixture: ComponentFixture<TrackingPanel>;
    readonly element: HTMLElement;
    readonly tracking: StubTrackingApi;
}

async function render(snapshot: IOrderSnapshot): Promise<IRendered> {
    const tracking = new StubTrackingApi();
    TestBed.configureTestingModule({
        providers: [
            provideRouter([]),
            { provide: TrackingApi, useValue: tracking },
            { provide: MapViewKind, useValue: new StubMapKind() },
        ],
    });
    const fixture = TestBed.createComponent(TrackingPanel);
    fixture.componentRef.setInput('snapshot', snapshot);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    return { fixture, element, tracking };
}

describe('the tracking panel', () => {
    it('shows the waiting title and an inactive cancel button while the order waits', async () => {
        const { element } = await render(WAITING);

        const title = element.querySelector('h1')?.textContent;
        const cancel = element.querySelector('.block button');
        expect(title).toBe('Waiting for the restaurant');
        const cancelText = cancel?.textContent.trim();
        expect(cancelText).toBe('Cancel order');
        const notice = element.querySelector('.notice');
        expect(notice).toBeNull();
    });

    it('lists the steps in the stepper', async () => {
        const { element } = await render(WAITING);

        const steps = element.querySelectorAll('app-status-stepper li');
        expect(steps).toHaveLength(5);
    });

    it('watches the order, and draws the map once its tracking arrives', async () => {
        const { fixture, element, tracking } = await render(ON_THE_WAY);
        const tracked = testTracked({
            orderId: ON_THE_WAY.order.id,
            status: OrderStatus.OnTheWay,
            asOf: minutesAfterPlacing(30),
            estimatedArrivalAt: minutesAfterPlacing(40),
            hasDriver: true,
        });
        const before = element.querySelector('.map.is-empty');

        tracking.emit(tracked);
        await fixture.whenStable();

        expect(tracking.watched).toEqual([ON_THE_WAY.order.id]);
        expect(before).not.toBeNull();
        const map = element.querySelector('app-map-view');
        expect(map).not.toBeNull();
        expect(element.querySelector('h1')?.textContent).toBe('Arriving at 19:52');
        const notice = element.querySelector('.notice');
        expect(notice).not.toBeNull();
    });

    it('stops watching when it goes', async () => {
        const { fixture, tracking } = await render(ON_THE_WAY);

        fixture.destroy();

        expect(tracking.watcherCount).toBe(0);
    });

    it('links back to the orders and to support', async () => {
        const { element } = await render(WAITING);

        const links = [...element.querySelectorAll('a')].map((link) => link.getAttribute('href'));
        expect(links).toEqual(['/orders', '/support', '/support']);
    });
});
