import type { NpcDefinition, NpcPlacement, RunState, WeatherState } from '../types';

export const NPCS: NpcDefinition[] = [
  {
    id: 'busker',
    displayName: '路上ライブのバンドマン',
    silhouette: 'guitar-loop',
    districts: ['commercial', 'river'],
    repeatable: true,
    dialogue: ['「今日は、ここで終わらない感じがする」'],
    trigger: 'listen',
    memoTag: '演奏の残響',
    specialTrigger: 'busker',
    color: 0xf49b79,
    behavior: 'still',
  },
  {
    id: 'salaryman',
    displayName: 'まだ間に合うと言う会社員',
    silhouette: 'salaryman-bag',
    districts: ['station', 'commercial'],
    repeatable: true,
    dialogue: ['「まだ間に合う」'],
    trigger: 'follow',
    memoTag: 'まだ間に合う人',
    specialTrigger: 'repeat_phrase',
    color: 0xbdd4ff,
    behavior: 'walker',
  },
  {
    id: 'student',
    displayName: '限定品を探す学生',
    silhouette: 'hoodie-bag',
    districts: ['commercial'],
    repeatable: false,
    dialogue: ['「このへん、前はもっと近かったよね」'],
    trigger: 'inspect',
    memoTag: '限定品の学生',
    specialTrigger: 'konbini_item',
    color: 0xf3e0a3,
    behavior: 'still',
  },
  {
    id: 'runner',
    displayName: '逆走するランナー',
    silhouette: 'runner',
    districts: ['river'],
    repeatable: true,
    dialogue: ['「こっちのほうが近いから」'],
    trigger: 'follow',
    memoTag: '逆走するランナー',
    specialTrigger: 'reverse_direction',
    color: 0x8fe6ff,
    behavior: 'runner',
  },
  {
    id: 'clerk',
    displayName: '店の外にいる店員風の人',
    silhouette: 'apron',
    districts: ['commercial'],
    repeatable: false,
    dialogue: ['「いま中のほうが静かですよ」'],
    trigger: 'ambient',
    memoTag: '外にいる店員',
    specialTrigger: 'outside_store',
    color: 0xc4ffd5,
    behavior: 'still',
  },
  {
    id: 'bus_waiter',
    displayName: '来ないバスを待つ人',
    silhouette: 'long-coat',
    districts: ['station'],
    repeatable: false,
    dialogue: ['「まだ次って出てるから」'],
    trigger: 'ambient',
    memoTag: '来ないバスの人',
    specialTrigger: 'never_bus',
    color: 0xffd5b0,
    behavior: 'still',
  },
  {
    id: 'cyclist',
    displayName: '不自然に抜ける自転車',
    silhouette: 'bike',
    districts: ['commercial', 'river', 'residential'],
    repeatable: true,
    dialogue: ['ブレーキ音だけが、先に別の道へ行った。'],
    trigger: 'ambient',
    memoTag: '抜ける自転車',
    specialTrigger: 'impossible_transition',
    color: 0x99ffd8,
    behavior: 'cyclist',
  },
  {
    id: 'umbrella',
    displayName: '乾いた夜に傘を差す人',
    silhouette: 'umbrella',
    districts: ['station', 'residential'],
    repeatable: true,
    dialogue: ['「降る前のほうが、持っていたいから」'],
    trigger: 'follow',
    memoTag: '乾いた夜の傘',
    specialTrigger: 'dry_umbrella',
    color: 0xffb6cf,
    behavior: 'walker',
  },
];

export const NPC_BY_ID = new Map(NPCS.map((npc) => [npc.id, npc]));

export const NPC_PLACEMENTS: NpcPlacement[] = [
  { npcId: 'salaryman', nodeId: 'station_gate_plaza', x: 1760, lane: 1 },
  { npcId: 'bus_waiter', nodeId: 'terminal_taxi_edge', x: 2020, lane: 1 },
  { npcId: 'umbrella', nodeId: 'terminal_taxi_edge', x: 4020, lane: 2 },
  { npcId: 'student', nodeId: 'konbini_corner', x: 2440, lane: 1 },
  { npcId: 'clerk', nodeId: 'konbini_corner', x: 2880, lane: 2 },
  { npcId: 'salaryman', nodeId: 'konbini_corner', x: 5340, lane: 1, minDrift: 1 },
  { npcId: 'busker', nodeId: 'shutter_arcade', x: 4210, lane: 1, weather: ['light_rain'] },
  { npcId: 'cyclist', nodeId: 'shutter_arcade', x: 5720, lane: 2 },
  { npcId: 'busker', nodeId: 'river_walk', x: 4700, lane: 1, weather: ['dry'] },
  { npcId: 'runner', nodeId: 'river_walk', x: 3200, lane: 1 },
  { npcId: 'cyclist', nodeId: 'bridge_underpass', x: 2980, lane: 1, minDrift: 1 },
  { npcId: 'runner', nodeId: 'bridge_underpass', x: 4520, lane: 1 },
  { npcId: 'umbrella', nodeId: 'residential_slope', x: 2820, lane: 1 },
  { npcId: 'cyclist', nodeId: 'residential_slope', x: 5480, lane: 1, minDrift: 1 },
  { npcId: 'busker', nodeId: 'apartment_approach', x: 4200, lane: 0, minDrift: 3, requiresBusker: true },
];

export function getNpc(npcId: string): NpcDefinition {
  const npc = NPC_BY_ID.get(npcId);
  if (!npc) {
    throw new Error(`未知の NPC です: ${npcId}`);
  }

  return npc;
}

export function getNpcPlacements(nodeId: string, weather: WeatherState, state: RunState): NpcPlacement[] {
  return NPC_PLACEMENTS.filter((placement) => {
    if (placement.nodeId !== nodeId) {
      return false;
    }
    if (placement.weather && !placement.weather.includes(weather)) {
      return false;
    }
    if (placement.minDrift !== undefined && state.drift < placement.minDrift) {
      return false;
    }
    if (placement.requiresBusker && !state.heardBusker) {
      return false;
    }
    return true;
  });
}
