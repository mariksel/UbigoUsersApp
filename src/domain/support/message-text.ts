import type { Result } from '../system/results/result';
import { fail, succeed } from '../system/results/result';
import { SupportFailure } from './support-failure';

/** A message's text as it is sent, trimmed; or a typed failure when nothing is left. */
export function checkMessageText(
    text: string,
): Result<string, typeof SupportFailure.EmptyMessage> {
    const trimmed = text.trim();
    if (trimmed === '') {
        return fail(SupportFailure.EmptyMessage);
    }
    return succeed(trimmed);
}
