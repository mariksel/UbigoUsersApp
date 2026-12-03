import { List } from 'immutable';

import { MapFailure } from '../../application-core/maps/map-failure';
import type { PlaceFailure, RouteFailure } from '../../application-core/maps/map-provider';
import { MapProvider } from '../../application-core/maps/map-provider';
import type { IPlace } from '../../application-core/maps/place';
import type { Route } from '../../domain/maps/route';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';

import { LocalProjection } from '../../domain/maps/local-projection';
import { MapPoint } from '../../domain/maps/map-point';
import { Plot } from '../../domain/maps/plot';
import { PlotKind } from '../../domain/maps/plot-kind';
import { Street } from '../../domain/maps/street';
import { StreetKind } from '../../domain/maps/street-kind';
import { StreetMap } from '../../domain/maps/street-map';
import { Water } from '../../domain/maps/water';
import { City } from '../../domain/system/albania/city';
import { GeoPoint } from '../../domain/system/places/geo-point';

/** Metres east (x) and south (y) of the test map's centre. */
interface IOffset {
    readonly x: number;
    readonly y: number;
}

const CENTRE = { latitude: 41.3265, longitude: 19.8125 };

/** The centre of the test map, where its main roads cross. */
export const TEST_CENTRE = GeoPoint.at(CENTRE.latitude, CENTRE.longitude);

const PROJECTION = LocalProjection.create({ origin: TEST_CENTRE });

/** A position a number of metres east and south of the test map's centre. */
export function testPosition(x: number, y: number): GeoPoint {
    const point = MapPoint.at(x, y);
    return PROJECTION.toGeoPoint(point);
}

const positionOf = (offset: IOffset): GeoPoint => testPosition(offset.x, offset.y);

const STREETS: readonly {
    readonly name: string;
    readonly kind: StreetKind;
    readonly from: IOffset;
    readonly to: IOffset;
}[] = [
    {
        name: 'Rruga Myslym Shyri',
        kind: StreetKind.Main,
        from: { x: 0, y: -1000 },
        to: { x: 0, y: 1000 },
    },
    {
        name: 'Rruga e Kavajës',
        kind: StreetKind.Main,
        from: { x: -1000, y: 0 },
        to: { x: 1000, y: 0 },
    },
    {
        name: 'Rruga e Durrësit',
        kind: StreetKind.Main,
        from: { x: -1000, y: -600 },
        to: { x: 0, y: 0 },
    },
    {
        name: 'Rruga Fortuzi',
        kind: StreetKind.Side,
        from: { x: 200, y: -1000 },
        to: { x: 200, y: 1000 },
    },
    {
        name: 'Rruga e Dibrës',
        kind: StreetKind.Side,
        from: { x: -1000, y: 170 },
        to: { x: 1000, y: 170 },
    },
];

/** Each plot's corner: the block or park fills it but for 15 metres on every side. */
const PLOTS: readonly { readonly kind: PlotKind; readonly corner: IOffset }[] = [
    { kind: PlotKind.Block, corner: { x: 0, y: 0 } },
    { kind: PlotKind.Park, corner: { x: -200, y: 0 } },
    { kind: PlotKind.Block, corner: { x: 0, y: -170 } },
    { kind: PlotKind.Block, corner: { x: -200, y: -170 } },
    { kind: PlotKind.Block, corner: { x: 5000, y: 5000 } },
];
const PLOT_SIZE = { inset: 15, width: 170, height: 140 };

const RIVER: readonly IOffset[] = [
    { x: -1000, y: 250 },
    { x: 0, y: 260 },
    { x: 1000, y: 250 },
];
const BOUNDS = { northWest: { x: -1000, y: -1000 }, southEast: { x: 6000, y: 6000 } };

function plotAt(kind: PlotKind, corner: IOffset): Plot {
    const left = corner.x + PLOT_SIZE.inset;
    const top = corner.y + PLOT_SIZE.inset;
    const northWest = testPosition(left, top);
    const southEast = testPosition(left + PLOT_SIZE.width, top + PLOT_SIZE.height);
    return Plot.create({ kind, northWest, southEast });
}

/**
 * A small map for tests: two main roads crossing at a roundabout, a side street each way, a
 * slanting road, four plots of which one is a park, a far plot out of any view, and a river.
 */
export function testStreetMap(): StreetMap {
    const streets = List(STREETS).map(({ name, kind, from, to }) => {
        const start = positionOf(from);
        const end = positionOf(to);
        return Street.create({ name, kind, start, end });
    });
    const plots = List(PLOTS).map(({ kind, corner }) => plotAt(kind, corner));
    const course = List(RIVER).map(positionOf);
    const river = Water.create({ name: 'Lana', course });
    const northWest = positionOf(BOUNDS.northWest);
    const southEast = positionOf(BOUNDS.southEast);
    return StreetMap.create({
        city: City.Tirana,
        centre: TEST_CENTRE,
        northWest,
        southEast,
        streets,
        plots,
        waters: List.of(river),
        roundabouts: List.of(TEST_CENTRE),
    });
}

/** A map provider with the test map, for UI tests, which cannot reach Infrastructure's fakes. */
export class TestMapProvider extends MapProvider {
    streetsAround(): Promise<Result<StreetMap, PlaceFailure>> {
        const map = testStreetMap();
        const result = succeed(map);
        return Promise.resolve(result);
    }

    route(): Promise<Result<Route, RouteFailure>> {
        const result = fail(MapFailure.NoRoute);
        return Promise.resolve(result);
    }

    placeAt(): Promise<Result<IPlace, PlaceFailure>> {
        const result = fail(MapFailure.OutsideCities);
        return Promise.resolve(result);
    }
}
