import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { City } from '../system/albania/city';
import { GeoPoint } from '../system/places/geo-point';
import { toMetres } from '../system/places/numbers';
import { Duration } from '../system/time/duration';
import { LocalProjection } from './local-projection';
import { MapPoint } from './map-point';
import { toMetresPerSecond, toOffsetMetres } from './numbers';
import { Plot } from './plot';
import { PlotKind } from './plot-kind';
import { Route } from './route';
import { Street } from './street';
import { StreetKind } from './street-kind';
import { StreetMap } from './street-map';
import { Water } from './water';

const TIRANA = GeoPoint.at(41.3265, 19.8125);
const PROJECTION = LocalProjection.create({ origin: TIRANA });

/** A position a number of metres east and south of central Tirana. */
function at(x: number, y: number): GeoPoint {
    const point = MapPoint.at(x, y);
    return PROJECTION.toGeoPoint(point);
}

describe("maps' numbers", () => {
    it.each([-3.5, 0, 12])('takes %s as an offset', (value) => {
        const offset = toOffsetMetres(value);

        expect(offset).toBe(value);
    });

    it.each([Number.NaN, Number.POSITIVE_INFINITY])('refuses %s as an offset', (value) => {
        const make = (): number => toOffsetMetres(value);

        expect(make).toThrow(RangeError);
    });

    it.each([0, -1, Number.NaN])('refuses %s as a speed', (value) => {
        const make = (): number => toMetresPerSecond(value);

        expect(make).toThrow(RangeError);
    });

    it('takes a speed above 0', () => {
        const speed = toMetresPerSecond(6.5);

        expect(speed).toBe(6.5);
    });
});

describe('a point on the plane', () => {
    it('is made from its offsets', () => {
        const x = toOffsetMetres(3);
        const y = toOffsetMetres(-4);

        const point = MapPoint.create({ x, y });

        expect(point).toMatchObject({ x: 3, y: -4 });
    });

    it('measures the distance to another', () => {
        const origin = MapPoint.at(0, 0);
        const other = MapPoint.at(3, 4);

        const distance = origin.distanceTo(other);

        expect(distance).toBe(5);
    });

    it('finds a point part of the way to another', () => {
        const origin = MapPoint.at(0, 0);
        const other = MapPoint.at(10, -20);

        const point = origin.towards(other, 0.25);

        expect(point).toMatchObject({ x: 2.5, y: -5 });
    });

    it.each([
        [1, 2, true],
        [1, 3, false],
        [0, 2, false],
    ])('compares with %s, %s', (x, y, isSame) => {
        const point = MapPoint.at(1, 2);
        const other = MapPoint.at(x, y);

        const isEqual = point.equals(other);

        expect(isEqual).toBe(isSame);
    });
});

describe('the local projection', () => {
    it('puts its origin at 0, 0', () => {
        const point = PROJECTION.toMapPoint(TIRANA);

        expect(point.x).toBeCloseTo(0, 6);
        expect(point.y).toBeCloseTo(0, 6);
    });

    it.each([
        [100, 0],
        [0, 100],
        [-1500, 2200],
    ])('lays a point %s m east and %s m south where it measures that far', (x, y) => {
        const position = at(x, y);

        const distance = TIRANA.straightLineMetresTo(position);

        const expected = Math.hypot(x, y);
        expect(distance).toBeCloseTo(expected, 0);
    });

    it('converts a position to the plane and back to where it was', () => {
        const position = GeoPoint.at(41.3218, 19.8131);

        const point = PROJECTION.toMapPoint(position);
        const back = PROJECTION.toGeoPoint(point);

        expect(back.latitude).toBeCloseTo(position.latitude, 9);
        expect(back.longitude).toBeCloseTo(position.longitude, 9);
    });

    it('puts north up and east right', () => {
        const north = GeoPoint.at(41.33, 19.8125);
        const east = GeoPoint.at(41.3265, 19.82);

        const northPoint = PROJECTION.toMapPoint(north);
        const eastPoint = PROJECTION.toMapPoint(east);

        expect(northPoint.y).toBeLessThan(0);
        expect(eastPoint.x).toBeGreaterThan(0);
    });
});

describe('the parts of a map', () => {
    it('names its streets', () => {
        const make = (): Street =>
            Street.create({ name: ' ', kind: StreetKind.Side, start: TIRANA, end: TIRANA });

        expect(make).toThrow(RangeError);
    });

    it('runs a plot from north-west to south-east', () => {
        const northWest = at(0, 0);
        const southEast = at(100, 100);

        const plot = Plot.create({ kind: PlotKind.Park, northWest, southEast });

        expect(plot).toMatchObject({ kind: PlotKind.Park, northWest, southEast });
    });

    it.each([
        [100, 0],
        [0, 100],
    ])('refuses a plot whose corners are the wrong way round', (x, y) => {
        const northWest = at(x, y);
        const southEast = at(100 - x, 100 - y);

        const make = (): Plot => Plot.create({ kind: PlotKind.Block, northWest, southEast });

        expect(make).toThrow(RangeError);
    });

    it('runs a river through two positions at least', () => {
        const course = List.of(TIRANA);

        const make = (): Water => Water.create({ name: 'Lana', course });

        expect(make).toThrow(RangeError);
    });
});

