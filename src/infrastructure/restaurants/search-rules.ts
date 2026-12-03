/**
 * The fake backend's search rules (REQ-DISC-3): a name matches when it holds the searched text,
 * ignoring case, accents and extra spaces, so "fergese" finds "Fërgesë" and "BYREK" finds
 * "Byrek with spinach".
 */

const ACCENTS = /\p{Diacritic}/gu;
const SPACES = /\s+/g;

/** Text as search compares it: lower case, without accents, and with single spaces. */
export function searchable(text: string): string {
    const decomposed = text.normalize('NFD');
    const plain = decomposed.replace(ACCENTS, '');
    const spaced = plain.replace(SPACES, ' ');
    return spaced.trim().toLowerCase();
}

/** Whether a name matches searched text that is already searchable; blank text matches nothing. */
export const isMatch = (name: string, searched: string): boolean =>
    searched !== '' && searchable(name).includes(searched);
