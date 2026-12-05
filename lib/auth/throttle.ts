export const LOGIN_FAILURE_LIMIT = 5;
export const LOGIN_FAILURE_WINDOW_MINUTES = 15;

export function isLockedOut(failedCount: number): boolean {
  return failedCount >= LOGIN_FAILURE_LIMIT;
}

export function loginFailureWindowStart(now = Date.now()): Date {
  return new Date(now - LOGIN_FAILURE_WINDOW_MINUTES * 60 * 1000);
}
