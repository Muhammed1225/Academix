import type { AuthenticatedUser } from './store';

export interface EventApplicationInput {
  eventId: string;
  name: string;
  email: string;
  message: string;
}

interface EventApplicationResponse {
  application?: {
    id: string;
    eventId: string;
    createdAt: string;
  };
  error?: string;
}

export async function submitEventApplication(user: AuthenticatedUser, input: EventApplicationInput) {
  const response = await fetch('/api/events/applications', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(import.meta.env.DEV ? { 'X-Academix-Test-User': user.id } : {}),
    },
    credentials: 'same-origin',
    body: JSON.stringify(input),
  });

  let result: EventApplicationResponse;
  try {
    result = await response.json() as EventApplicationResponse;
  } catch {
    throw new Error('The application service returned an invalid response.');
  }
  if (!response.ok) throw new Error(result.error || 'Unable to submit your application.');
  if (!result.application?.id) throw new Error('The application service did not confirm your submission.');
  return result.application;
}
