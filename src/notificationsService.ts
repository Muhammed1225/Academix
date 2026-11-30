import { api } from './api';
import type { AuthenticatedUser } from './store';

export interface NotificationItem {
  id: string;
  type: 'message' | 'system';
  category?: 'payment_successful' | 'payment_failed';
  senderName: string;
  senderAvatar?: string;
  text: string;
  href: string;
  conversationId?: string;
  createdAt: string;
  readAt: string | null;
}

export interface NotificationPreferences {
  messages: boolean;
  mentions: boolean;
  updates: boolean;
}

export type NotificationFilter = 'all' | 'unread' | 'messages' | 'updates';

export function notificationFilterOptions(filter: NotificationFilter) {
  return {
    unread: filter === 'unread',
    type: filter === 'messages' ? 'message' as const : filter === 'updates' ? 'system' as const : undefined,
  };
}

export interface NotificationPage {
  items: NotificationItem[];
  totalCount: number;
  unreadCount: number;
  unreadMessageCount: number;
  hasMore: boolean;
}

export interface NotificationInput {
  id: string;
  type: NotificationItem['type'];
  category?: NotificationItem['category'];
  senderName: string;
  senderAvatar?: string;
  text: string;
  href: string;
  conversationId?: string;
}

async function request<T>(path: string, _user: AuthenticatedUser | null, init: { method?: string; body?: string } = {}): Promise<T> {
  return api<T>(path, { method: init.method, ...(init.body !== undefined ? { body: JSON.parse(init.body) as unknown } : {}) });
}

export function notifyNotificationsChanged() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('academix:notifications-changed'));
}

export async function listNotifications(
  user: AuthenticatedUser,
  options: { offset?: number; limit?: number; unread?: boolean; type?: NotificationItem['type'] } = {},
) {
  const params = new URLSearchParams({
    offset: String(options.offset ?? 0),
    limit: String(options.limit ?? 20),
    ...(options.unread ? { unread: 'true' } : {}),
    ...(options.type ? { type: options.type } : {}),
  });
  return request<NotificationPage>(`/api/notifications?${params}`, user);
}

export async function createNotification(
  user: AuthenticatedUser,
  input: NotificationInput,
  announce = true,
) {
  const result = await request<{ notification: NotificationItem | null }>(
    '/api/notifications',
    user,
    { method: 'POST', body: JSON.stringify(input) },
  );
  if (announce) notifyNotificationsChanged();
  return result.notification;
}

export async function markNotificationRead(user: AuthenticatedUser, notificationId: string) {
  const result = await request<{ unreadCount: number; unreadMessageCount: number; conversationId: string | null }>(
    `/api/notifications/${encodeURIComponent(notificationId)}/read`,
    user,
    { method: 'PATCH' },
  );
  notifyNotificationsChanged();
  return result;
}

export async function markConversationNotificationsRead(user: AuthenticatedUser, conversationId: string) {
  const result = await request<{ unreadCount: number; unreadMessageCount: number }>(
    `/api/notifications/conversation/${encodeURIComponent(conversationId)}/read`,
    user,
    { method: 'PATCH' },
  );
  notifyNotificationsChanged();
  return result;
}

export async function markAllNotificationsRead(user: AuthenticatedUser) {
  const result = await request<{ unreadCount: number; unreadMessageCount: number }>(
    '/api/notifications/read-all',
    user,
    { method: 'PATCH' },
  );
  notifyNotificationsChanged();
  return result;
}

export async function getNotificationPreferences(user: AuthenticatedUser) {
  return request<{ preferences: NotificationPreferences }>('/api/notifications/preferences', user);
}

export async function saveNotificationPreferences(
  user: AuthenticatedUser,
  preferences: NotificationPreferences,
) {
  return request<{ preferences: NotificationPreferences }>(
    '/api/notifications/preferences',
    user,
    { method: 'PUT', body: JSON.stringify(preferences) },
  );
}
