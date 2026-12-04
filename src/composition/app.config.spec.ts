import 'fake-indexeddb/auto';

import { ApplicationInitStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { afterEach, expect, it } from 'vitest';

import { DemoService } from '../application/demo/demo-service';
import { IndexedDbFakeBackendData } from '../infrastructure/system/fake-backend/indexed-db-fake-backend-data';
import { AppReload } from '../ui/system/app-reload';
import { ROUTES } from '../ui/shell/routes';
import { APP_CONFIG } from './app.config';

afterEach(async () => {
    await TestBed.inject(ApplicationInitStatus).donePromise;
    await TestBed.inject(IndexedDbFakeBackendData).close();
});

it('binds the routes', () => {
    TestBed.configureTestingModule({ providers: APP_CONFIG.providers });

    const routes = TestBed.inject(Router).config;

    expect(routes).toEqual(ROUTES);
});

it('binds the fakes, and starts them', async () => {
    TestBed.configureTestingModule({ providers: APP_CONFIG.providers });

    await TestBed.inject(ApplicationInitStatus).donePromise;

    const demo = TestBed.inject(DemoService);
    expect(demo).toBeInstanceOf(DemoService);
});

it("binds the reload to the browser's", () => {
    TestBed.configureTestingModule({ providers: APP_CONFIG.providers });

    const reload = TestBed.inject(AppReload);

    expect(reload).toBeInstanceOf(AppReload);
});
