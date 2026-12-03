import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { Icon } from './icon';
import { ICON_SHAPES, IconName, IconSize } from './icon-shapes';

const NAMES = Object.values(IconName);

async function render(name: IconName, size?: IconSize): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(Icon);
    fixture.componentRef.setInput('name', name);
    if (size !== undefined) {
        fixture.componentRef.setInput('size', size);
    }
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
}

describe('an icon', () => {
    it.each(NAMES)('draws %s', async (name) => {
        const element = await render(name);

        const paths = element.querySelectorAll('path');
        expect(paths).toHaveLength(ICON_SHAPES[name].paths.length);
    });

    it('is hidden from screen readers, as its holder names it', async () => {
        const element = await render(IconName.Home);

        expect(element.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    });

    it('fills only the star', async () => {
        const star = await render(IconName.Star);
        const home = await render(IconName.Home);

        expect(star.querySelector('svg')?.classList).toContain('is-filled');
        expect(home.querySelector('svg')?.classList).not.toContain('is-filled');
    });

    it('takes a smaller size', async () => {
        const element = await render(IconName.Plus, IconSize.Small);

        expect(element.classList).toContain('sm');
    });
});
