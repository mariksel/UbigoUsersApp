import { endSentence } from './sentences';

/**
 * The words of the notifications, as banners and in the list behind the bell
 * (docs/design/modules/notifications.md): order news, support replies, and the events the extended
 * features add (FND-100, answering U192).
 */
export const NOTIFICATIONS_TEXT = {
    source: 'Ubigo',
    theRestaurant: 'The restaurant',
    accepted: (restaurant: string): string => `${restaurant} accepted your order`,
    acceptedText: (minutes: number): string => `Ready in about ${minutes} min.`,
    declined: (restaurant: string): string => `${restaurant} declined your order`,
    declinedText: (reason: string): string => `Reason: ${reason}`,
    onTheWay: 'Your order is on the way',
    onTheWayText: (restaurant: string): string =>
        endSentence(`The driver has picked up your order from ${restaurant}`),
    delivered: 'Your order was delivered',
    deliveredText: (restaurant: string): string =>
        endSentence(`Enjoy your meal from ${restaurant}`),
    supportReply: 'Ubigo support replied',
    soldOut: (restaurant: string): string => `${restaurant} ran out of an item`,
    soldOutText: 'Choose the substitute, remove the item, or cancel, within 5 minutes.',
    partDeclined: (restaurant: string): string => `${restaurant} declined its part of your order`,
    partDeclinedText: (reason: string): string =>
        `Reason: ${reason} The rest of your order goes ahead.`,
    readyForPickup: 'Your order is ready for pickup',
    readyForPickupText: (restaurant: string): string => endSentence(`Collect it at ${restaurant}`),
    scheduledAccepted: (restaurant: string): string =>
        `${restaurant} accepted your scheduled order`,
    scheduledAcceptedText: 'It is planned for the start of your time slot.',
    driverMessage: 'Your driver sent a message',
    refunded: 'Your refund was given',
    refundedAsCredits: (amount: string): string => `${amount} was added to your credits.`,
    refundedToCard: (amount: string): string => `${amount} is on its way back to your card.`,
    creditsReceived: (amount: string): string => `You received ${amount} in credits`,
    creditsReceivedText: 'They are in your wallet.',
    creditsExpiring: (amount: string): string => `${amount} of your credits expire soon`,
    creditsExpiringText: (date: string): string => `They expire on ${date}.`,
    trialEnding: 'Your free trial ends in 2 days',
    trialEndingText: (date: string): string => `It ends on ${date}.`,
    renewalCharged: 'Your membership was renewed',
    renewalChargedText: (amount: string): string => `${amount} was charged to your card.`,
    renewalRefused: 'Your membership could not be renewed',
    renewalRefusedText: 'Your card was refused. We will try again for 3 days.',
    friendJoined: (name: string): string => `${name} joined your group order`,
    aFriend: 'A friend',
    friendJoinedText: 'They can now add their items.',
    groupPlaced: (name: string): string => `${name} placed your group order`,
    theHost: 'The host',
    groupPlacedText: 'Follow it on the order page.',
    date: (day: number, month: string): string => `${day} ${month}`,
} as const;
