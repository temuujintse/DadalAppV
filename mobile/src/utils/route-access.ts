import type { Me } from '@/types/api';

/**
 * Root route access (ROADMAP D22). The "Хувь хүн" choice is the server's
 * `profile.onboardingCompletedAt` (PATCH /users/me {onboardingCompleted: true}), so it arrives
 * with /auth/me on every device and needs no local storage. Having a family always wins.
 *   signed out                               → (auth)
 *   signed in, family                        → app (tabs + stack screens)
 *   signed in, no family, onboarding done    → app (personal mode); create / join stay reachable
 *   signed in, no family, onboarding not done → (onboarding) chooser
 */
export interface RouteAccessInput {
  signedIn: boolean;
  hasFamily: boolean;
  onboardingDone: boolean;
}

export interface RouteAccess {
  auth: boolean;
  onboarding: boolean;
  app: boolean;
  /** Where "/" forwards to. */
  entry: '/welcome' | '/home' | '/family-setup';
}

export function routeAccess({
  signedIn,
  hasFamily,
  onboardingDone,
}: RouteAccessInput): RouteAccess {
  if (!signedIn) return { auth: true, onboarding: false, app: false, entry: '/welcome' };
  const app = hasFamily || onboardingDone;
  return { auth: false, onboarding: !hasFamily, app, entry: app ? '/home' : '/family-setup' };
}

/** Route inputs from /auth/me (undefined while it loads). */
export function meRouteInput(me: Me | undefined): Omit<RouteAccessInput, 'signedIn'> {
  return {
    hasFamily: Boolean(me?.family),
    onboardingDone: Boolean(me?.profile.onboardingCompletedAt),
  };
}

/** Personal mode: using the app without a family. */
export const isPersonalMode = (me: Me | undefined): boolean =>
  Boolean(me && !me.family && me.profile.onboardingCompletedAt);
