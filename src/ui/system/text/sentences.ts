/**
 * A sentence ended with one full stop: as it is when it ends with one already, as a name such as
 * `Kodra Burger Co.` does, so the stops do not double.
 */
export const endSentence = (text: string): string => (text.endsWith('.') ? text : `${text}.`);
