import { describe, expect, it } from 'vitest';
import {
  isLockedOut,
  LOGIN_FAILURE_LIMIT,
  LOGIN_FAILURE_WINDOW_MINUTES,
  loginFailureWindowStart,
} from './throttle';

describe('login throttling', () => {
  it('does not lock out below the failure limit', () => {
    expect(isLockedOut(0)).toBe(false);
    expect(isLockedOut(LOGIN_FAILURE_LIMIT - 1)).toBe(false);
  });

  it('locks out at and above the failure limit', () => {
    expect(isLockedOut(LOGIN_FAILURE_LIMIT)).toBe(true);
    expect(isLockedOut(LOGIN_FAILURE_LIMIT + 1)).toBe(true);
  });

  it('uses a 15 minute sliding window', () => {
    const now = Date.UTC(2026, 0, 1, 12, 0, 0);
    expect(loginFailureWindowStart(now).getTime()).toBe(
      now - LOGIN_FAILURE_WINDOW_MINUTES * 60 * 1000,
    );
  });
});
