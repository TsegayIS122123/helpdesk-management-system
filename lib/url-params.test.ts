import { describe, expect, it } from 'vitest';
import { buildQuery, readValues } from './url-params';

describe('buildQuery', () => {
  it('sets a value', () => {
    expect(buildQuery('', { q: 'vpn' })).toBe('q=vpn');
  });

  it('removes a key when the value is empty', () => {
    expect(buildQuery('q=vpn&status=OPEN', { q: '   ' })).toBe('status=OPEN');
  });

  it('removes a key when the value is null', () => {
    expect(buildQuery('q=vpn&status=OPEN', { q: null })).toBe('status=OPEN');
  });

  it('trims values before setting them', () => {
    expect(buildQuery('', { q: '  monitor  ' })).toBe('q=monitor');
  });

  it('resets page by default', () => {
    expect(buildQuery('q=vpn&page=2', { status: 'OPEN' })).toBe('q=vpn&status=OPEN');
  });

  it('keeps page when resetPage is false', () => {
    expect(buildQuery('q=vpn&page=2', { status: 'OPEN' }, { resetPage: false })).toBe(
      'q=vpn&page=2&status=OPEN',
    );
  });

  it('keeps unrelated keys', () => {
    expect(buildQuery('view=board&sort=priority&page=3', { q: 'vpn' })).toBe(
      'view=board&sort=priority&q=vpn',
    );
  });
});

describe('readValues', () => {
  it('returns an empty string for missing names', () => {
    expect(readValues('q=vpn', ['q', 'status'])).toEqual({ q: 'vpn', status: '' });
  });
});
