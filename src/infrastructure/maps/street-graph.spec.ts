import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { LocalProjection } from '../../domain/maps/local-projection';
import { MapPoint } from '../../domain/maps/map-point';
import { Street } from '../../domain/maps/street';
import { StreetKind } from '../../domain/maps/street-kind';
import { StreetMap } from '../../domain/maps/street-map';
import { City } from '../../domain/system/albania/city';
import { GeoPoint } from '../../domain/system/places/geo-point';
import { StreetGraph } from './street-graph';

const CENTRE = GeoPoint.at(41.3265, 19.8125);
const PROJECTION = LocalProjection.create({ origin: CENTRE });

function at(x: number, y: number): GeoPoint {
    const point = MapPoint.at(x, y);
    return PROJECTION.toGeoPoint(point);
}

function street(
    name: string,
    from: readonly [number, number],
    to: readonly [number, number],
): Street {
    const start = at(...from);
    const end = at(...to);
    return Street.create({ name, kind: StreetKind.Side, start, end });
}

/** Two streets side by side that never meet, and a point street with no length. */
function apartMap(): StreetMap {
    const west = street('West', [0, -100], [0, 100]);
    const east = street('East', [50, -100], [50, 100]);
    const dot = street('Dot', [200, 0], [200, 0]);
    return StreetMap.create({
        city: City.Tirana,
        centre: CENTRE,
        northWest: at(-300, -300),
        southEast: at(300, 300),
        streets: List.of(west, east, dot),
        plots: List(),
        waters: List(),
        roundabouts: List(),
    });
}

describe('a street graph', () => {
    const map = apartMap();
    const graph = StreetGraph.of(map);

    it('finds no route between streets that never meet', () => {
        const from = MapPoint.at(-5, 0);
        const to = MapPoint.at(55, 0);

        const route = graph.route(from, to);

        expect(route).toBeUndefined();
    });

    it('snaps to a street with no length at its one point', () => {
        const point = MapPoint.at(210, 5);

        const snap = graph.nearest(point);

        expect(snap.street.name).toBe('Dot');
        expect(snap.along).toBe(0);
    });

    it('routes along one street', () => {
        const from = MapPoint.at(-5, -50);
        const to = MapPoint.at(-5, 50);

        const route = graph.route(from, to);

        const points = route?.map((point) => [Math.round(point.x), Math.round(point.y)]);
        expect(points).toEqual([
            [-5, -50],
            [0, -50],
            [0, 50],
            [-5, 50],
        ]);
    });
});
