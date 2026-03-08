import { describe, expect, it } from 'vitest';

import { DEFAULT_SETTINGS } from '../config';
import { getEventsForNode } from '../data/events';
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

describe('events', () => {
  it('小雨の夜だけ軒先イベントが出る', () => {
    const state = createRunState(createProgress(), 'RAIN-SEED');
    state.weather = 'light_rain';
    state.currentNodeId = 'shutter_arcade';

    const rainyEvents = getEventsForNode('shutter_arcade', 'light_rain', state).map((event) => event.id);
    const dryEvents = getEventsForNode('shutter_arcade', 'dry', state).map((event) => event.id);

    expect(rainyEvents).toContain('awning_wait');
    expect(dryEvents).not.toContain('awning_wait');
  });

  it('ドリフト前は見覚えのある看板イベントが出ない', () => {
    const state = createRunState(createProgress(), 'DRIFT-SEED');
    state.currentNodeId = 'river_walk';
    expect(getEventsForNode('river_walk', 'dry', state).map((event) => event.id)).not.toContain('repeat_sign');
    state.drift = 1;
    expect(getEventsForNode('river_walk', 'dry', state).map((event) => event.id)).toContain('repeat_sign');
  });
});
