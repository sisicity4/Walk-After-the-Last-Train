import type Phaser from 'phaser';

function createAccessory(scene: Phaser.Scene, silhouette: string, color: number): Phaser.GameObjects.GameObject[] {
  switch (silhouette) {
    case 'guitar-loop':
      return [
        scene.add.rectangle(8, 8, 18, 42, color, 0.8).setStrokeStyle(2, 0x0b0c10),
        scene.add.circle(8, 34, 4, 0x0b0c10, 0.9),
      ];
    case 'umbrella':
      return [
        scene.add.arc(0, -30, 18, 180, 360, false, color, 0.85).setStrokeStyle(2, 0x0b0c10),
        scene.add.rectangle(0, -14, 2, 30, 0x0b0c10, 0.95),
      ];
    case 'bike':
      return [
        scene.add.circle(-18, 24, 10, 0x0b0c10, 0).setStrokeStyle(3, color, 0.8),
        scene.add.circle(18, 24, 10, 0x0b0c10, 0).setStrokeStyle(3, color, 0.8),
        scene.add.line(0, 18, -18, 6, 18, 6, color, 1).setLineWidth(3),
      ];
    case 'apron':
      return [scene.add.rectangle(0, 8, 24, 30, color, 0.45).setStrokeStyle(1, color)];
    case 'runner':
      return [scene.add.line(8, 18, -4, 0, 14, 18, color, 1).setLineWidth(3)];
    case 'salaryman-bag':
      return [scene.add.rectangle(14, 14, 10, 14, color, 0.8).setStrokeStyle(2, 0x0b0c10)];
    case 'hoodie-bag':
      return [scene.add.rectangle(-14, 10, 10, 18, color, 0.8).setStrokeStyle(2, 0x0b0c10)];
    case 'long-coat':
      return [scene.add.rectangle(0, 12, 20, 36, color, 0.15).setStrokeStyle(1, color)];
    default:
      return [];
  }
}

export function createFigure(
  scene: Phaser.Scene,
  x: number,
  y: number,
  color: number,
  silhouette: string,
): Phaser.GameObjects.Container {
  const shadow = scene.add.ellipse(0, 34, 42, 12, 0x000000, 0.26);
  const legs = scene.add.rectangle(0, 18, 16, 30, 0x11131a, 0.92);
  const torso = scene.add.rectangle(0, -6, 28, 42, color, 0.92).setStrokeStyle(2, 0x0b0c10);
  const head = scene.add.circle(0, -38, 12, 0xd9d2c8, 1).setStrokeStyle(2, 0x0b0c10);
  const accessories = createAccessory(scene, silhouette, color);

  return scene.add.container(x, y, [shadow, legs, torso, head, ...accessories]);
}

export function createPlayerFigure(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Container {
  const shadow = scene.add.ellipse(0, 34, 44, 12, 0x000000, 0.3);
  const legs = scene.add.rectangle(0, 18, 16, 30, 0x10131a, 0.94);
  const torso = scene.add.rectangle(0, -6, 30, 46, 0xe1d4be, 0.95).setStrokeStyle(2, 0x0b0c10);
  const coat = scene.add.rectangle(0, 2, 34, 44, 0x6eb8cf, 0.55).setStrokeStyle(2, 0x5fdce8);
  const head = scene.add.circle(0, -40, 12, 0xdcd7cf, 1).setStrokeStyle(2, 0x0b0c10);
  const bag = scene.add.rectangle(-15, 10, 12, 20, 0x1d2230, 0.95).setStrokeStyle(2, 0x0b0c10);

  return scene.add.container(x, y, [shadow, legs, torso, coat, head, bag]);
}

export function getLaneScale(lane: number, laneCount: number): number {
  if (laneCount === 2) {
    return lane === 0 ? 0.92 : 1.08;
  }
  return [0.84, 0.98, 1.12][lane] ?? 1;
}
