import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { Switch } from './switch';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Switch],
    template: `<button
        appSwitch
        type="button"
        aria-label="Order updates"
        [isOn]="isOn()"
    ></button>`,
})
class Host {
    readonly isOn = signal(false);
}

async function rendered(isOn: boolean): Promise<HTMLButtonElement> {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.isOn.set(isOn);
    await fixture.whenStable();
    return (fixture.nativeElement as HTMLElement).querySelector('button')!;
}

describe('a switch', () => {
    it('is a named switch', async () => {
        const button = await rendered(false);

        const role = button.getAttribute('role');
        const name = button.getAttribute('aria-label');
        expect(role).toBe('switch');
        expect(name).toBe('Order updates');
    });

    it('says when it is off', async () => {
        const button = await rendered(false);

        const isChecked = button.getAttribute('aria-checked');
        expect(isChecked).toBe('false');
        expect(button.classList).not.toContain('is-on');
    });

    it('says when it is on', async () => {
        const button = await rendered(true);

        const isChecked = button.getAttribute('aria-checked');
        expect(isChecked).toBe('true');
        expect(button.classList).toContain('is-on');
    });
});
