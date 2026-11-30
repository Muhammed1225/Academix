import { api } from './api';
import plansConfig from '../shared/subscription-plans.json';
import type { AuthenticatedUser } from './store';

export interface SubscriptionPlan {
  id: string;
  name: string;
  price: number;
  currency: string;
  interval: 'month';
  enabled: boolean;
  recommended: boolean;
  limits: { maxStudentsPerClass: number | null };
  features: { customization: boolean; newsBoard: boolean };
}

export const subscriptionConfig = plansConfig as {
  subscriptionStepEnabled: boolean;
  subscriptionStepRoles: AuthenticatedUser['role'][];
  plans: SubscriptionPlan[];
};

export interface SubscriptionDetails {
  planId: string;
  status: string;
  currentPeriodEnd?: string;
  cancelAtPeriodEnd: boolean;
  customerId?: string;
  subscriptionId?: string;
  trialEnd?: string;
  paymentMethodLast4?: string;
  paymentMethodBrand?: string;
  invoices: { id: string; date: string; amount: number; currency: string; status: string; url?: string }[];
}

export type SubscriptionAnalyticsEvent =
  | 'subscription_screen_viewed'
  | 'plan_selected'
  | 'checkout_started'
  | 'checkout_completed'
  | 'checkout_failed'
  | 'subscription_skipped'
  | 'plan_upgraded'
  | 'plan_canceled'
  | 'limit_reached'
  | 'profile_subscription_button_clicked'
  | 'checkout_viewed'
  | 'payment_submitted'
  | 'payment_succeeded'
  | 'payment_failed'
  | 'checkout_abandoned';

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  return api<T>(`/api/subscriptions${path}`, { method, ...(body !== undefined ? { body } : {}) });
}

export async function skipSubscription(): Promise<AuthenticatedUser> {
  const result = await request<{ user: AuthenticatedUser }>('/skip', 'POST', {});
  return result.user;
}

export async function createCheckoutSession(planId: string, onboarding: boolean): Promise<{ url: string }> {
  return request('/checkout-session', 'POST', { planId, onboarding, idempotencyKey: crypto.randomUUID() });
}

export interface CheckoutPaymentIntent {
  mode: 'payment' | 'scheduled';
  clientSecret?: string;
  subscriptionId?: string;
  effectiveAt?: string;
  currentPeriodEnd?: string;
  amountDue?: number;
  taxAmount?: number;
  prorationCredit?: number;
}

export async function createCheckoutPaymentIntent(
  planId: string,
  idempotencyKey: string,
  billing: { cardholderName: string; country: string; postalCode: string },
): Promise<CheckoutPaymentIntent> {
  return request('/checkout-payment-intent', 'POST', { planId, idempotencyKey, ...billing });
}

export async function getSubscription(): Promise<SubscriptionDetails> {
  return request('/me');
}

export async function cancelSubscription(): Promise<void> {
  await request('/cancel', 'POST');
}

export async function resumeSubscription(): Promise<void> {
  await request('/resume', 'POST');
}

export async function changeSubscriptionPlan(planId: string): Promise<void> {
  await request('/change-plan', 'PATCH', { planId });
}

export async function openBillingPortal(): Promise<{ url: string }> {
  return request('/portal', 'POST', {});
}

export async function trackSubscriptionEvent(eventName: SubscriptionAnalyticsEvent, planId?: string): Promise<void> {
  await request('/events', 'POST', { eventName, ...(planId ? { planId } : {}) });
}
