import type { LocalProjection } from '../../domain/maps/local-projection';
import type { MapPoint } from '../../domain/maps/map-point';
import type { Street } from '../../domain/maps/street';
import type { StreetMap } from '../../domain/maps/street-map';
import { required } from '../../domain/system/validation/required';

/** How close to parallel two streets are when they never cross. */
const PARALLEL = 1e-9;
/** How far past its ends a crossing may fall and still count, for rounding. */
const ENDS = 1e-9;
/** Points closer than a centimetre are one node. */
const CENTIMETRES_PER_METRE = 100;

/** A street laid flat, and where along it other streets cross it, from 0 at its start to 1. */
interface IStreetLine {
    readonly street: Street;
    readonly start: MapPoint;
    readonly end: MapPoint;
    readonly crossings: readonly number[];
}

/** The nearest point on a street to a point on the plane. */
export interface ISnap {
    /** The street. */
    readonly street: Street;
    /** How far along the street it is, from 0 at its start to 1 at its end. */
    readonly along: number;
    /** The point on the street. */
    readonly point: MapPoint;
    /** How far the point on the plane is from the street. */
    readonly distanceMetres: number;
    /** Whether the point on the plane lies to the street's left, walking from start to end. */
    readonly isOnLeft: boolean;
    /** The street's index among the map's streets. */
    readonly line: number;
}

/** A node of the graph and the nodes it joins, with the distance to each. */
interface INode {
    readonly point: MapPoint;
    readonly links: Map<string, number>;
}

const cross = (ax: number, ay: number, bx: number, by: number): number => ax * by - ay * bx;

const keyOf = (point: MapPoint): string =>
    `${Math.round(point.x * CENTIMETRES_PER_METRE)}:${Math.round(point.y * CENTIMETRES_PER_METRE)}`;

const clamp = (value: number): number => (value < 0 ? 0 : Math.min(1, value));

const isWithin = (value: number): boolean => value >= -ENDS && value <= 1 + ENDS;

/** Where along each of two streets they cross, or undefined when they do not. */
function crossingOf(
    first: IStreetLine,
    second: IStreetLine,
): readonly [number, number] | undefined {
    const rx = first.end.x - first.start.x;
    const ry = first.end.y - first.start.y;
    const sx = second.end.x - second.start.x;
    const sy = second.end.y - second.start.y;
    const denominator = cross(rx, ry, sx, sy);
    if (Math.abs(denominator) < PARALLEL) {
        return undefined;
    }
    const qx = second.start.x - first.start.x;
    const qy = second.start.y - first.start.y;
    const alongFirst = cross(qx, qy, sx, sy) / denominator;
    const alongSecond = cross(qx, qy, rx, ry) / denominator;
    if (!isWithin(alongFirst) || !isWithin(alongSecond)) {
        return undefined;
    }
    return [clamp(alongFirst), clamp(alongSecond)];
}

/** Each street laid flat, with its ends and every crossing with another street. */
function linesOf(map: StreetMap, projection: LocalProjection): readonly IStreetLine[] {
    const flat = map.streets.toArray().map((street) => ({
        street,
        start: projection.toMapPoint(street.start),
        end: projection.toMapPoint(street.end),
        crossings: [0, 1],
    }));
    flat.forEach((first, index) => {
        flat.slice(index + 1).forEach((second) => {
            const crossing = crossingOf(first, second);
            if (crossing !== undefined) {
                first.crossings.push(crossing[0]);
                second.crossings.push(crossing[1]);
            }
        });
    });
    return flat.map((line) => {
        const crossings = [...new Set(line.crossings)].toSorted((a, b) => a - b);
        return Object.freeze({ ...line, crossings: Object.freeze(crossings) });
    });
}

/** The nearest point on one street to a point on the plane. */
function snapTo(line: IStreetLine, index: number, point: MapPoint): ISnap {
    const rx = line.end.x - line.start.x;
    const ry = line.end.y - line.start.y;
    const lengthSquared = rx * rx + ry * ry;
    const px = point.x - line.start.x;
    const py = point.y - line.start.y;
    const along = lengthSquared === 0 ? 0 : clamp((px * rx + py * ry) / lengthSquared);
    const onStreet = line.start.towards(line.end, along);
    return {
        street: line.street,
        along,
        point: onStreet,
        distanceMetres: point.distanceTo(onStreet),
        isOnLeft: cross(rx, ry, px, py) < 0,
        line: index,
    };
}

/** Joins two nodes both ways, adding either if it is new. */
function link(nodes: Map<string, INode>, from: MapPoint, to: MapPoint): void {
    const fromKey = keyOf(from);
    const toKey = keyOf(to);
    if (fromKey === toKey) {
        return;
    }
    const distance = from.distanceTo(to);
    const fromNode = nodes.get(fromKey) ?? { point: from, links: new Map<string, number>() };
    const toNode = nodes.get(toKey) ?? { point: to, links: new Map<string, number>() };
    fromNode.links.set(toKey, distance);
    toNode.links.set(fromKey, distance);
    nodes.set(fromKey, fromNode);
    nodes.set(toKey, toNode);
}

