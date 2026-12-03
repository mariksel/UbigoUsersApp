/**
 * Finds the text a template shows to people that is written in it rather than read from the text
 * catalogue (FND-10): words between tags, and words in the attributes people hear or see. Bound
 * values, interpolations, and the built-in control flow are not text.
 */

/** The attributes whose static value a person sees or hears. */
const SHOWN_ATTRIBUTES = [
    'aria-label',
    'aria-description',
    'aria-roledescription',
    'aria-valuetext',
    'aria-placeholder',
    'placeholder',
    'title',
    'alt',
    'label',
];
const LETTER = /\p{L}/u;
const COMMENTS = /<!--[\s\S]*?-->/g;
const INTERPOLATIONS = /\{\{[\s\S]*?\}\}/g;
const ENTITIES = /&(?:[a-z]+|#\d+|#x[\da-f]+);/gi;
const TAGS = /<[^>]*>/g;
const STATIC_ATTRIBUTES = /\s([a-z-]+)="([^"]*)"/g;
const BLOCK_START = /@[a-z]+(?:\s+if)?/g;

/** Every piece of literal text that a person would see or hear in a template. */
export function findLiteralText(template: string): string[] {
    const source = template.replace(COMMENTS, '');
    const attributes = [...source.matchAll(TAGS)].flatMap((tag) => shownAttributes(tag[0]));
    const withoutBindings = source.replace(INTERPOLATIONS, ' ').replace(ENTITIES, ' ');
    const withoutTags = withoutBindings.replace(TAGS, ' ');
    const text = withoutControlFlow(withoutTags);
    const words = text
        .split(/\s+/)
        .filter((word) => LETTER.test(word))
        .map((word) => `text: ${word}`);
    return [...attributes, ...words];
}

function shownAttributes(tag: string): string[] {
    return [...tag.matchAll(STATIC_ATTRIBUTES)]
        .filter(([, name, value]) => SHOWN_ATTRIBUTES.includes(name!) && LETTER.test(value!))
        .map(([, name, value]) => `${name}: ${value}`);
}

/** Removes `@if (...)`, `@for (...)`, `@else`, `@let name = ...;` and the blocks' braces. */
function withoutControlFlow(text: string): string {
    let result = '';
    let index = 0;
    while (index < text.length) {
        BLOCK_START.lastIndex = index;
        const match = BLOCK_START.exec(text);
        if (match === null) {
            result += text.slice(index);
            break;
        }
        result += text.slice(index, match.index);
        index = skipBlockHeader(text, match.index + match[0].length, match[0] === '@let');
    }
    return result.replace(/[{}]/g, ' ');
}

function skipBlockHeader(text: string, from: number, isLet: boolean): number {
    if (isLet) {
        return text.indexOf(';', from) + 1;
    }
    const rest = text.slice(from);
    const start = from + rest.length - rest.trimStart().length;
    if (text.charAt(start) !== '(') {
        return start;
    }
    let index = start;
    let depth = 0;
    do {
        depth += text.charAt(index) === '(' ? 1 : 0;
        depth -= text.charAt(index) === ')' ? 1 : 0;
        index += 1;
    } while (depth > 0 && index < text.length);
    return index;
}

/** The inline templates in a component's source, as written between quotes or backticks. */
export function inlineTemplates(source: string): string[] {
    const found = source.matchAll(/\btemplate:\s*(['`])([\s\S]*?)\1/g);
    return [...found].map((match) => match[2]!);
}
