import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { expect, it } from 'vitest';

import { ProfilePage } from './profile-page';

it('links to the demo controls', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(ProfilePage);
    await fixture.whenStable();

    const link = (fixture.nativeElement as HTMLElement).querySelector('a.demo-link');

    expect(link?.getAttribute('href')).toBe('/demo');
    expect(link?.textContent.trim()).toBe('Demo controls');
});
