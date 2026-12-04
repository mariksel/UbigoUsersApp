/**
 * Restaurants' words (docs/design/modules/restaurants.md): Home, search, the restaurant page and
 * the item sheet. Part of the text catalogue, as `TEXT.restaurants`.
 */
export const RESTAURANTS_TEXT = {
    /** Each food category's label, keyed by the text of Restaurants' `Cuisine` codes. */
    cuisines: {
        Pizza: 'Pizza',
        Italian: 'Italian',
        Byrek: 'Byrek',
        Bakery: 'Bakery',
        Grill: 'Grill',
        Albanian: 'Albanian',
        Burgers: 'Burgers',
        Sushi: 'Sushi',
        Asian: 'Asian',
        Healthy: 'Healthy',
        Salads: 'Salads',
        Coffee: 'Coffee',
        Breakfast: 'Breakfast',
        Desserts: 'Desserts',
    },
    /** What joins a restaurant's cuisines and its neighbourhood: `Pizza · Italian`. */
    separator: ' · ',
    openness: {
        openUntil: (time: string): string => `Open until ${time}`,
        openAroundTheClock: 'Open 24 hours',
        opensAt: (time: string): string => `Opens at ${time}`,
        opensTomorrowAt: (time: string): string => `Opens tomorrow at ${time}`,
        closedUntil: (opening: string): string => `Closed · ${opening}`,
    },
    home: {
        deliverTo: 'Deliver to',
        changeAddress: (address: string): string => `Deliver to ${address}. Change the address`,
        setAddress: 'Set your delivery address',
        notifications: 'Notifications',
        categories: 'Food categories',
        allCategories: 'All',
        quickHeading: 'Quick to your door',
        allHeading: 'All restaurants',
        deliverCount: (count: number): string =>
            count === 1 ? '1 delivers to you' : `${count} deliver to you`,
        loading: 'Finding the restaurants that deliver to you…',
        noneDeliver: 'No restaurant delivers to this address yet.',
        changeAddressAction: 'Change the address',
        failed: 'The restaurants could not be loaded. Check the connection and try again.',
        retry: 'Try again',
    },
    search: {
        heading: 'Search',
        prompt: 'Find restaurants and dishes that deliver to you.',
        restaurants: 'Restaurants',
        dishes: 'Dishes',
        noResults: (text: string): string => `Nothing that delivers to you matches “${text}”.`,
        dishAt: (restaurant: string): string => `At ${restaurant}`,
        failed: 'The search could not be done. Check the connection and try again.',
    },
    restaurant: {
        back: 'Back',
        ratings: (count: number): string => (count === 1 ? '1 rating' : `${count} ratings`),
        noRatings: 'No ratings yet',
        minutesRange: (from: number, to: number): string => `${from}–${to}`,
        minutes: 'minutes',
        delivery: 'delivery',
        noDelivery: 'Does not deliver to your address',
        menuCategories: 'Menu categories',
        closedNote: 'This restaurant is closed now. You can read the menu, but not order yet.',
        notFound: 'This restaurant does not exist.',
        failed: 'The restaurant could not be loaded. Check the connection and try again.',
        loading: 'Loading the menu…',
        unavailable: 'Unavailable',
        openItem: (name: string): string => `${name}: see the options`,
    },
    item: {
        from: (price: string): string => `From ${price}`,
        addToCart: 'Add to cart',
        unavailable: 'This item is unavailable right now.',
    },
} as const;
