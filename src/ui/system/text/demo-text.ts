/**
 * The demo controls page's words (docs/design/modules/demo.md,
 * docs/design/ui/README.md#demo-controls).
 */
export const DEMO_TEXT = {
    intro: 'Developer controls for the fake backend. They exist only while the fakes are bound.',
    clock: {
        heading: 'Clock speed',
        speed: (speed: number): string => `${speed}×`,
        speedLabel: (speed: number): string => `Run the clock at ${speed} times real time`,
    },
    orders: {
        heading: 'Orders in progress',
        none: 'No order is in progress.',
        refresh: 'Refresh the list',
        choose: 'Choose an order',
        label: (number: number, restaurant: string, status: string): string =>
            `#${number} · ${restaurant} · ${status}`,
        advance: 'Advance to the next step',
        cancelAsSupport: 'Cancel as support',
        moveDriverOn: 'Move the driver on',
        declineNext: 'Decline the next order',
        placeSample: 'Place a sample order',
        sampleNote:
            'The sample order is the mockups’ Pizzeria Vesa order, to the demo Home address, paid in cash. It signs the demo customer in first if no one is signed in.',
    },
    support: {
        heading: 'Support chat',
        sendReplyNow: 'Send the support reply now',
    },
    account: {
        heading: 'Sign-in',
        signInAsDemo: 'Sign in as the demo customer',
        showSmsCode: 'Show the last SMS code',
        smsCode: (code: string): string => `Last SMS code: ${code}`,
        noSmsCode: 'No SMS code has been sent since the app started.',
        endSession: 'End the session',
    },
    cart: {
        heading: 'Cart',
        fillSample: 'Fill the sample cart',
        empty: 'Empty the cart',
        sampleNote:
            'The sample cart is the mockups’ cart: 2 Pepperoni pizzas and a Caesar salad from Pizzeria Vesa.',
    },
    failures: {
        heading: 'Errors',
        failNextCall: 'Fail the next call',
        armed: 'The next backend call will fail with "network unavailable".',
    },
    reset: {
        heading: 'Demo data',
        reset: 'Reset demo data',
        confirmQuestion:
            'This restores the sample data, empties the cart, the addresses and notifications on this device, sets the clock back to real time, and signs you out.',
        confirm: 'Reset',
        cancel: 'Keep the data',
    },
    outcome: {
        done: (control: string): string => `Done: ${control}.`,
        failed: (control: string, code: string): string => `${control} failed (${code}).`,
        speedSet: (speed: number): string => `The clock runs at ${speed}× now.`,
        failNextArmed: 'The next backend call will fail.',
        signedIn: 'Signed in as the demo customer, +355 69 000 0001.',
        samplePlaced: 'Placed a sample order from Pizzeria Vesa. It moves on with the clock.',
        sampleClosed:
            'Pizzeria Vesa is closed now, so no sample order was placed. Try again while it is open.',
        cartFilled: 'The cart holds the sample cart from Pizzeria Vesa.',
        cartEmptied: 'The cart is empty.',
    },
} as const;
