import { describe, expect, it } from 'vitest';

import { LocalProjection } from '../../domain/maps/local-projection';
import { GeoPoint } from '../../domain/system/places/geo-point';
import type { IViewBox } from './drawing';
import { drawingPointAt, fromDrawing, screenPointOf, toDrawing, UNITS_PER_METRE } from './drawing';
import { TEST_CENTRE, testPosition } from './street-map.testing';

const PROJECTION = LocalProjection.create({ origin: TEST_CENTRE });
const VIEW: IViewBox = { x: -100, y: -50, width: 400, height: 200 };

describe('the drawing of a map', () => {
    it('draws 200 metres as 130 units, as the mockups do', () => {
        const position = testPosition(200, -170);

        const point = toDrawing(PROJECTION, position);

        expect(UNITS_PER_METRE).toBe(0.65);
        expect(point.x).toBeCloseTo(130, 6);
        expect(point.y).toBeCloseTo(-110.5, 6);
    });

    it('turns a drawing point back into the position it shows', () => {
        const position = GeoPoint.at(41.3221, 19.8131);
        const point = toDrawing(PROJECTION, position);

        const back = fromDrawing(PROJECTION, point);

        expect(back.latitude).toBeCloseTo(position.latitude, 9);
        expect(back.longitude).toBeCloseTo(position.longitude, 9);
    });

    it.each([
        ['an element the shape of the view', 800, 400, { x: 400, y: 200 }, { x: 100, y: 50 }],
        [
            'a taller element, more shown above and below',
            400,
            400,
            { x: 200, y: 200 },
            { x: 100, y: 50 },
        ],
        [
            'a wider element, more shown at the sides',
            800,
            200,
            { x: 400, y: 100 },
            { x: 100, y: 50 },
        ],
        ['a corner of a taller element', 400, 400, { x: 0, y: 0 }, { x: -100, y: -150 }],
        ['a corner of a wider element', 800, 200, { x: 0, y: 0 }, { x: -300, y: -50 }],
    ])('finds the drawing point under a tap on %s', (_case, width, height, screen, expected) => {
        const point = drawingPointAt(VIEW, width, height, screen);

        expect(point.x).toBeCloseTo(expected.x, 6);
        expect(point.y).toBeCloseTo(expected.y, 6);
    });

    it.each([
        [800, 400],
        [400, 400],
        [390, 844],
    ])('finds where a drawing point shows on a %s × %s element, and back', (width, height) => {
        const point = { x: 37, y: 12 };

        const screen = screenPointOf(VIEW, width, height, point);
        const back = drawingPointAt(VIEW, width, height, screen);

        expect(back.x).toBeCloseTo(point.x, 6);
        expect(back.y).toBeCloseTo(point.y, 6);
    });
});
