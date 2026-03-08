export type WeatherState = 'dry' | 'light_rain';
export type DistrictType = 'station' | 'commercial' | 'river' | 'residential';
export type TextSpeed = 'standard' | 'slow';
export type RuntimeMode = 'boot' | 'title' | 'run' | 'paused' | 'memo';
export type BoughtItem = 'hot_drink' | 'sweet_bread';
export type InteractionKind = 'npc' | 'event' | 'branch' | 'ending';
export type NpcTrigger = 'ambient' | 'follow' | 'listen' | 'inspect';
export type EventKind = 'shop' | 'listen' | 'inspect' | 'shelter' | 'home';

export interface VolumeSettings {
  master: number;
  music: number;
  ambience: number;
  sfx: number;
}

export interface SettingsState {
  volumes: VolumeSettings;
  textSpeed: TextSpeed;
}

export interface RouteChoice {
  id: string;
  label: string;
  to: string;
  requires?: string[];
  driftRedirect?: string;
  urgencyDelta?: number;
}

export interface DistrictPalette {
  skyTop: number;
  skyBottom: number;
  haze: number;
  ground: number;
  accent: number;
  window: number;
  glow: number;
  water: number;
}

export interface DistrictNode {
  id: string;
  type: DistrictType;
  displayName: string;
  template: string;
  phase: 0 | 1 | 2 | 3 | 4 | 5;
  moodTags: string[];
  paletteKey: string;
  ambienceKey: string;
  width: number;
  laneCount: 2 | 3;
  eventPool: string[];
  exits: RouteChoice[];
}

export interface NpcDefinition {
  id: string;
  displayName: string;
  silhouette: string;
  districts: DistrictType[];
  repeatable: boolean;
  dialogue: string[];
  trigger: NpcTrigger;
  memoTag: string;
  specialTrigger: string;
  color: number;
  behavior: 'still' | 'walker' | 'runner' | 'cyclist';
}

export interface NpcPlacement {
  npcId: string;
  nodeId: string;
  x: number;
  lane: number;
  weather?: WeatherState[];
  minDrift?: number;
  requiresBusker?: boolean;
}

export interface EventChoice {
  id: string;
  label: string;
  boughtItem?: BoughtItem;
  warmthDelta?: number;
  urgencyDelta?: number;
  driftDelta?: number;
  memoTags?: string[];
  followNpcId?: string;
  narration?: string[];
}

export interface EventDefinition {
  id: string;
  kind: EventKind;
  label: string;
  prompt: string;
  districtIds?: string[];
  districtTypes?: DistrictType[];
  weather?: WeatherState[];
  minDrift?: number;
  requiresBusker?: boolean;
  lingerMs?: number;
  driftImpact?: number;
  warmthImpact?: number;
  urgencyImpact?: number;
  memoTags: string[];
  dialogue: string[];
  choices?: EventChoice[];
}

export interface InteractionPoint {
  id: string;
  kind: InteractionKind;
  x: number;
  lane: number;
  radius: number;
  prompt: string;
  label: string;
  npcId?: string;
  eventId?: string;
}

export interface RunState {
  seed: string;
  weather: WeatherState;
  drift: 0 | 1 | 2 | 3;
  warmth: number;
  urgency: number;
  heardBusker: boolean;
  boughtItem?: BoughtItem;
  routeHistory: string[];
  encounteredNpcIds: string[];
  memoTags: string[];
  repeatedNpcIds: string[];
  followedNpcIds: string[];
  visitedKonbini: boolean;
  listenedToBusker: boolean;
  currentNodeId: string;
  phase: number;
  runsCompleted: number;
}

export interface MemoContext {
  weather: WeatherState;
  drift: number;
  warmth: number;
  urgency: number;
  boughtItem?: string;
  heardBusker: boolean;
  repeatedNpcIds: string[];
  routeHistory: string[];
  memoTags: string[];
  encounteredNpcIds: string[];
  seed: string;
}

export interface NightMemo {
  title: string;
  endingKey: string;
  lines: [string, string];
  tags: string[];
  routeIcons: string[];
  weatherIcon: string;
  npcLabels: string[];
  seedLabel: string;
}

export interface PersistentProgress {
  runsCompleted: number;
  seenNpcIds: string[];
  lastFiveMemos: NightMemo[];
  settings: SettingsState;
}

export interface AudioTheme {
  key: string;
  bpm: number;
  padNotes: string[];
  pulseNotes: string[];
  ambienceNotes: string[];
  buskerNotes: string[];
}
