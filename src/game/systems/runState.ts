import type { EventChoice, PersistentProgress, RunState } from '../types';

import { START_NODE_ID } from '../data/routes';
import { createSeed } from './random';
import { pickWeather } from './weather';

export function createRunState(progress: PersistentProgress, seed = createSeed()): RunState {
  return {
    seed,
    weather: pickWeather(seed),
    drift: 0,
    warmth: 0,
    urgency: 0,
    heardBusker: false,
    routeHistory: [START_NODE_ID],
    encounteredNpcIds: [],
    memoTags: [],
    repeatedNpcIds: [],
    followedNpcIds: [],
    visitedKonbini: false,
    listenedToBusker: false,
    currentNodeId: START_NODE_ID,
    phase: 0,
    runsCompleted: progress.runsCompleted,
  };
}

export function addUnique(list: string[], value: string): void {
  if (!list.includes(value)) {
    list.push(value);
  }
}

export function markNpcEncounter(state: RunState, npcId: string): void {
  if (state.encounteredNpcIds.includes(npcId)) {
    addUnique(state.repeatedNpcIds, npcId);
  } else {
    state.encounteredNpcIds.push(npcId);
  }
}

export function addMemoTags(state: RunState, tags: string[]): void {
  tags.forEach((tag) => addUnique(state.memoTags, tag));
}

export function applyChoiceToState(state: RunState, choice: EventChoice): void {
  if (choice.boughtItem) {
    state.boughtItem = choice.boughtItem;
    state.visitedKonbini = true;
  }

  if (choice.followNpcId) {
    addUnique(state.followedNpcIds, choice.followNpcId);
  }

  state.warmth += choice.warmthDelta ?? 0;
  state.urgency += choice.urgencyDelta ?? 0;
  addMemoTags(state, choice.memoTags ?? []);
}

export function moveToNode(state: RunState, nodeId: string): void {
  state.currentNodeId = nodeId;
  state.routeHistory.push(nodeId);
  state.phase += 1;
}