describe('a street map', () => {
    const northWest = at(-1000, -1000);
    const southEast = at(1000, 1000);
    const map = StreetMap.create({
        city: City.Tirana,
        centre: TIRANA,
        northWest,
        southEast,
        streets: List(),
        plots: List(),
        waters: List(),
        roundabouts: List(),
    });

    it.each([
        [0, 0, true],
        [999, -999, true],
        [1001, 0, false],
        [0, -1001, false],
        [-1001, 0, false],
        [0, 1001, false],
    ])('holds %s, %s: %s', (x, y, isInside) => {
        const position = at(x, y);

        const isContained = map.contains(position);

        expect(isContained).toBe(isInside);
    });

    it('lays itself flat about its centre', () => {
        const projection = map.projection();

        expect(projection.origin).toBe(TIRANA);
    });

    it('refuses an area whose corners are the wrong way round', () => {
        const make = (): StreetMap =>
            StreetMap.create({
                city: City.Tirana,
                centre: TIRANA,
                northWest: southEast,
                southEast: northWest,
                streets: List(),
                plots: List(),
                waters: List(),
                roundabouts: List(),
            });

        expect(make).toThrow(RangeError);
    });
});

describe('a route', () => {
    const corner = at(300, 0);
    const end = at(300, 400);
    const route = Route.create({
        points: List.of(TIRANA, corner, end),
        rideTime: Duration.ofSeconds(100),
    });

    it('runs through one position at least', () => {
        const make = (): Route => Route.create({ points: List(), rideTime: Duration.none });

        expect(make).toThrow(RangeError);
    });

    it('starts and ends where its positions do', () => {
        const start = route.start();
        const last = route.end();

        expect(start).toBe(TIRANA);
        expect(last).toBe(end);
    });

    it('measures its length along its turns', () => {
        const length = route.length();

        expect(length).toBeCloseTo(700, 0);
    });

    it.each([
        [0, 0],
        [50, 350],
        [100, 700],
        [500, 700],
    ])('after %s s of riding, is %s m along', (seconds, metres) => {
        const ridden = Duration.ofSeconds(seconds);

        const distance = route.distanceAfter(ridden);

        expect(distance).toBeCloseTo(metres, 0);
    });

    it.each([
        [0, 0, 0],
        [150, 150, 0],
        [300, 300, 0],
        [500, 300, 200],
        [700, 300, 400],
        [900, 300, 400],
    ])('%s m along, is %s m east and %s m south', (metres, x, y) => {
        const distance = toMetres(metres);

        const position = route.pointAlong(distance);

        const point = PROJECTION.toMapPoint(position);
        expect(point.x).toBeCloseTo(x, 0);
        expect(point.y).toBeCloseTo(y, 0);
    });

    it('finds where the driver is after riding a while', () => {
        const ridden = Duration.ofSeconds(50);

        const position = route.pointAfter(ridden);

        const point = PROJECTION.toMapPoint(position);
        expect(point.x).toBeCloseTo(300, 0);
        expect(point.y).toBeCloseTo(50, 0);
    });

    it.each([
        [0, 100_000],
        [350, 50_000],
        [700, 0],
        [800, 0],
    ])('from %s m along has %s ms left to ride', (metres, milliseconds) => {
        const distance = toMetres(metres);

        const left = route.timeLeftFrom(distance);

        expect(left.milliseconds).toBeCloseTo(milliseconds, -2);
    });

    it('has no time left when it goes nowhere', () => {
        const still = Route.create({ points: List.of(TIRANA), rideTime: Duration.none });
        const distance = toMetres(0);

        const left = still.timeLeftFrom(distance);

        expect(left).toBe(Duration.none);
    });

    it('splits into the part ridden and the part to go, which share the cut', () => {
        const distance = toMetres(500);

        const { travelled, remaining } = route.split(distance);

        const cut = travelled.last();
        const start = remaining.first();
        const finish = remaining.last();
        expect(travelled.size).toBe(3);
        expect(remaining.size).toBe(2);
        expect(start).toBe(cut);
        expect(finish).toBe(end);
    });

    it('splits at its end into all ridden', () => {
        const distance = toMetres(10_000);

        const { travelled, remaining } = route.split(distance);

        const remainingPoints = remaining.toArray();
        expect(travelled).toBe(route.points);
        expect(remainingPoints).toEqual([end]);
    });
});
