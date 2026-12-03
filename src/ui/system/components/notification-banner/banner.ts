/** How a banner looks: the app's green icon, or red for bad news such as a declined order. */
export const BannerTone = { Normal: 'normal', Error: 'error' } as const;

/** One of the banner tones. */
export type BannerTone = (typeof BannerTone)[keyof typeof BannerTone];

/** What a notification banner shows, as plain data (FND-27). */
export interface IBanner {
    /** Who it is from: `Ubigo`, or `Demo SMS · simulated` for the fake SMS. */
    readonly source: string;
    /** When, already written: `now`. */
    readonly time: string;
    readonly title: string;
    readonly text: string;
    readonly tone: BannerTone;
}
