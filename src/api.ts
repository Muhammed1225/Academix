import { useI18n } from './i18n';

/** Error returned by the Academix API: `{ message, fieldErrors: [{ field, defaultMessage }] }`. */
export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: Record<string, string>;

  constructor(message: string, status: number, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }

  /** The first field error, or the general message. */
  get detail() {
    return Object.values(this.fieldErrors)[0] ?? this.message;
  }
}

interface ApiErrorBody {
  message?: string;
  error?: string;
  fieldErrors?: { field: string; defaultMessage: string }[];
}

type RequestOptions = Omit<RequestInit, 'body'> & { body?: unknown };

/**
 * Calls the Spring backend. The session is an HttpOnly cookie, so requests go to the same origin
 * (`/api` is proxied to the backend in development) and include credentials.
 */
export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers, ...init } = options;
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'X-Academix-Culture': useI18n.getState().culture,
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch (reason) {
    if (reason instanceof DOMException && reason.name === 'AbortError') throw reason;
    throw new ApiError(useI18n.getState().t('errors.network', 'Unable to reach Academix. Check your connection and try again.'), 0);
  }
  const isJson = response.headers.get('content-type')?.includes('json') ?? false;
  const result = isJson ? await response.json() as unknown : undefined;
  if (!response.ok) {
    const error = (result ?? {}) as ApiErrorBody;
    const fieldErrors = Object.fromEntries((error.fieldErrors ?? []).map((item) => [item.field, item.defaultMessage]));
    throw new ApiError(error.message ?? error.error ?? useI18n.getState().t('errors.generic', 'Something went wrong. Please try again.'),
      response.status, fieldErrors);
  }
  return result as T;
}

export function errorMessage(reason: unknown, fallback: string) {
  if (reason instanceof ApiError) return reason.detail;
  return reason instanceof Error && reason.message ? reason.message : fallback;
}

/** "3h ago" style labels for API timestamps. */
export function timeAgo(value?: string | null) {
  if (!value) return '';
  const t = useI18n.getState().t;
  const seconds = Math.max(0, (Date.now() - Date.parse(value)) / 1000);
  if (seconds < 60) return t('time.justNow', 'Just now');
  if (seconds < 3600) return t('time.minutesAgo', '{n}m ago', { n: Math.floor(seconds / 60) });
  if (seconds < 86400) return t('time.hoursAgo', '{n}h ago', { n: Math.floor(seconds / 3600) });
  if (seconds < 172800) return t('time.yesterday', 'Yesterday');
  if (seconds < 604800) return t('time.daysAgo', '{n} days ago', { n: Math.floor(seconds / 86400) });
  return new Date(value).toLocaleDateString(useI18n.getState().culture, { month: 'short', day: 'numeric', year: 'numeric' });
}
