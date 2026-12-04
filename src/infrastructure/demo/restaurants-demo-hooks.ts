import type { DemoOutcome } from '../../application-core/demo/demo-outcome';
import { toDemoOutcome } from '../../application-core/demo/demo-outcome';
import type { IDemoWarehouse } from '../../application-core/demo/demo-feature-views';
import type { MenuItem } from '../../domain/restaurants/menu-item';
import type { MenuItemId } from '../../domain/restaurants/menu-item-id';
import type { Review } from '../../domain/restaurants/review';
import type { ReviewId } from '../../domain/restaurants/review-id';
import { toReviewId } from '../../domain/restaurants/review-id';
import type { WarehouseId } from '../../domain/restaurants/warehouse-id';
import type { Count } from '../../domain/system/math/math';
import { succeed } from '../../domain/system/results/result';
import type { FakeReviews } from '../restaurants/fake-reviews';
import { REVIEWS_STORE } from '../restaurants/fake-reviews';
import type { FakeWarehouses } from '../restaurants/fake-warehouses';
import type { SampleShopsSwitch } from '../restaurants/sample-shops';
import { UBIGO_PRODUCTS_MENU } from '../restaurants/ubigo-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';

/** The newest review first. */
const byNewest = (first: Review, second: Review): number =>
    second.postedAt.epochMilliseconds - first.postedAt.epochMilliseconds;

/**
 * The demo controls' hooks on the Restaurants fake (I02-E08-025): whether the sample shops are
 * listed, Ubigo's warehouses and their stock, and the public reviews, which a restaurant replies
 * to and Ubigo hides. None of them asks the "fail the next call" switch.
 */
export class RestaurantsDemoHooks {
    constructor(
        private readonly backend: IndexedDbFakeBackendData,
        private readonly shops: SampleShopsSwitch,
        private readonly warehouseStock: FakeWarehouses,
        private readonly publicReviews: FakeReviews,
    ) {}

    /** Whether discovery and search list the sample shops. */
    areSampleShopsIncluded(): Promise<boolean> {
        return this.shops.isIncluded();
    }

    /** Lists the sample shops beside the mockups' restaurants, or leaves them out. */
    async includeSampleShops(isIncluded: boolean): Promise<DemoOutcome> {
        await this.shops.include(isIncluded);
        return succeed(undefined);
    }

    /** Ubigo's products, which its warehouses stock. */
    ubigoProducts(): readonly MenuItem[] {
        return UBIGO_PRODUCTS_MENU.allItems().toArray();
    }

    /** Ubigo's warehouses, each with its stock now, in the sample data's order. */
    async warehouses(): Promise<readonly IDemoWarehouse[]> {
        const listed = this.warehouseStock.warehouses().map(async (warehouse) => {
            const stock = await this.warehouseStock.stockOf(warehouse.id);
            return { warehouse, stock: stock ?? null };
        });
        return Promise.all(listed);
    }

    /** Sets how many of a Ubigo product a warehouse has, such as none. */
    async setWarehouseStock(
        warehouseId: WarehouseId,
        productId: MenuItemId,
        quantity: Count,
    ): Promise<DemoOutcome> {
        const set = await this.warehouseStock.setQuantity(warehouseId, productId, quantity);
        return toDemoOutcome(set);
    }

    /** Every public review still served, of every restaurant, the newest first. */
    async reviews(): Promise<readonly Review[]> {
        const records = await this.backend.store(REVIEWS_STORE).getAll();
        const served = records.filter((record) => !record.isHidden);
        const reading = served.map((record) => {
            const id = toReviewId(record.reviewId);
            return this.publicReviews.reviewOf(id);
        });
        const read = await Promise.all(reading);
        const reviews = read.filter((review): review is Review => review !== undefined);
        return reviews.toSorted(byNewest);
    }

    /** The restaurant replies to a review, replacing any earlier reply. */
    async replyToReview(reviewId: ReviewId, text: string): Promise<DemoOutcome> {
        const replied = await this.publicReviews.replyToReview(reviewId, text);
        return toDemoOutcome(replied);
    }

    /** Ubigo hides a review, which is then no longer served. */
    async hideReview(reviewId: ReviewId): Promise<DemoOutcome> {
        const hidden = await this.publicReviews.hideReview(reviewId);
        return toDemoOutcome(hidden);
    }
}
