import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { Route } from '../../domain/maps/route';
import { toMetres } from '../../domain/system/places/numbers';
import { Duration } from '../../domain/system/time/duration';
import type { IMapContent } from './map-content';
import { TEST_CENTRE, testPosition, testStreetMap } from './street-map.testing';
import { labelTransform, sceneOf, translate, viewBoxAttribute } from './synthetic-scene';

const MAP = testStreetMap();
const NOTHING: IMapContent = {
    focus: TEST_CENTRE,
    restaurant: null,
    home: null,
    driver: null,
    route: null,
    travelled: toMetres(0),
};

const ROUTE_POINTS = List([
    [-100, -50],
    [-100, 0],
    [200, 0],
    [200, 150],
] as const).map(([x, y]) => testPosition(x, y));
const ROUTE = Route.create({ points: ROUTE_POINTS, rideTime: Duration.ofSeconds(80) });

const TRACKING: IMapContent = {
    focus: testPosition(200, 150),
    restaurant: testPosition(-100, -50),
    home: testPosition(200, 150),
    driver: testPosition(50, 0),
    route: ROUTE,
    travelled: toMetres(200),
};

describe('the synthetic scene', () => {
    it('views a phone-sized part of the map about the focus when it shows nothing else', () => {
        const scene = sceneOf(MAP, NOTHING);

        expect(scene.viewBox).toEqual({ x: -195, y: -220, width: 390, height: 440 });
    });

    it('fits the restaurant, the address, the driver and the route', () => {
        const scene = sceneOf(MAP, TRACKING);

        const { x, y, width, height } = scene.viewBox;
        expect(x).toBeLessThan(-65 - 80);
        expect(x + width).toBeGreaterThan(130 + 80);
        expect(y).toBeLessThan(-32.5 - 80);
        expect(y + height).toBeGreaterThan(97.5 + 80);
    });

    it('draws the map around the view, to fill an element three times as wide or as tall', () => {
        const scene = sceneOf(MAP, NOTHING);

        expect(scene.drawnArea).toEqual({ x: -660, y: -585, width: 1320, height: 1170 });
    });

    it('draws the plots in view, parks apart, and leaves out those far away', () => {
        const scene = sceneOf(MAP, NOTHING);

        const parks = scene.plots.filter((plot) => plot.isPark).map((plot) => plot.id);
        expect(scene.plots).toHaveLength(4);
        expect(parks).toEqual(['plot-1']);
    });

    it('splits blocks with land, but not parks', () => {
        const scene = sceneOf(MAP, NOTHING);

        const split = scene.dividers.map((divider) => divider.id);
        expect(split).toEqual(['plot-0-down', 'plot-2-down', 'plot-2-across']);
    });

    it('draws the side streets and the main roads apart', () => {
        const scene = sceneOf(MAP, NOTHING);

        expect(scene.mainRoads).toBe('M0 -650L0 650M-650 0L650 0M-650 -390L0 0');
        expect(scene.streets).toBe('M130 -650L130 650M-650 110.5L650 110.5');
    });

    it('draws the river and the roundabout', () => {
        const scene = sceneOf(MAP, NOTHING);

        expect(scene.waters).toEqual(['M-650 162.5L0 169L650 162.5']);
        expect(scene.roundabouts).toEqual([{ x: 0, y: 0 }]);
    });

    it('names the main roads along them, and the river, but not the slanting road', () => {
        const scene = sceneOf(MAP, NOTHING);

        const names = scene.labels.map((label) => [label.text, label.angle]);
        expect(names).toEqual([
            ['Rruga Myslym Shyri', 90],
            ['Rruga e Kavajës', 0],
            ['Lana', 0],
        ]);
    });

    it('moves a road name along its road when a marker is on it', () => {
        const onTheName = {
            ...NOTHING,
            restaurant: testPosition(-160, 40),
            home: testPosition(300, 40),
        };

        const scene = sceneOf(MAP, onTheName);

        const name = scene.labels.find((label) => label.text === 'Rruga e Kavajës');
        expect(name?.at.x).toBeCloseTo(-74);
        expect(name?.at.y).toBeCloseTo(24);
    });

    it('moves a name down its road to the nearest clear place when a marker is on it', () => {
        const onTheName = { ...NOTHING, driver: testPosition(30, 120) };

        const scene = sceneOf(MAP, onTheName);

        const name = scene.labels.find((label) => label.text === 'Rruga Myslym Shyri');
        expect(name?.at.x).toBeCloseTo(14);
        expect(name?.at.y).toBeCloseTo(118);
    });

    it('keeps every name clear of the restaurant, the address and the driver', () => {
        const scene = sceneOf(MAP, TRACKING);

        const places = scene.labels.map((label) => [label.text, label.at]);
        expect(places).toEqual([
            ['Rruga Myslym Shyri', { x: 14, y: 54.5 }],
            ['Rruga e Kavajës', { x: -132.5, y: 24 }],
            ['Lana', { x: 0, y: 173 }],
        ]);
    });

    it('leaves out a name a marker would hide', () => {
        const onTheRiver = { ...NOTHING, home: testPosition(15, 254) };

        const scene = sceneOf(MAP, onTheRiver);

        const names = scene.labels.map((label) => label.text);
        expect(names).not.toContain('Lana');
    });

    it('leaves out a river out of view', () => {
        const far = { ...NOTHING, focus: testPosition(0, -900) };

        const scene = sceneOf(MAP, far);

        const names = scene.labels.map((label) => label.text);
        expect(names).not.toContain('Lana');
    });

    it('draws the route ridden dotted and the rest solid, cut at the driver', () => {
        const scene = sceneOf(MAP, TRACKING);

        expect(scene.travelledRoute).toBe('M-65 -32.5L-65 0L32.5 0');
        expect(scene.remainingRoute).toBe('M32.5 0L130 0L130 97.5');
    });

    it('draws no route before there is one', () => {
        const scene = sceneOf(MAP, NOTHING);

        expect(scene.travelledRoute).toBe('');
        expect(scene.remainingRoute).toBe('');
    });

    it('draws nothing ridden at the start of the route', () => {
        const start = { ...TRACKING, travelled: toMetres(0) };

        const scene = sceneOf(MAP, start);

        expect(scene.travelledRoute).toBe('M-65 -32.5L-65 -32.5');
        expect(scene.remainingRoute).toBe('M-65 -32.5L-65 0L130 0L130 97.5');
    });

    it('places the restaurant, the address and the driver', () => {
        const scene = sceneOf(MAP, TRACKING);

        const placed = [scene.restaurant, scene.home, scene.driver].map((point) =>
            point === null ? null : translate(point),
        );
        expect(placed).toEqual([
            'translate(-65 -32.5)',
            'translate(130 97.5)',
            'translate(32.5 0)',
        ]);
    });

    it('places no markers when there are none', () => {
        const scene = sceneOf(MAP, NOTHING);

        expect([scene.restaurant, scene.home, scene.driver]).toEqual([null, null, null]);
    });

    it('writes its view box and label turns as SVG takes them', () => {
        const scene = sceneOf(MAP, NOTHING);
        const [label] = scene.labels;

        const box = viewBoxAttribute(scene.viewBox);
        const turn = labelTransform(label!);

        expect(box).toBe('-195 -220 390 440');
        expect(turn).toBe('rotate(90 14 22)');
    });
});
