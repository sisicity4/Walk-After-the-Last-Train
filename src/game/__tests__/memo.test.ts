import { describe, expect, it } from 'vitest';

import { generateNightMemo, selectEndingKey } from '../systems/memo';
import type { MemoContext } from '../types';

function createContext(partial: Partial<MemoContext> = {}): MemoContext {
  return {
    weather: 'dry',
    drift: 0,
    warmth: 0,
    urgency: 0,
    heardBusker: false,
    repeatedNpcIds: [],
    routeHistory: ['station_gate_plaza', 'konbini_corner', 'river_walk', 'apartment_approach', 'home_entry'],
    memoTags: [],
    encounteredNpcIds: [],
    seed: 'TEST-0001',
    ...partial,
  };
}

describe('memo generation', () => {
  it('温かいものを買った夜は steam エンディングになる', () => {
    expect(selectEndingKey(createContext({ boughtItem: 'hot_drink', warmth: 3 }))).toBe('steam');
  });

  it('演奏かドリフトが深い夜は song エンディングになる', () => {
    expect(selectEndingKey(createContext({ drift: 2 }))).toBe('song');
    expect(selectEndingKey(createContext({ heardBusker: true }))).toBe('song');
  });

  it('メモ生成は最低限の入力で落ちずにカード用データを返す', () => {
    const memo = generateNightMemo(createContext({ memoTags: ['演奏を追った'], encounteredNpcIds: ['busker'] }));
    expect(memo.title.length).toBeGreaterThan(0);
    expect(memo.routeIcons).toHaveLength(5);
    expect(memo.tags).toContain('演奏を追った');
  });
});
