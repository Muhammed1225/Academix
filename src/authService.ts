import type { AuthenticatedUser } from './store';
import type { SocialNetworks } from './components/SocialNetworks';
import { api, ApiError, errorMessage } from './api';
import { useI18n } from './i18n';

type AuthMode = 'login' | 'register';
type ProfileChanges = Omit<Partial<Pick<AuthenticatedUser, 'name' | 'photo' | 'biography' | 'interests' | 'purpose' | 'location' | 'university' | 'major' | 'role' | 'bannerBackground' | 'degreeLevel' | 'programmeDurationYears' | 'discoverable' | 'showUniversityInSearch' | 'showYearInSearch' | 'languages' | 'openToMessages' | 'openToMentoring' | 'title' | 'department' | 'onboardingStep'>>, 'programmeDurationYears'> & {
  socialNetworks?: SocialNetworks;
  programmeDurationYears?: number | null;
  dreamUniversityId?: string | null;
  enrollmentYear?: number | null;
  expectedGraduationYear?: number | null;
  yearOfStudyOverride?: number | null;
  bannerImage?: string | null;
  bannerImagePosition?: string | null;
  bannerImageZoom?: number | null;
  profileFrame?: string | null;
  graduationYear?: number | null;
  requestGoldVerification?: boolean;
  verificationMethod?: 'identity_document' | 'edu_email';
  eduEmail?: string;
  identityDocument?: {
    type: 'student_card' | 'work_card';
    mimeType: string;
    base64: string;
  };
};

interface AuthResult {
  ok: boolean;
  user?: AuthenticatedUser;
  verificationStatus?: 'pending' | 'unverified';
  error?: string;
}

interface AuthResponse {
  user: AuthenticatedUser;
  verificationStatus?: 'pending' | 'unverified';
}

const t = (key: string, fallback: string) => useI18n.getState().t(key, fallback);

function failure(reason: unknown, fallback: string): AuthResult {
  return { ok: false, error: errorMessage(reason, fallback) };
}

export async function authenticate(mode: AuthMode, input: Record<string, unknown>): Promise<AuthResult> {
  try {
    const result = await api<AuthResponse>(`/api/auth/${mode}`, { method: 'POST', body: input });
    return { ok: true, user: result.user, ...(result.verificationStatus ? { verificationStatus: result.verificationStatus } : {}) };
  } catch (reason) {
    return failure(reason, t('errors.authUnavailable', 'Unable to reach the authentication service. Please try again.'));
  }
}

export async function loadAuthSession(): Promise<AuthenticatedUser | null> {
  const session = await api<{ authenticated: boolean; user?: AuthenticatedUser }>('/api/auth/session');
  return session.authenticated ? session.user ?? null : null;
}

/**
 * Saves profile changes. A Gold verification request for the current role goes to its own endpoint;
 * everything else is a partial PATCH (a JSON null clears a field).
 */
export async function saveProfile(changes: ProfileChanges): Promise<AuthResult> {
  try {
    const { requestGoldVerification, verificationMethod, eduEmail, identityDocument, ...profile } = changes;
    const roleChange = changes.role !== undefined;
    if (requestGoldVerification && !roleChange) {
      await api('/api/users/me/verification', {
        method: 'POST',
        body: { verificationMethod, ...(eduEmail ? { eduEmail } : {}), ...(identityDocument ? { identityDocument } : {}) },
      });
    }
    const body = roleChange
      ? { ...profile, requestGoldVerification, verificationMethod, eduEmail, identityDocument }
      : profile;
    if (Object.keys(body).length === 0) {
      return { ok: true, user: await api<AuthenticatedUser>('/api/users/me') };
    }
    const result = await api<AuthResponse>('/api/users/me', { method: 'PATCH', body });
    return { ok: true, user: result.user };
  } catch (reason) {
    return failure(reason, t('errors.profileUnavailable', 'Unable to reach the profile service. Please try again.'));
  }
}

export async function signOut(): Promise<void> {
  try {
    await api('/api/auth/logout', { method: 'POST' });
  } catch (reason) {
    // An expired session is already signed out.
    if (!(reason instanceof ApiError && reason.status === 401)) throw reason;
  }
}

export async function changePassword(currentPassword: string, newPassword: string, confirmPassword: string) {
  await api('/api/auth/password', { method: 'PUT', body: { currentPassword, newPassword, confirmPassword } });
}

export async function requestPasswordReset(email: string) {
  return api<{ message: string }>('/api/auth/password/forgot', { method: 'POST', body: { email } });
}

export async function resetPassword(email: string, code: string, newPassword: string, confirmPassword: string) {
  return api<{ message: string }>('/api/auth/password/reset', { method: 'POST', body: { email, code, newPassword, confirmPassword } });
}
