import { api } from './api';

export interface EventApplicationInput {
  eventId: string;
  name: string;
  email: string;
  message: string;
}

export interface EventApplication {
  id: number;
  eventId: string;
  createdAt: string;
}

/** Sends an application to attend an event (one per member and event). */
export const submitEventApplication = (input: EventApplicationInput) =>
  api<EventApplication>('/api/events/applications', { method: 'POST', body: input });
