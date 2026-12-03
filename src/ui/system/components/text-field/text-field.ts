import { _IdGenerator } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';

/**
 * An outlined field with its label, help and error text: 52 px, with a 2 px primary outline and
 * a soft ring on focus. The error replaces the help and marks the field invalid.
 */
@Component({
    selector: 'app-text-field',
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './text-field.html',
    styleUrls: ['../field.css', './text-field.css'],
})
export class TextField {
    protected readonly id = inject(_IdGenerator).getId('app-text-field-');
    readonly label = input.required<string>();
    readonly value = input('');
    readonly placeholder = input('');
    readonly help = input('');
    readonly error = input('');
    /** Several lines, as for a note to the restaurant. */
    readonly isMultiline = input(false);
    /** What the browser may fill in, such as `given-name`. */
    readonly autocomplete = input('off');
    readonly valueChange = output<string>();
}
