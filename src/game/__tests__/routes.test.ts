import { describe, expect, it } from 'vitest';

import { DEFAULT_SETTINGS } from '../config';
import { getResolvedChoices, validateRouteGraph } from '../data/routes';
import { createRunState } from '../systems/runState';
import type { PersistentProgress } from '../types';

function createProgress(): PersistentProgress {
  return {
    runsCompleted: 0,
    seenNpcIds: [],
    lastFiveMemos: [],
    settings: {
      textSpeed: DEFAULT_SETTINGS.textSpeed,
      volumes: { ...DEFAULT_SETTINGS.volumes },
    },
  };
}

describe('routes', () => {
  it('ルートグラフに行き止まりがない', () => {
    expect(validateRouteGraph()).toEqual({ valid: true, deadEnds: [] });
  });

  it('ドリフトが深いと川沿いルートが橋下へずれる', () => {
    const state = createRunState(createProgress(), 'TEST-SEED');
    state.drift = 2;
    const riverChoice = getResolvedChoices('konbini_corner', state).find((choice) => choice.id === 'river-route');
    expect(riverChoice?.resolvedTo).toBe('bridge_underpass');
  });
});
