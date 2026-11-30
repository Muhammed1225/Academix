import { api } from './api';

export interface ConnectionRequest {
  id: number;
  person: { id: string; name: string; subtitle: string; avatar?: string; profileFrame?: string; verification: string };
  note?: string;
  status: 'pending' | 'accepted' | 'declined';
  direction: 'incoming' | 'outgoing';
  createdAt: string;
  respondedAt?: string;
}

/** Sends a connection invitation (the addressee gets a notification). */
export async function sendConnectionRequest(userId: string, note: string): Promise<ConnectionRequest> {
  return api('/api/connections/requests', { method: 'POST', body: { userId, ...(note.trim() ? { note: note.trim() } : {}) } });
}

export function listConnectionRequests(direction: 'incoming' | 'outgoing' = 'incoming') {
  return api<ConnectionRequest[]>(`/api/connections/requests?direction=${direction}`);
}

export function respondToConnectionRequest(id: number, accept: boolean) {
  return api<ConnectionRequest>(`/api/connections/requests/${id}/${accept ? 'accept' : 'decline'}`, { method: 'POST' });
}

export function cancelConnectionRequest(id: number) {
  return api(`/api/connections/requests/${id}`, { method: 'DELETE' });
}

export function listConnections() {
  return api<ConnectionRequest[]>('/api/connections');
}

export function removeConnection(userId: string) {
  return api(`/api/connections/${encodeURIComponent(userId)}`, { method: 'DELETE' });
}
