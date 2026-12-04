import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/** A report of a problem with a delivered order (FND-82). */
export type ProblemReportId = BrandedId<'ProblemReportId'>;
/** Marks text as a problem report's ID, which must be well formed. */
export const toProblemReportId = (value: string): ProblemReportId =>
    toBrandedId('ProblemReportId', value);
