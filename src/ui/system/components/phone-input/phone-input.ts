import { _IdGenerator } from '@angular/cdk/a11y';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    input,
    output,
} from '@angular/core';

import { TEXT } from '../../text/text';
import { formatNationalNumber, NATIONAL_NUMBER_LENGTH, nationalDigits } from './phone-number';

/**
 * A phone number: a fixed `+355` prefix and the national number, for Albanian mobile numbers only
 * (FND-9, FND-11). It reports national digits only; whether they make a valid number is the
 * caller's to say, through the error.
 */
@Component({
    selector: 'app-phone-input',
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './phone-input.html',
    styleUrls: ['../field.css', './phone-input.css'],
})
export class PhoneInput {
    protected readonly id = inject(_IdGenerator).getId('app-phone-input-');
    protected readonly text = TEXT.phone;
    /** Room for the digits and the two spaces between their groups. */
    protected readonly maxLength = NATIONAL_NUMBER_LENGTH + 2;
    protected readonly shown = computed((): string => {
        const digits = this.digits();
        return formatNationalNumber(digits);
    });
    readonly label = input.required<string>();
    /** The national digits, without +355. */
    readonly digits = input('');
    readonly help = input('');
    readonly error = input('');
    readonly digitsChange = output<string>();

    protected changeNumber(typed: string): void {
        const digits = nationalDigits(typed);
        this.digitsChange.emit(digits);
    }
}
