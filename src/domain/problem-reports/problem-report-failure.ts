/**
 * Why a problem report could not do what was asked (docs/design/modules/problem-reports.md). No
 * one signed in fails as Account's `session.ended`, and an order not found as reading it from
 * Orders does.
 */
export const ProblemReportFailure = {
    /** No such report, or it is not the signed-in customer's. */
    NotFound: 'problemReport.notFound',
    /** The order has not been delivered, so there is nothing to report yet (FND-82). */
    NotDelivered: 'problemReport.notDelivered',
    /** More than 24 hours have passed since the order was delivered (FND-82). */
    WindowClosed: 'problemReport.windowClosed',
    /** The order already has its report: there is one report per order (FND-100). */
    AlreadyReported: 'problemReport.alreadyReported',
    /** The report names no item of the order. */
    NoItems: 'problemReport.noItems',
    /** The report names an item the order does not have. */
    UnknownItem: 'problemReport.unknownItem',
    /**
     * The report names one of the order's lines twice, or no units of it, or more units than
     * the line has (U201).
     */
    UnitsNotOrdered: 'problemReport.unitsNotOrdered',
    /** The report has more than 3 photos (FND-100). */
    TooManyPhotos: 'problemReport.tooManyPhotos',
    /** A photo is over 1600 px on its longer side, or over 1 MB (FND-100, U209). */
    PhotoTooLarge: 'problemReport.photoTooLarge',
    /** A photo is not a JPEG or PNG image whose size can be read (U209). */
    PhotoUnreadable: 'problemReport.photoUnreadable',
    /**
     * The delivery came no more than 30 minutes past its latest estimate, which is not very late
     * (FND-100).
     */
    NotVeryLate: 'problemReport.notVeryLate',
    /** The order was not paid by card, so its refund is always credits (FND-82). */
    RefundMethodFixed: 'problemReport.refundMethodFixed',
    /** The report already has its refund: set on review, or at once for missing items. */
    AlreadyReviewed: 'problemReport.alreadyReviewed',
    /** A refund must be for more than nothing. */
    NoRefundAmount: 'problemReport.noRefundAmount',
    /** Ubigo's review approves at most the order's food total plus its delivery fee (U201). */
    OverOrderTotal: 'problemReport.overOrderTotal',
    /** A pickup order cannot be reported as very late (FND-100, U209). */
    VeryLateNotForPickup: 'problemReport.veryLateNotForPickup',
} as const;

/** One of the values of {@link ProblemReportFailure}. */
export type ProblemReportFailure =
    (typeof ProblemReportFailure)[keyof typeof ProblemReportFailure];
