import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { MapProvider } from '../../application-core/maps/map-provider';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import { toMetres } from '../../domain/system/places/numbers';
import type { IMapContent } from './map-content';
import { MapViewKind } from './map-view';
import { MapViewHost } from './map-view-host';
import { SyntheticMapView } from './synthetic-map-view';
import { SyntheticMapViewKind } from './synthetic-map-view-kind';
import { TEST_CENTRE, TestMapProvider, testPosition } from './street-map.testing';

const TRACKING: IMapContent = {
    focus: TEST_CENTRE,
    restaurant: testPosition(-100, -50),
    home: testPosition(200, 150),
    driver: testPosition(50, 0),
    route: null,
    travelled: toMetres(0),
};

const EMPTY: IMapContent = { ...TRACKING, restaurant: null, home: null, driver: null };

function configure(): void {
    TestBed.configureTestingModule({
        providers: [
            { provide: MapProvider, useClass: TestMapProvider },
            { provide: MapViewKind, useClass: SyntheticMapViewKind },
        ],
    });
}

interface IRendered {
    readonly element: HTMLElement;
    readonly picked: GeoPoint[];
}

async function render(content: IMapContent, isPickable = false): Promise<IRendered> {
    configure();
    const fixture = TestBed.createComponent(SyntheticMapView);
    fixture.componentRef.setInput('content', content);
    fixture.componentRef.setInput('isPickable', isPickable);
    const picked: GeoPoint[] = [];
    fixture.componentInstance.picked.subscribe((position) => {
        picked.push(position);
    });
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    return { element, picked };
}

const svgOf = (element: HTMLElement): SVGSVGElement => element.querySelector('svg')!;

describe('the synthetic map view', () => {
    it("is one image, named for screen readers, of the city's streets", async () => {
        const { element } = await render(TRACKING);

        const svg = svgOf(element);
        const role = svg.getAttribute('role');
        const label = svg.getAttribute('aria-label');
        const blocks = element.querySelectorAll('rect.block');
        const roads = element.querySelector('path.road.is-main')?.getAttribute('d');
        expect(role).toBe('img');
        expect(label).toBe('Map');
        expect(blocks.length).toBeGreaterThan(0);
        expect(roads).toMatch(/^M/);
    });

    it('draws the park, the Lana and the roundabout', async () => {
        const { element } = await render(TRACKING);

        const parks = element.querySelectorAll('rect.park');
        const water = element.querySelectorAll('path.water');
        const roundabouts = element.querySelectorAll('g.roundabout');
        expect(parks.length).toBeGreaterThan(0);
        expect(water).toHaveLength(1);
        expect(roundabouts).toHaveLength(1);
    });

    it('marks the restaurant, the delivery address and the driver, each named', async () => {
        const { element } = await render(TRACKING);

        const names = ['g.restaurant', 'g.home', 'g.driver'].map(
            (selector) => element.querySelector(`${selector} title`)?.textContent,
        );
        expect(names).toEqual(['Restaurant', 'Delivery address', 'Driver']);
    });

    it('marks nothing when there is nothing to show', async () => {
        const { element } = await render(EMPTY);

        const markers = element.querySelectorAll('g.restaurant, g.home, g.driver');
        expect(markers).toHaveLength(0);
    });

    it('is not tapped into a position unless it is pickable', async () => {
        const { element, picked } = await render(EMPTY);

        const svg = svgOf(element);
        const tap = new MouseEvent('click', { bubbles: true });
        svg.dispatchEvent(tap);

        const tabIndex = svg.getAttribute('tabindex');
        expect(tabIndex).toBeNull();
        expect(picked).toHaveLength(0);
    });

    it('picks the position under a tap when it is pickable', async () => {
        const { element, picked } = await render(EMPTY, true);
        const svg = svgOf(element);
        svg.getBoundingClientRect = (): DOMRect => new DOMRect(0, 0, 390, 440);

        const tap = new MouseEvent('click', { bubbles: true, clientX: 195, clientY: 220 });
        svg.dispatchEvent(tap);

        const [position] = picked;
        expect(position?.latitude).toBeCloseTo(TEST_CENTRE.latitude, 6);
        expect(position?.longitude).toBeCloseTo(TEST_CENTRE.longitude, 6);
    });

    it('picks its focus at a key press when it is pickable', async () => {
        const { element, picked } = await render(EMPTY, true);
        const svg = svgOf(element);

        const press = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true });
        svg.dispatchEvent(press);

        const tabIndex = svg.getAttribute('tabindex');
        expect(tabIndex).toBe('0');
        expect(picked).toEqual([TEST_CENTRE]);
    });
});

describe('the map view holder', () => {
    it('draws the map with the bound map view, passing what it shows on', async () => {
        configure();
        const fixture = TestBed.createComponent(MapViewHost);
        fixture.componentRef.setInput('content', TRACKING);
        fixture.componentRef.setInput('label', 'Driver on the way');
        const picked: GeoPoint[] = [];
        fixture.componentInstance.picked.subscribe((position) => {
            picked.push(position);
        });
        fixture.componentRef.setInput('isPickable', true);
        await fixture.whenStable();
        await fixture.whenStable();

        const element = fixture.nativeElement as HTMLElement;
        const svg = svgOf(element);
        const press = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true });
        svg.dispatchEvent(press);
        const label = svg.getAttribute('aria-label');
        expect(label).toBe('Driver on the way');
        expect(picked).toEqual([TEST_CENTRE]);
    });
});
