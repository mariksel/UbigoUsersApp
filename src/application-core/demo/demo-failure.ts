/** Why a demo control could not act, where the module it acts on has no code of its own. */
export const DemoFailure = {
    /** The control was given something the sample data does not have, such as a stamp card. */
    NotInSampleData: 'demo.notInSampleData',
    /** There is nothing for the control to act on, such as no friend left to join. */
    NothingToActOn: 'demo.nothingToActOn',
} as const;

/** One of the values of {@link DemoFailure}. */
export type DemoFailure = (typeof DemoFailure)[keyof typeof DemoFailure];
