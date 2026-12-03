import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { Button } from './button';
import { ButtonVariant, ButtonWidth, IconButtonLook } from './button-look';
import { Icon } from '../icon/icon';
import { IconName } from '../icon/icon-shapes';
import { IconButton } from './icon-button';

const WIDTHS = Object.values(ButtonWidth);

const VARIANTS = Object.values(ButtonVariant);

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Button, Icon, IconButton],
    template: `
        <button
            appButton
            type="button"
            [variant]="variant()"
            [width]="width()"
            [isSmall]="isSmall()"
            [disabled]="isDisabled()"
        >
            {{ 'Place order' }}
        </button>
        <button appIconButton type="button" [label]="'Back'" [look]="look">
            <app-icon [name]="back" />
        </button>
    `,
})
class Host {
    readonly variant = signal<ButtonVariant>(ButtonVariant.Primary);
    readonly width = signal<ButtonWidth>(ButtonWidth.Auto);
    readonly isSmall = signal(false);
    readonly isDisabled = signal(false);
    readonly look = IconButtonLook.Floating;
    readonly back = IconName.Back;
}

async function render(change: (host: Host) => void = (): void => undefined): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(Host);
    change(fixture.componentInstance);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
}

describe('a button', () => {
    it('is a native button with its label', async () => {
        const element = await render();

        const button = element.querySelector('button')!;
        const text = button.textContent.trim();
        expect(text).toBe('Place order');
        expect(button.classList).toContain('variant-primary');
    });

    it.each(VARIANTS)('takes the %s style', async (variant) => {
        const element = await render((host) => {
            host.variant.set(variant);
        });

        expect(element.querySelector('button')?.classList).toContain(`variant-${variant}`);
    });

    it.each(WIDTHS)('takes the %s width', async (width) => {
        const element = await render((host) => {
            host.width.set(width);
        });

        expect(element.querySelector('button')?.classList).toContain(`width-${width}`);
    });

    it('can be small', async () => {
        const element = await render((host) => {
            host.isSmall.set(true);
        });

        expect(element.querySelector('button')?.classList).toContain('is-small');
    });

    it('can be disabled', async () => {
        const element = await render((host) => {
            host.isDisabled.set(true);
        });

        expect(element.querySelector('button')?.disabled).toBe(true);
    });
});

describe('an icon button', () => {
    it('is named by its label and takes its look', async () => {
        const element = await render();

        const button = element.querySelector('button[appIconButton]')!;
        const ariaLabel = button.getAttribute('aria-label');
        expect(ariaLabel).toBe('Back');
        expect(button.classList).toContain('look-floating');
    });
});
