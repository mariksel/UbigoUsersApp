import type { ISampleItemData, ISampleOptionGroupData } from './sample-restaurant-data';

/** What a sample item says for itself; its options and availability are added by the helpers. */
export type SampleItemBasics = Omit<ISampleItemData, 'optionGroups' | 'isAvailable'>;

/** A sample item with no options, available to order. */
export const plainItem = (item: SampleItemBasics): ISampleItemData => ({
    ...item,
    optionGroups: [],
    isAvailable: true,
});

/** A sample item with option groups, available to order. */
export const itemWithOptions = (
    item: SampleItemBasics,
    optionGroups: readonly ISampleOptionGroupData[],
): ISampleItemData => ({ ...item, optionGroups, isAvailable: true });

/** A sample item the restaurant has marked unavailable, as a sold-out item would be. */
export const unavailableItem = (item: SampleItemBasics): ISampleItemData => ({
    ...item,
    optionGroups: [],
    isAvailable: false,
});
