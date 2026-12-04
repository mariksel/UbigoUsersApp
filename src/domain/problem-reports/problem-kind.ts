/** What went wrong with a delivered order, as the customer reports it (FND-82). */
export const ProblemKind = {
    /** An item did not come. */
    MissingItem: 'missingItem',
    /** An item came, but not the one ordered. */
    WrongItem: 'wrongItem',
    /** An item came damaged. */
    DamagedItem: 'damagedItem',
    /** The delivery came very late. */
    VeryLate: 'veryLate',
} as const;

/** One of the values of {@link ProblemKind}. */
export type ProblemKind = (typeof ProblemKind)[keyof typeof ProblemKind];

const KINDS: readonly ProblemKind[] = Object.values(ProblemKind);

/** Every kind of problem, in the order the report form lists them. */
export const PROBLEM_KINDS: readonly ProblemKind[] = Object.freeze(KINDS);
