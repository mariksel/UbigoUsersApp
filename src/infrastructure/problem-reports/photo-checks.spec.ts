import { describe, expect, it } from 'vitest';

import { PHOTO } from '../../domain/problem-reports/problem-reports.testing';
import { ProblemReportFailure } from '../../domain/problem-reports/problem-report-failure';
import { ReportPhoto } from '../../domain/problem-reports/report-photo';
import { checkPhoto, photosFailure } from './photo-checks';

const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const IHDR = [0, 0, 0, 13, 73, 72, 68, 82];

/** A number as big-endian bytes. */
function bigEndian(value: number, length: number): number[] {
    return Array.from({ length }, (_, index) => (value >> (8 * (length - 1 - index))) & 0xff);
}

/** A photo of some bytes, as a data URL of a type. */
function photoOf(bytes: readonly number[], type = 'png'): ReportPhoto {
    const binary = String.fromCharCode(...bytes);
    const dataUrl = `data:image/${type};base64,${btoa(binary)}`;
    return ReportPhoto.create({ dataUrl });
}

/** The start of a PNG of a size: enough to read the size from. */
function png(width: number, height: number): ReportPhoto {
    const bytes = [...PNG_SIGNATURE, ...IHDR, ...bigEndian(width, 4), ...bigEndian(height, 4)];
    return photoOf(bytes);
}

/** A JPEG of a size: its start, a JFIF segment, padding and a restart marker, then its frame. */
function jpeg(width: number, height: number, frameMarker = 0xc0): ReportPhoto {
    const jfif = [0xff, 0xe0, 0, 4, 0x4a, 0x46];
    const padding = [0xff, 0xff, 0xd0];
    const frame = [
        0xff,
        frameMarker,
        0,
        11,
        8,
        ...bigEndian(height, 2),
        ...bigEndian(width, 2),
        3,
    ];
    const bytes = [0xff, 0xd8, ...jfif, ...padding, ...frame, 0, 0, 0];
    return photoOf(bytes, 'jpeg');
}

describe('the photo sent with an order problem, as the fake backend validates it (U209)', () => {
    it.each<[string, ReportPhoto]>([
        ['a PNG of one pixel', PHOTO],
        ['a PNG of 1600 by 1200 px', png(1600, 1200)],
        ['a JPEG of 1200 by 1600 px', jpeg(1200, 1600)],
        ['a progressive JPEG', jpeg(800, 600, 0xc2)],
    ])('passes as %s', (_case, photo) => {
        const checked = checkPhoto(photo);

        expect(checked).toEqual({ isOk: true, value: photo });
    });

    it.each<[string, ReportPhoto]>([
        ['a PNG over 1600 px wide', png(1601, 900)],
        ['a JPEG over 1600 px tall', jpeg(900, 1601)],
        [
            'over 1 MB',
            ReportPhoto.create({ dataUrl: `data:image/png;base64,${'A'.repeat(1_333_336)}` }),
        ],
    ])('is too large as %s', (_case, photo) => {
        const checked = checkPhoto(photo);

        expect(checked).toEqual({ isOk: false, code: ProblemReportFailure.PhotoTooLarge });
    });

    it.each<[string, ReportPhoto]>([
        ['broken base64', ReportPhoto.create({ dataUrl: 'data:image/png;base64,AAAAA' })],
        ['an image of another kind', photoOf([71, 73, 70, 56, 57, 97, 1, 0, 1, 0], 'gif')],
        ['a PNG cut short', photoOf(PNG_SIGNATURE)],
        ['a PNG of no pixels', png(0, 10)],
        [
            'a JPEG with no frame',
            photoOf([0xff, 0xd8, 0xff, 0xd9, 0, 0, 0, 0, 0, 0, 0, 0], 'jpeg'),
        ],
        [
            'a JPEG with a broken segment',
            photoOf([0xff, 0xd8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 'jpeg'),
        ],
    ])('is unreadable as %s', (_case, photo) => {
        const checked = checkPhoto(photo);

        expect(checked).toEqual({ isOk: false, code: ProblemReportFailure.PhotoUnreadable });
    });

    it("gives the first failure among a report's photos, or none", () => {
        const tooLarge = png(2000, 2000);
        const unreadable = photoOf(PNG_SIGNATURE);

        const failure = photosFailure([PHOTO, tooLarge, unreadable]);
        const none = photosFailure([PHOTO, PHOTO]);

        expect(failure).toBe(ProblemReportFailure.PhotoTooLarge);
        expect(none).toBeNull();
    });
});
