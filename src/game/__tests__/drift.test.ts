import { describe, expect, it } from 'vitest';

import { DEFAULT_SETTINGS } from '../config';
import { raiseDrift } from '../systems/drift';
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

describe('drift', () => {
  it('ドリフト値は 3 を超えない', () => {
    const state = createRunState(createProgress(), 'DRIFT-CAP');
    raiseDrift(state, 1);
    raiseDrift(state, 2);
    raiseDrift(state, 2);
    expect(state.drift).toBe(3);
  });
});
