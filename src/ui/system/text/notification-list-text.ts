/** The notifications list's words, behind the home bell (docs/design/modules/notifications.md). */
export const NOTIFICATION_LIST_TEXT = {
    backHome: 'Back to Home',
    empty: 'No notifications yet',
    emptyText: 'News about your orders and support replies will appear here.',
    unread: 'Unread',
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    dayAndTime: (day: number, month: string, time: string): string => `${day} ${month}, ${time}`,
} as const;
