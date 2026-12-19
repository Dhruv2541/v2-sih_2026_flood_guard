import { describe, expect, it } from 'vitest';
import { deriveFreshness } from './canonical';

const SERVER = Date.parse('2026-12-20T00:00:00.000Z');

describe('deriveFreshness', () => {
  it('keeps a forecast current before its expiry', () => {
    expect(deriveFreshness('2026-12-20T01:00:00.000Z', SERVER)).toEqual({ freshness: 'current', device_clock_skew_minutes: null });
  });

  it('marks a forecast expired after expiry', () => {
    expect(deriveFreshness('2026-12-19T23:59:59.999Z', SERVER)).toEqual({ freshness: 'expired', device_clock_skew_minutes: null });
  });

  it('expires exactly at forecast_valid_until', () => {
    expect(deriveFreshness('2026-12-20T00:00:00.000Z', SERVER).freshness).toBe('expired');
  });

  it('does not guess missing or invalid timestamps as expired', () => {
    expect(deriveFreshness(null, SERVER).freshness).toBe('current');
    expect(deriveFreshness('not-a-timestamp', SERVER).freshness).toBe('current');
  });

  it('reports device skew under and over five minutes using server time', () => {
    expect(deriveFreshness('2026-12-20T01:00:00.000Z', SERVER, SERVER + 4 * 60_000).device_clock_skew_minutes).toBe(4);
    expect(deriveFreshness('2026-12-20T01:00:00.000Z', SERVER, SERVER - 6 * 60_000).device_clock_skew_minutes).toBe(6);
  });

  it('uses the device-time fallback only when the Date header is missing', () => {
    expect(deriveFreshness('2026-12-20T01:00:00.000Z', SERVER, null).device_clock_skew_minutes).toBeNull();
  });

  it('does not mutate backend risk_level while deriving freshness', () => {
    const prediction = { risk_level: 'HIGH' as const, forecast_valid_until: '2026-12-19T23:00:00.000Z' };
    const result = deriveFreshness(prediction.forecast_valid_until, SERVER);
    expect(result.freshness).toBe('expired');
    expect(prediction.risk_level).toBe('HIGH');
  });
});
