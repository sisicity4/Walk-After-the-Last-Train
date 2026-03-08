import type { RouteChoice, RunState } from '../types';

import { getDistrictNode } from './districts';

export const START_NODE_ID = 'station_gate_plaza';
export const HOME_NODE_ID = 'home_entry';

export function resolveRouteChoice(choice: RouteChoice, state: RunState): string {
  const shouldRedirect =
    Boolean(choice.driftRedirect) &&
    (state.drift >= 2 ||
      (choice.id.includes('river') && state.heardBusker) ||
      (choice.id.includes('homeside') && state.followedNpcIds.length > 0));

  return shouldRedirect && choice.driftRedirect ? choice.driftRedirect : choice.to;
}

export function getResolvedChoices(nodeId: string, state: RunState): Array<RouteChoice & { resolvedTo: string }> {
  const node = getDistrictNode(nodeId);
  return node.exits.map((choice) => ({
    ...choice,
    resolvedTo: resolveRouteChoice(choice, state),
  }));
}

export function getAutoTransition(nodeId: string): string | null {
  if (nodeId === 'bridge_underpass' || nodeId === 'residential_slope') {
    return 'apartment_approach';
  }
  if (nodeId === 'apartment_approach') {
    return HOME_NODE_ID;
  }
  return null;
}

export function validateRouteGraph(): { valid: boolean; deadEnds: string[] } {
  const nodeIds = [
    'station_gate_plaza',
    'terminal_taxi_edge',
    'konbini_corner',
    'shutter_arcade',
    'river_walk',
    'bridge_underpass',
    'residential_slope',
    'apartment_approach',
    HOME_NODE_ID,
  ];

  const deadEnds = nodeIds.filter((nodeId) => {
    if (nodeId === HOME_NODE_ID) {
      return false;
    }

    const node = getDistrictNode(nodeId);
    if (node.exits.length > 0) {
      return false;
    }

    return getAutoTransition(nodeId) === null;
  });

  return {
    valid: deadEnds.length === 0,
    deadEnds,
  };
}