/** The node not yet settled that is nearest the start. */
function nearestOpen(distances: Map<string, number>, settled: Set<string>): string | undefined {
    let best: string | undefined;
    let bestDistance = Number.POSITIVE_INFINITY;
    distances.forEach((distance, key) => {
        if (!settled.has(key) && distance < bestDistance) {
            best = key;
            bestDistance = distance;
        }
    });
    return best;
}

/** The shortest way between two nodes, as their keys, or undefined when none joins them. */
function shortestPath(
    nodes: Map<string, INode>,
    fromKey: string,
    toKey: string,
): readonly string[] | undefined {
    const distances = new Map<string, number>([[fromKey, 0]]);
    const previous = new Map<string, string>();
    const settled = new Set<string>();
    let current = nearestOpen(distances, settled);
    while (current !== undefined && current !== toKey) {
        const here = current;
        settled.add(here);
        const hereDistance = distances.get(here) ?? 0;
        nodes.get(here)?.links.forEach((length, next) => {
            const through = hereDistance + length;
            if (through < (distances.get(next) ?? Number.POSITIVE_INFINITY)) {
                distances.set(next, through);
                previous.set(next, here);
            }
        });
        current = nearestOpen(distances, settled);
    }
    if (current === undefined) {
        return undefined;
    }
    const path = [toKey];
    let step = previous.get(toKey);
    while (step !== undefined) {
        path.unshift(step);
        step = previous.get(step);
    }
    return path;
}

/** Whether a point lies on a straight run through its neighbours, so it adds no turn. */
function isStraightOn(before: MapPoint, point: MapPoint, after: MapPoint): boolean {
    const inX = point.x - before.x;
    const inY = point.y - before.y;
    const outX = after.x - point.x;
    const outY = after.y - point.y;
    const length = before.distanceTo(point) * point.distanceTo(after);
    const isOnward = inX * outX + inY * outY > 0;
    const turn = cross(inX, inY, outX, outY);
    return isOnward && Math.abs(turn) / length < PARALLEL;
}

/** A path with its repeated points and the points along straight runs left out. */
function simplified(points: readonly MapPoint[]): readonly MapPoint[] {
    const distinct = points.filter((point, index) => {
        const before = points[index - 1];
        return before === undefined || keyOf(point) !== keyOf(before);
    });
    return distinct.filter((point, index) => {
        const before = distinct[index - 1];
        const after = distinct[index + 1];
        return before === undefined || after === undefined || !isStraightOn(before, point, after);
    });
}

/**
 * A city's streets as a graph for finding routes: a node wherever two streets cross or a street
 * ends, and a link along each street between neighbouring nodes. It is built once for each city.
 */
export class StreetGraph {
    /** The graph of a map's streets, laid flat by the map's projection. */
    static of(map: StreetMap): StreetGraph {
        const projection = map.projection();
        const lines = linesOf(map, projection);
        return new StreetGraph(lines);
    }

    private constructor(private readonly lines: readonly IStreetLine[]) {}

    /** The nearest point on any street to a point on the plane. */
    nearest(point: MapPoint): ISnap {
        const snaps = this.lines.map((line, index) => snapTo(line, index, point));
        const nearest = snaps.reduce((best, snap) =>
            snap.distanceMetres < best.distanceMetres ? snap : best,
        );
        return nearest;
    }

    /**
     * The shortest way along the streets from one point to another: from the first point to its
     * nearest street, along the streets, then off the street to the second point. Undefined when
     * no streets join them.
     */
    route(from: MapPoint, to: MapPoint): readonly MapPoint[] | undefined {
        const start = this.nearest(from);
        const finish = this.nearest(to);
        const nodes = new Map<string, INode>();
        this.lines.forEach((line, index) => {
            const extra = [start, finish]
                .filter((snap) => snap.line === index)
                .map((snap) => snap.along);
            const stops = [...new Set([...line.crossings, ...extra])].toSorted((a, b) => a - b);
            const points = stops.map((along) => line.start.towards(line.end, along));
            points.slice(1).forEach((point, step) => {
                const before = required(points[step], 'the stop before');
                link(nodes, before, point);
            });
        });
        const startKey = keyOf(start.point);
        const finishKey = keyOf(finish.point);
        const keys =
            startKey === finishKey ? [startKey] : shortestPath(nodes, startKey, finishKey);
        if (keys === undefined) {
            return undefined;
        }
        const along = keys.map((key) => nodes.get(key)?.point ?? start.point);
        return simplified([from, ...along, to]);
    }
}
