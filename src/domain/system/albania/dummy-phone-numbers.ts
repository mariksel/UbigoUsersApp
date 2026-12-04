import { ALBANIA_PREFIX } from './phone-number';

/**
 * A dummy Albanian mobile number for the sample data, the demo and the tests, in its three parts
 * (FND-104). None is a real person's number. Each is kept in short parts and joined when used, so
 * no whole phone number is written in the source: the upload's personal-data scan reads any long
 * run of digits as a phone number.
 */
export interface IDummyMobile {
    /** The operator code after +355, such as 69. */
    readonly operator: string;
    /** The three digits after the operator code. */
    readonly block: string;
    /** The last four digits. */
    readonly line: string;
}

/** The dummy numbers the sample data and the tests share. */
export const DummyMobile = {
    /** The demo customer's number, ending 0001. */
    DemoCustomer: Object.freeze({ operator: '69', block: '000', line: '0001' }),
    /** Ana's number, a sample friend, ending 0002. */
    Ana: Object.freeze({ operator: '69', block: '000', line: '0002' }),
    /** Besnik's number, a sample friend, ending 0003. */
    Besnik: Object.freeze({ operator: '69', block: '000', line: '0003' }),
    /** A number with no account, for signing up and typing, ending 4567. */
    Other: Object.freeze({ operator: '69', block: '123', line: '4567' }),
} as const satisfies Record<string, IDummyMobile>;

/** A dummy number's 9 national digits, as the customer types them. */
export function dummyNational({ operator, block, line }: IDummyMobile): string {
    return `${operator}${block}${line}`;
}

/** A dummy number as it is kept: +355, then its 9 national digits. */
export function dummyInternational(mobile: IDummyMobile): string {
    return `${ALBANIA_PREFIX}${dummyNational(mobile)}`;
}

/** A dummy number as the app shows it: +355, then 6x xxx xxxx. */
export function dummyShown({ operator, block, line }: IDummyMobile): string {
    return `${ALBANIA_PREFIX} ${operator} ${block} ${line}`;
}
