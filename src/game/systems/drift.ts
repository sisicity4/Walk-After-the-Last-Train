import type { RouteChoice, RunState } from '../types';

import { resolveRouteChoice } from '../data/routes';
import { addMemoTags } from './runState';

export function raiseDrift(state: RunState, amount: number, tag?: string): void {
  state.drift = Math.min(3, state.drift + amount) as RunState['drift'];
  if (tag) {
    addMemoTags(state, [tag]);
  }
}

export function shouldRepeatLandmark(state: RunState): boolean {
  return state.drift >= 1;
}

export function resolveChoiceDestination(choice: RouteChoice, state: RunState): string {
  return resolveRouteChoice(choice, state);
}
