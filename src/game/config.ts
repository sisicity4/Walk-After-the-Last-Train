import type { SettingsState } from './types';

export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;
export const UI_FONT_FAMILY = '"Zen Kaku Gothic New", "Hiragino Sans", "Noto Sans JP", "Yu Gothic", sans-serif';
export const PLAYER_BASE_SPEED = 128;
export const PLAYER_FAST_SPEED = 176;
export const INTERACTION_RADIUS = 110;
export const LISTEN_DURATION_MS = 6500;
export const SHELTER_DURATION_MS = 3600;
export const LOCATION_TOAST_MS = 2200;
export const TRANSITION_MS = 550;
export const DIALOGUE_REVEAL_MS: Record<SettingsState['textSpeed'], number> = {
  standard: 17,
  slow: 31,
};

export const DEFAULT_SETTINGS: SettingsState = {
  volumes: {
    master: 0.85,
    music: 0.8,
    ambience: 0.78,
    sfx: 0.82,
  },
  textSpeed: 'standard',
};

export const STORAGE_KEY = 'shuden-igo:save-v1';
export const SETTINGS_LABELS = ['master', 'music', 'ambience', 'sfx'] as const;
