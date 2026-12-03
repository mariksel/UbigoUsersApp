import { describe, expect, it } from 'vitest';

import { MapPoint } from '../../domain/maps/map-point';
import { PlotKind } from '../../domain/maps/plot-kind';
import { StreetKind } from '../../domain/maps/street-kind';
import { GeoPoint } from '../../domain/system/places/geo-point';
import { CITY_PLANS } from './city-plans';
import { isInCity, syntheticMapOf } from './synthetic-grid';

const TIRANA = CITY_PLANS[0]!;
const DURRES = CITY_PLANS[1]!;
const CITIES_AND_PLANS = CITY_PLANS.map((plan) => [plan.city, plan] as const);

describe("Tirana's synthetic map", () => {
    const map = syntheticMapOf(TIRANA);
    const projection = map.projection();

    it('has its main roads first, as the mockups show them', () => {
        const mains = map.streets
            .filter((street) => street.kind === StreetKind.Main)
            .map((street) => street.name)
            .toArray();

        expect(mains).toEqual(['Rruga Myslym Shyri', 'Rruga e Kavajës', 'Rruga e Durrësit']);
    });

    it('has a grid of side streets, each with its own name', () => {
        const names = map.streets.map((street) => street.name);

        const distinct = names.toSet();
        expect(names.size).toBe(47);
        expect(distinct.size).toBe(47);
    });

    it('fills the grid with blocks and some parks', () => {
        const parks = map.plots.filter((plot) => plot.kind === PlotKind.Park);

        expect(map.plots.size).toBe(480);
        expect(parks.size).toBeGreaterThan(7);
        expect(parks.size).toBeLessThan(60);
    });

    it('has the park beside the main crossing, as in the mockups', () => {
        const inPark = MapPoint.at(-100, 85);
        const position = projection.toGeoPoint(inPark);

        const plot = map.plots.find(
            (candidate) =>
                position.latitude < candidate.northWest.latitude &&
                position.latitude > candidate.southEast.latitude &&
                position.longitude > candidate.northWest.longitude &&
                position.longitude < candidate.southEast.longitude,
        );

        expect(plot?.kind).toBe(PlotKind.Park);
    });

    it('has the Lana across it to the south', () => {
        const river = map.waters.first()!;
        const start = river.course.first()!;

        const point = projection.toMapPoint(start);

        expect(river.name).toBe('Lana');
        expect(point.x).toBeCloseTo(-2000, 3);
        expect(point.y).toBeGreaterThan(500);
    });

    it('has a roundabout where the main roads cross', () => {
        const roundabouts = map.roundabouts.toArray();

        expect(roundabouts).toEqual([TIRANA.centre]);
    });

    it('is the same every time it is drawn', () => {
        const again = syntheticMapOf(TIRANA);

        expect(again).toEqual(map);
    });
});

describe("another city's synthetic map", () => {
    const map = syntheticMapOf(DURRES);

    it('is a smaller town grid with its own main roads and no river', () => {
        const mains = map.streets
            .filter((street) => street.kind === StreetKind.Main)
            .map((street) => street.name)
            .toArray();

        expect(mains).toEqual(['Bulevardi Qendror', 'Rruga Kryesore']);
        expect(map.streets.size).toBe(34);
        expect(map.waters.size).toBe(0);
    });
});

describe('whether a position is in a city', () => {
    it.each([
        ['the centre of Tirana', GeoPoint.at(41.3265, 19.8125), true],
        ['the Grand Park lake', GeoPoint.at(41.317, 19.808), true],
        ['Durrës', GeoPoint.at(41.3233, 19.4547), false],
        ['the far edge of Tirana', GeoPoint.at(41.3265, 19.86), false],
    ])('%s is in Tirana: %s', (_place, position, isInside) => {
        const isIn = isInCity(TIRANA, position);

        expect(isIn).toBe(isInside);
    });

    it.each(CITIES_AND_PLANS)('no other city overlaps %s', (_city, plan) => {
        const others = CITY_PLANS.filter(
            (other) => other !== plan && isInCity(other, plan.centre),
        );

        expect(others).toEqual([]);
    });
});
