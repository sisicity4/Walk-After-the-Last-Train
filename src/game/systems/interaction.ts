import type { InteractionPoint } from '../types';

export function getNearbyInteraction(
  playerX: number,
  playerLane: number,
  interactions: InteractionPoint[],
): InteractionPoint | null {
  const nearby = interactions
    .filter((interaction) => interaction.lane < 0 || interaction.lane === playerLane)
    .filter((interaction) => Math.abs(interaction.x - playerX) <= interaction.radius)
    .sort((left, right) => Math.abs(left.x - playerX) - Math.abs(right.x - playerX));

  return nearby[0] ?? null;
}
