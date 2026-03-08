import type { AudioTheme } from '../types';

export const AUDIO_THEMES: Record<string, AudioTheme> = {
  station_hum: {
    key: 'station_hum',
    bpm: 84,
    padNotes: ['A3', 'C4', 'E4', 'G4'],
    pulseNotes: ['A2', 'E3', 'G2', 'E3'],
    ambienceNotes: ['A4', 'E4'],
    buskerNotes: ['C4', 'E4', 'A4', 'G4'],
  },
  local_strip: {
    key: 'local_strip',
    bpm: 78,
    padNotes: ['F3', 'A3', 'C4', 'E4'],
    pulseNotes: ['F2', 'C3', 'A2', 'C3'],
    ambienceNotes: ['C4', 'A4'],
    buskerNotes: ['A3', 'C4', 'E4', 'G4'],
  },
  river_drift: {
    key: 'river_drift',
    bpm: 70,
    padNotes: ['D3', 'A3', 'C4', 'E4'],
    pulseNotes: ['D2', 'A2', 'C3', 'A2'],
    ambienceNotes: ['E4', 'A4'],
    buskerNotes: ['A3', 'E4', 'D4', 'C4'],
  },
  home_nearby: {
    key: 'home_nearby',
    bpm: 66,
    padNotes: ['G3', 'B3', 'D4', 'F4'],
    pulseNotes: ['G2', 'D3', 'B2', 'D3'],
    ambienceNotes: ['B3', 'D4'],
    buskerNotes: ['D4', 'B3', 'A3', 'G3'],
  },
};
