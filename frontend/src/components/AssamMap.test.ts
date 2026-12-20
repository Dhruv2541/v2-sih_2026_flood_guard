import { describe, expect, it } from 'vitest';
import { pickNearestFeature } from './AssamMap';

const feature = (region_id: string, x: number, y: number) => ({ feature: { region_id }, point: { x, y } });

describe('pickNearestFeature', () => {
  it('chooses the nearest of several markers within the touch target', () => {
    expect(pickNearestFeature([
      feature('far', 20, 20),
      feature('near', 3, 4),
      feature('middle', 10, 0),
    ], { x: 0, y: 0 })?.region_id).toBe('near');
  });

  it('handles overlapping markers deterministically', () => {
    expect(pickNearestFeature([
      feature('18-300-00002', 0, 0),
      feature('18-300-00001', 0, 0),
    ], { x: 0, y: 0 })?.region_id).toBe('18-300-00001');
  });

  it('returns null when no marker is inside the forgiving range', () => {
    expect(pickNearestFeature([feature('outside', 23, 0)], { x: 0, y: 0 })).toBeNull();
  });

  it('uses region id as the tie-breaker for equal distances', () => {
    expect(pickNearestFeature([
      feature('b', 0, 10),
      feature('a', 10, 0),
    ], { x: 0, y: 0 })?.region_id).toBe('a');
  });
});
