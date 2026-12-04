import { ProblemReportFailure } from '../../domain/problem-reports/problem-report-failure';
import type { ReportPhoto } from '../../domain/problem-reports/report-photo';
import { MAX_PHOTO_BYTES, MAX_PHOTO_PIXELS } from '../../domain/problem-reports/report-photo';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';

/** Why a report's photos are refused by the fake backend (U209). */
export type PhotoFailure =
    typeof ProblemReportFailure.PhotoTooLarge | typeof ProblemReportFailure.PhotoUnreadable;

/** A photo's size in pixels. */
interface IPixelSize {
    readonly width: number;
    readonly height: number;
}

const BYTE = 256;
const BASE64_GROUP = 4;
const BYTES_PER_GROUP = 3;
/** A PNG's eight signature bytes; its header chunk follows, with width at 16, height at 20. */
const PNG_SIGNATURE = '\x89PNG\r\n\x1a\n';
const PNG_WIDTH_AT = 16;
const PNG_HEIGHT_AT = 20;
const PNG_HEADER_END = 24;
/** A JPEG's first two bytes; its segments follow, each starting with a marker byte. */
const JPEG_START = '\xff\xd8';
const MARKER = 0xff;
const FIRST_SEGMENT_AT = 2;
/** Markers with no length after them: TEM, and the restart markers. */
const STANDALONE_MARKERS = '\x01\xd0\xd1\xd2\xd3\xd4\xd5\xd6\xd7';
/** The start-of-frame markers, which give the image's size; not the DHT, JPG and DAC markers. */
const FRAME_MARKERS = '\xc0\xc1\xc2\xc3\xc5\xc6\xc7\xc9\xca\xcb\xcd\xce\xcf';
/** Where a frame's height and width are, from its marker. */
const FRAME_HEIGHT_AT = 5;
const FRAME_WIDTH_AT = 7;
const FRAME_END = 9;
const DATA_URL = /^data:image\/[a-z0-9.+-]+;base64,([A-Za-z0-9+/]+=*)$/i;

/** How many bytes base64 text holds, without decoding it. */
function byteCountOf(base64: string): number {
    const isPaddedTwice = base64.endsWith('==');
    const isPadded = base64.endsWith('=');
    const padding = isPaddedTwice ? 2 : Number(isPadded);
    return (base64.length / BASE64_GROUP) * BYTES_PER_GROUP - padding;
}

/** The byte at a place in decoded text; 0 past its end. */
const byteAt = (bytes: string, at: number): number =>
    at < bytes.length ? bytes.charCodeAt(at) : 0;

/** A big-endian 16-bit number at a place. */
const twoBytesAt = (bytes: string, at: number): number =>
    byteAt(bytes, at) * BYTE + byteAt(bytes, at + 1);

/** A big-endian 32-bit number at a place. */
const fourBytesAt = (bytes: string, at: number): number =>
    twoBytesAt(bytes, at) * BYTE * BYTE + twoBytesAt(bytes, at + 2);

/** Whether a byte is one of a set of markers. */
function isOneOf(marker: number, markers: string): boolean {
    const character = String.fromCharCode(marker);
    return markers.includes(character);
}

/** A PNG's size, from its header chunk; undefined when it is cut short. */
function pngSize(bytes: string): IPixelSize | undefined {
    if (bytes.length < PNG_HEADER_END) {
        return undefined;
    }
    return { width: fourBytesAt(bytes, PNG_WIDTH_AT), height: fourBytesAt(bytes, PNG_HEIGHT_AT) };
}

/**
 * How far a JPEG's segment runs from its marker: a fill byte, a marker with no length, or a
 * marker and its length.
 */
function segmentLength(bytes: string, at: number, marker: number): number {
    if (marker === MARKER) {
        return 1;
    }
    if (isOneOf(marker, STANDALONE_MARKERS)) {
        return FIRST_SEGMENT_AT;
    }
    return FIRST_SEGMENT_AT + twoBytesAt(bytes, at + FIRST_SEGMENT_AT);
}

/** A JPEG's size, from its first start-of-frame segment; undefined when it has none. */
function jpegSize(bytes: string): IPixelSize | undefined {
    let at = FIRST_SEGMENT_AT;
    while (at + FRAME_END <= bytes.length) {
        if (byteAt(bytes, at) !== MARKER) {
            return undefined;
        }
        const marker = byteAt(bytes, at + 1);
        if (isOneOf(marker, FRAME_MARKERS)) {
            const height = twoBytesAt(bytes, at + FRAME_HEIGHT_AT);
            const width = twoBytesAt(bytes, at + FRAME_WIDTH_AT);
            return { width, height };
        }
        at += segmentLength(bytes, at, marker);
    }
    return undefined;
}

/** An image's size in pixels, for a PNG or a JPEG; undefined for any other, or a broken one. */
function pixelSizeOf(bytes: string): IPixelSize | undefined {
    if (bytes.startsWith(PNG_SIGNATURE)) {
        return pngSize(bytes);
    }
    return bytes.startsWith(JPEG_START) ? jpegSize(bytes) : undefined;
}

/**
 * Checks one photo as the backend would (FND-100, U209): it must be a JPEG or PNG image of at
 * most 1 MB whose longer side is at most 1600 px.
 */
export function checkPhoto(photo: ReportPhoto): Result<ReportPhoto, PhotoFailure> {
    const base64 = DATA_URL.exec(photo.dataUrl)?.[1] ?? '';
    const byteCount = byteCountOf(base64);
    if (byteCount > MAX_PHOTO_BYTES) {
        return fail(ProblemReportFailure.PhotoTooLarge);
    }
    const isWhole = base64.length % BASE64_GROUP !== 1;
    const bytes = isWhole ? atob(base64) : '';
    const size = pixelSizeOf(bytes);
    if (size === undefined || size.width === 0 || size.height === 0) {
        return fail(ProblemReportFailure.PhotoUnreadable);
    }
    const longerSide = Math.max(size.width, size.height);
    return longerSide > MAX_PHOTO_PIXELS
        ? fail(ProblemReportFailure.PhotoTooLarge)
        : succeed(photo);
}

/** Checks each of a report's photos, and gives the first failure; null when all pass. */
export function photosFailure(photos: readonly ReportPhoto[]): PhotoFailure | null {
    const failures = photos
        .map(checkPhoto)
        .flatMap((checked) => (checked.isOk ? [] : [checked.code]));
    return failures[0] ?? null;
}
