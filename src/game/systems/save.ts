import { DEFAULT_SETTINGS, STORAGE_KEY } from '../config';
import type { NightMemo, PersistentProgress, SettingsState } from '../types';

export function getDefaultProgress(): PersistentProgress {
  return {
    runsCompleted: 0,
    seenNpcIds: [],
    lastFiveMemos: [],
    settings: structuredClone(DEFAULT_SETTINGS),
  };
}

export function loadProgress(): PersistentProgress {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return getDefaultProgress();
  }

  try {
    const parsed = JSON.parse(raw) as Partial<PersistentProgress>;
    return {
      runsCompleted: parsed.runsCompleted ?? 0,
      seenNpcIds: parsed.seenNpcIds ?? [],
      lastFiveMemos: parsed.lastFiveMemos ?? [],
      settings: {
        volumes: {
          ...DEFAULT_SETTINGS.volumes,
          ...(parsed.settings?.volumes ?? {}),
        },
        textSpeed: parsed.settings?.textSpeed ?? DEFAULT_SETTINGS.textSpeed,
      },
    };
  } catch {
    return getDefaultProgress();
  }
}

export function saveProgress(progress: PersistentProgress): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

export function saveSettings(settings: SettingsState): PersistentProgress {
  const progress = loadProgress();
  progress.settings = settings;
  saveProgress(progress);
  return progress;
}

export function pushMemo(progress: PersistentProgress, memo: NightMemo, npcIds: string[]): PersistentProgress {
  progress.runsCompleted += 1;
  progress.lastFiveMemos = [memo, ...progress.lastFiveMemos].slice(0, 5);
  progress.seenNpcIds = Array.from(new Set([...progress.seenNpcIds, ...npcIds]));
  saveProgress(progress);
  return progress;
}
