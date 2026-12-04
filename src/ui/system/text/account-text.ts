/**
 * Account's words (docs/design/modules/account.md): sign-in, as the approved mockups word it, and
 * the profile, with its saved addresses and notification settings, which the profile shows.
 */
export const ACCOUNT_TEXT = {
    signIn: {
        phoneTitle: 'Sign in',
        phoneIntro: 'Enter your phone number. We will send you a 6-digit code by SMS.',
        phoneLabel: 'Phone number',
        phoneHelp: 'Albanian mobile numbers only.',
        sendCode: 'Send code',
        codeTitle: 'Enter the code',
        codeLabel: '6-digit code',
        sentTo: (phoneNumber: string): string => `Sent to ${phoneNumber}`,
        sentToYourPhone: 'Sent to your phone',
        change: 'Change',
        resendIn: (wait: string): string => `Resend code in ${wait}`,
        verify: 'Verify and continue',
    },
    prompt: {
        title: 'Sign in to see your account',
        text: 'Sign in with your phone number and a one-time SMS code.',
        action: 'Sign in',
    },
    profile: {
        loading: 'Loading your profile…',
        noName: 'No name yet',
        addresses: 'Saved addresses',
        noAddresses: 'No saved addresses yet.',
        streetLine: (street: string, houseNumber: string): string => `${street} ${houseNumber}`,
        addressDetails: (city: string, details: string): string =>
            details === '' ? city : `${city} · ${details}`,
        apartment: (apartment: string): string => `Apartment ${apartment}`,
        notifications: 'Notifications',
        orderUpdates: 'Order updates',
        orderUpdatesText: 'When the restaurant accepts, the driver sets off, and more.',
        supportMessages: 'Support messages',
        supportMessagesText: 'When Ubigo support replies to you.',
        moneyAndMembership: 'Money and membership',
        moneyAndMembershipText: 'Credits, refunds, and your membership trial and renewals.',
        groupOrders: 'Group orders',
        groupOrdersText: 'When a friend joins your group order, or the host places it.',
        help: 'Help',
        chatWithSupport: 'Chat with support',
        chatWithSupportText: 'Questions about an order or the app.',
        account: 'Account',
        signOut: 'Sign out',
        deleteAccount: 'Delete account',
        couldNotLoad: 'Your profile could not be loaded. Check your connection and try again.',
    },
} as const;
