import type { FieldsOf } from '../system/classes/fields-of';
import type { Count } from '../system/math/math';
import { toCount } from '../system/math/math';

const MOST_PHOTOS = 3;
const MOST_PIXELS = 1600;
const MOST_BYTES = 1_000_000;

/** The most photos one problem report can have (FND-100). */
export const MAX_PHOTOS: Count = toCount(MOST_PHOTOS);

/** The most pixels a photo's longer side can have, once shrunk on the phone (FND-100, U209). */
export const MAX_PHOTO_PIXELS: Count = toCount(MOST_PIXELS);

/**
 * The most bytes a photo's image can have, once shrunk on the phone: 1 MB, counted as 1,000,000
 * bytes so it holds whichever way a megabyte is read (FND-100, U209).
 */
export const MAX_PHOTO_BYTES: Count = toCount(MOST_BYTES);

/** An image as a data URL: `data:image/…;base64,` and its data. */
const IMAGE_DATA_URL = /^data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/]+=*$/i;

/**
 * A photo a customer may add to a problem report, up to 3 of them (FND-82, FND-100), kept with it
 * as an image data URL (FND-30). The phone takes it from the camera or the gallery and shrinks it
 * to at most 1600 px and 1 MB (U209); the backend checks those limits when the report is made,
 * so here it is only checked to be an image.
 */
export class ReportPhoto {
    /** A photo from its data URL, which must be an image's. */
    static create({ dataUrl }: FieldsOf<ReportPhoto>): ReportPhoto {
        if (!IMAGE_DATA_URL.test(dataUrl)) {
            throw new RangeError('A report photo must be an image data URL.');
        }
        return new ReportPhoto(dataUrl);
    }

    declare private readonly brand: never;

    private constructor(
        /** The image, as a base64 data URL. */
        readonly dataUrl: string,
    ) {
        Object.freeze(this);
    }
}
