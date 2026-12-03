/** Why a choice of an item and its options was refused (REQ-MENU-5 to REQ-MENU-7). */
export const ItemChoiceFailure = {
    /** The restaurant marked the item unavailable. */
    Unavailable: 'item.unavailable',
    /** An option is not one of the item's. */
    UnknownOption: 'options.unknown',
    /** The same option was chosen twice. */
    RepeatedOption: 'options.repeated',
    /** A group has fewer options chosen than it needs, such as a size not chosen. */
    TooFewOptions: 'options.tooFew',
    /** A group has more options chosen than it allows. */
    TooManyOptions: 'options.tooMany',
} as const;

/** One of the values of {@link ItemChoiceFailure}. */
export type ItemChoiceFailure = (typeof ItemChoiceFailure)[keyof typeof ItemChoiceFailure];
