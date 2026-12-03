/**
 * The words of the order screens: the orders list, an order's tracking, its receipt and its
 * rating (docs/design/modules/orders.md, tracking.md, ratings.md). The catalogue holds them as
 * `TEXT.orderScreens`; the statuses and reasons stay in `TEXT.orders`.
 */
export const ORDER_SCREENS_TEXT = {
    /** An order's number as the customer reads it: `UB-4821`. */
    number: (number: number): string => `UB-${number}`,
    /** The short month names, January first, for the dates of orders. */
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    date: (day: number, month: string, time: string): string => `${day} ${month}, ${time}`,
    itemCount: (count: number): string => `${count} ${count === 1 ? 'item' : 'items'}`,
    summary: (items: string, total: string): string => `${items} · ${total}`,
    list: {
        inProgress: 'In progress',
        past: 'Past orders',
        empty: 'No orders yet',
        emptyText: 'When you order, your orders show up here.',
        browse: 'Find a restaurant',
        signedOut: 'Sign in to see your orders',
        signedOutText:
            'Your orders in progress and your past orders show up here once you sign in.',
        signIn: 'Sign in',
        failed: 'Your orders could not be loaded.',
        retry: 'Try again',
        more: 'Show more orders',
        loading: 'Loading your orders…',
        rowLabel: (restaurant: string, number: string, status: string): string =>
            `${restaurant}, order ${number}, ${status}`,
    },
    order: {
        title: (number: string): string => `Order ${number}`,
        back: 'Back to orders',
        loading: 'Loading the order…',
        notFound: 'This order could not be found.',
        signedOut: 'Sign in to see this order',
        failed: 'The order could not be loaded.',
    },
    tracking: {
        caption: (number: string, restaurant: string): string => `Order ${number} · ${restaurant}`,
        waitingTitle: 'Waiting for the restaurant',
        waitingText: (restaurant: string): string =>
            `We will let you know as soon as ${restaurant} accepts your order.`,
        arrivingTitle: (time: string): string => `Arriving at ${time}`,
        inAbout: (minutes: number): string => `In about ${minutes} min`,
        anyMinute: 'Any minute now',
        preparingText: (restaurant: string): string => `${restaurant} is preparing your order`,
        onTheWayText: 'your driver is on the way',
        withTime: (lead: string, text: string): string => `${lead} · ${text}`,
        placed: 'Order placed',
        waitingStep: (restaurant: string): string => `Waiting for ${restaurant} to accept`,
        sent: (time: string): string => `Sent ${time}`,
        acceptedStep: (restaurant: string): string => `Accepted by ${restaurant}`,
        acceptedDetail: (time: string, minutes: number): string =>
            `${time} · ready in about ${minutes} min`,
        pickedUp: (time: string): string => `Picked up ${time}`,
        expected: (time: string): string => `Expected around ${time}`,
        cancel: 'Cancel order',
        cancelNote: 'You can cancel until the restaurant accepts your order.',
        notice: 'The restaurant has accepted your order, so it can no longer be cancelled in the app. If something is wrong, chat with support.',
        support: 'Support',
        chat: 'Chat with support',
        chatText: 'We reply here in the app',
        details: 'Order details',
        detailsText: (summary: string): string => `${summary} · cash on delivery`,
        mapLabel: 'Map of the restaurant and the delivery address',
        mapWithDriver: (driver: string): string =>
            `Map of the delivery: ${driver} is riding with your order`,
    },
    receipt: {
        heading: 'Receipt',
        items: 'Items',
        quantity: (count: number): string => `${count}×`,
        subtotal: 'Items subtotal',
        deliveryFee: 'Delivery fee',
        total: 'Total',
        paidInCash: 'Paid in cash on delivery',
        notPaid: 'Nothing was paid: the order was not delivered.',
        payWith: (amount: string, change: string): string =>
            `Paid with ${amount}, change ${change}`,
        address: 'Delivered to',
        addressLine: (street: string, houseNumber: string): string => `${street} ${houseNumber}`,
        times: 'Times',
        declined: 'The restaurant declined this order',
        cancelled: 'This order was cancelled',
        reorder: 'Order again',
    },
    rating: {
        heading: 'Rate your order',
        intro: 'How was it? Your food rating counts toward the restaurant’s rating.',
        food: 'Food',
        delivery: 'Delivery',
        star: (aspect: string, stars: number): string =>
            `${aspect}: ${stars} ${stars === 1 ? 'star' : 'stars'}`,
        comment: 'Comment',
        commentHelp: 'Optional, up to 500 characters',
        send: 'Send rating',
        given: 'Your rating',
        score: (aspect: string, stars: number): string => `${aspect}: ${stars} out of 5`,
    },
} as const;
