/** The support chat's words (docs/design/modules/support.md). */
export const SUPPORT_TEXT = {
    loading: 'Loading your chats…',
    conversations: 'Your chats',
    general: 'Ubigo support',
    generalText: 'Questions about the app or your account',
    aboutOrder: (orderNumber: number, restaurant: string): string =>
        `Order UB-${orderNumber} · ${restaurant}`,
    chatAboutOrder: (orderNumber: number): string => `Chat about order UB-${orderNumber}`,
    noMessages: 'No messages yet',
    youWrote: (text: string): string => `You: ${text}`,
    empty: 'Write to us and Ubigo support will reply here.',
    composerLabel: 'Write a message',
    composerPlaceholder: 'Write a message',
    send: 'Send',
    signInText: 'Sign in so support knows who is writing.',
    signInTitle: 'Sign in to chat with support',
    notFound: 'This chat was not found.',
    backToChats: 'Back to your chats',
    couldNotLoad: 'Your chats could not be loaded. Check your connection and try again.',
} as const;
