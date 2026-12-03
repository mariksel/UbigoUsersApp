import { _IdGenerator } from '@angular/cdk/a11y';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    input,
    output,
    signal,
} from '@angular/core';

import { codeBoxes, codeDigits, SMS_CODE_LENGTH } from './code-boxes';
import type { ICodeBox } from './code-boxes';

/**
 * The SMS code: six boxes, one digit each, moving on as each is typed. It is one field drawn as
 * boxes, so the phone can fill the code from the SMS and a screen reader hears one field.
 */
@Component({
    selector: 'app-code-input',
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './code-input.html',
    styleUrls: ['../field.css', './code-input.css'],
})
export class CodeInput {
    protected readonly id = inject(_IdGenerator).getId('app-code-input-');
    protected readonly length = SMS_CODE_LENGTH;
    protected readonly isFocused = signal(false);
    protected readonly boxes = computed((): ICodeBox[] => {
        const code = this.code();
        const isFocused = this.isFocused();
        return codeBoxes(code, SMS_CODE_LENGTH, isFocused);
    });
    readonly label = input.required<string>();
    readonly code = input('');
    readonly error = input('');
    readonly codeChange = output<string>();

    protected changeCode(typed: string): void {
        const code = codeDigits(typed, SMS_CODE_LENGTH);
        this.codeChange.emit(code);
    }
}
