import type { Set } from 'immutable';

import type { CustomerId } from '../account/customer-id';
import type { Count } from '../system/math/math';
import type { PromoCodeText } from './numbers';

/** Who can use a promo code (FND-71). */
export const CodeAudience = {
    /** Every customer. */
    Everyone: 'everyone',
    /** New customers only. */
    NewCustomers: 'newCustomers',
    /** The customers it was sent to only. */
    SentTo: 'sentTo',
} as const;

/** One of the values of {@link CodeAudience}. */
export type CodeAudience = (typeof CodeAudience)[keyof typeof CodeAudience];

/**
 * What a promo code carries besides the conditions every promotion can have (dates, a minimum
 * food total, where it applies): its text, its limits on uses, and who can use it (FND-71).
 */
export interface IPromoCodeTerms {
    /** The code the customer types. */
    readonly text: PromoCodeText;
    /** How many times every customer together may use it; null for no limit. */
    readonly totalUses: Count | null;
    /** How many times each customer may use it; null for no limit. */
    readonly usesPerCustomer: Count | null;
    /** Who can use it. */
    readonly audience: CodeAudience;
    /** The customers it was sent to: some for {@link CodeAudience.SentTo}, none otherwise. */
    readonly sentTo: Set<CustomerId>;
}

/** Whether a code's terms hold together: its limits above 0, and its customers only if sent. */
export function areTermsValid(terms: IPromoCodeTerms): boolean {
    const isSent = terms.audience === CodeAudience.SentTo;
    const hasLimits = terms.totalUses !== 0 && terms.usesPerCustomer !== 0;
    return terms.text !== '' && hasLimits && isSent !== terms.sentTo.isEmpty();
}
