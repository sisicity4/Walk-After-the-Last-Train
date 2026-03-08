import { beforeEach, describe, expect, it } from 'vitest';

import { loadProgress, pushMemo, saveProgress } from '../systems/save';
import type { NightMemo } from '../types';

const memo: NightMemo = {
  title: '待っていた湯気',
  endingKey: 'steam',
  lines: ['駅前の湿った光が残っている。', '部屋の向こうに残る温度へ戻る。'],
  tags: ['温かいものを買った'],
  routeIcons: ['駅', '店', '川', '住', '玄'],
  weatherIcon: '晴',
  npcLabels: ['busker'],
  seedLabel: 'TEST-1001',
};

describe('save', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('保存がないときは既定値を返す', () => {
    const progress = loadProgress();
    expect(progress.runsCompleted).toBe(0);
    expect(progress.lastFiveMemos).toHaveLength(0);
  });

  it('メモ追加で回数と最新5件が更新される', () => {
    const progress = loadProgress();
    saveProgress(progress);
    const updated = pushMemo(progress, memo, ['busker', 'runner']);
    expect(updated.runsCompleted).toBe(1);
    expect(updated.lastFiveMemos[0].title).toBe('待っていた湯気');
    expect(updated.seenNpcIds).toContain('runner');
  });
});
