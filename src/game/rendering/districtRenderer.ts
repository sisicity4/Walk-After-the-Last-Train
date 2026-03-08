import type Phaser from 'phaser';

import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { DISTRICT_PALETTES } from '../data/districts';
import type { DistrictNode, RunState, WeatherState } from '../types';
import { createSeededRandom } from '../systems/random';

export interface RenderedDistrict {
  laneYs: number[];
  laneSwitchXs: number[];
  spawnX: number;
  exitX: number;
  worldObjects: Phaser.GameObjects.GameObject[];
}

function drawSky(
  scene: Phaser.Scene,
  width: number,
  palette: (typeof DISTRICT_PALETTES)[string],
  worldObjects: Phaser.GameObjects.GameObject[],
): void {
  const graphics = scene.add.graphics();
  graphics.fillGradientStyle(palette.skyTop, palette.skyTop, palette.skyBottom, palette.skyBottom, 1, 1, 1, 1);
  graphics.fillRect(0, 0, width, GAME_HEIGHT);
  graphics.fillStyle(palette.haze, 0.12);
  graphics.fillEllipse(width * 0.28, 180, 460, 160);
  graphics.fillEllipse(width * 0.72, 220, 640, 180);
  graphics.setScrollFactor(0.15, 1);
  worldObjects.push(graphics);
}

function drawBackdropBuildings(
  scene: Phaser.Scene,
  width: number,
  palette: (typeof DISTRICT_PALETTES)[string],
  worldObjects: Phaser.GameObjects.GameObject[],
  seed: string,
): void {
  const random = createSeededRandom(seed);
  for (let x = -120; x < width + 220; x += 220) {
    const buildingHeight = 150 + Math.floor(random() * 230);
    const building = scene
      .add.rectangle(x, GAME_HEIGHT - 300, 180 + Math.floor(random() * 50), buildingHeight, palette.ground, 0.58)
      .setOrigin(0, 1)
      .setScrollFactor(0.28, 1);
    worldObjects.push(building);
    for (let windowIndex = 0; windowIndex < 10; windowIndex += 1) {
      if (random() > 0.4) {
        const litWindow = scene
          .add.rectangle(
            x + 20 + (windowIndex % 3) * 42,
            GAME_HEIGHT - 315 - Math.floor(windowIndex / 3) * 28,
            18,
            12,
            palette.window,
            0.55,
          )
          .setOrigin(0, 1)
          .setScrollFactor(0.28, 1);
        worldObjects.push(litWindow);
      }
    }
  }
}

function addRepeatedProps(
  scene: Phaser.Scene,
  node: DistrictNode,
  palette: (typeof DISTRICT_PALETTES)[string],
  weather: WeatherState,
  state: RunState,
  worldObjects: Phaser.GameObjects.GameObject[],
): void {
  const pavement = scene.add.rectangle(0, GAME_HEIGHT - 164, node.width, 164, palette.ground, 0.96).setOrigin(0, 0);
  worldObjects.push(pavement);

  for (let x = 220; x < node.width; x += 520) {
    const pole = scene.add.rectangle(x, GAME_HEIGHT - 330, 10, 210, 0x293243, 0.95).setOrigin(0.5, 1);
    const wire = scene.add.line(x, GAME_HEIGHT - 360, 0, 0, 170, -10, palette.haze, 0.24).setLineWidth(2);
    worldObjects.push(pole, wire);
  }

  for (let x = 160; x < node.width; x += 420) {
    const cone = scene.add.triangle(x, GAME_HEIGHT - 132, 0, 28, 14, 0, 28, 28, palette.glow, 0.55);
    worldObjects.push(cone);
  }

  if (weather === 'light_rain') {
    for (let x = 80; x < node.width; x += 180) {
      const reflection = scene
        .add.rectangle(x, GAME_HEIGHT - 84, 140, 6, palette.accent, 0.12)
        .setRotation(-0.06 + ((x / 180) % 2) * 0.04);
      worldObjects.push(reflection);
    }
  }

  if (state.drift >= 1 && (node.type === 'river' || node.type === 'residential')) {
    const signRoot = scene.add.container(node.width * 0.62, GAME_HEIGHT - 248);
    const signPole = scene.add.rectangle(0, 24, 8, 120, 0x283140, 0.95);
    const signPanel = scene.add.rectangle(0, -30, 92, 52, 0xf7fbff, 0.96).setStrokeStyle(3, palette.accent);
    const signGlow = scene.add.rectangle(0, -30, 100, 58, palette.accent, 0.12);
    signRoot.add([signGlow, signPole, signPanel]);
    worldObjects.push(signRoot);
  }
}

function drawStationProps(
  scene: Phaser.Scene,
  node: DistrictNode,
  palette: (typeof DISTRICT_PALETTES)[string],
  worldObjects: Phaser.GameObjects.GameObject[],
): void {
  const gateBar = scene.add.rectangle(860, GAME_HEIGHT - 230, 460, 24, palette.accent, 0.4);
  const gateBody = scene.add.rectangle(860, GAME_HEIGHT - 180, 520, 86, 0x1f2636, 0.95).setStrokeStyle(2, palette.accent);
  const timetable = scene.add.rectangle(1240, GAME_HEIGHT - 308, 132, 64, 0xeaf6ff, 0.94).setStrokeStyle(3, palette.glow);
  worldObjects.push(gateBar, gateBody, timetable);

  for (let x = 1780; x < 3000; x += 260) {
    const taxiLight = scene.add.circle(x, GAME_HEIGHT - 156, 8, palette.glow, 0.75);
    const taxiBase = scene.add.rectangle(x, GAME_HEIGHT - 124, 120, 40, 0x1d2027, 0.92).setStrokeStyle(2, 0x4e5b71);
    worldObjects.push(taxiLight, taxiBase);
  }

  const vending = scene.add.container(node.id === 'station_gate_plaza' ? 3280 : 2780, GAME_HEIGHT - 164);
  vending.add([
    scene.add.rectangle(0, -64, 86, 160, 0xdfeeff, 0.95).setStrokeStyle(3, palette.accent),
    scene.add.rectangle(0, -18, 54, 22, palette.window, 0.9),
    scene.add.rectangle(0, 34, 40, 18, palette.glow, 0.8),
  ]);
  worldObjects.push(vending);
}

function drawCommercialProps(
  scene: Phaser.Scene,
  node: DistrictNode,
  palette: (typeof DISTRICT_PALETTES)[string],
  worldObjects: Phaser.GameObjects.GameObject[],
): void {
  for (let x = 140; x < node.width; x += 360) {
    const shutter = scene.add.rectangle(x, GAME_HEIGHT - 206, 280, 128, 0x26242d, 0.94).setOrigin(0, 0);
    const sign = scene.add.rectangle(x + 140, GAME_HEIGHT - 242, 240, 28, palette.glow, 0.18);
    worldObjects.push(shutter, sign);
  }

  const konbini = scene.add.container(node.id === 'konbini_corner' ? 2360 : 4680, GAME_HEIGHT - 236);
  konbini.add([
    scene.add.rectangle(0, 64, 320, 128, 0x1a2126, 0.94).setStrokeStyle(2, palette.accent),
    scene.add.rectangle(0, 12, 320, 34, 0xf7fbff, 0.95).setStrokeStyle(3, palette.accent),
    scene.add.rectangle(0, 26, 300, 8, palette.glow, 0.42),
    scene.add.rectangle(0, 78, 82, 64, 0xe9f8ff, 0.9),
  ]);
  worldObjects.push(konbini);

  const bikes = [node.width * 0.22, node.width * 0.74];
  bikes.forEach((bikeX) => {
    worldObjects.push(
      scene.add.circle(bikeX, GAME_HEIGHT - 124, 14, 0x000000, 0).setStrokeStyle(3, palette.accent, 0.45),
      scene.add.circle(bikeX + 34, GAME_HEIGHT - 124, 14, 0x000000, 0).setStrokeStyle(3, palette.accent, 0.45),
      scene.add.line(bikeX + 17, GAME_HEIGHT - 124, -17, 0, 17, 0, palette.accent, 0.55).setLineWidth(3),
    );
  });
}

function drawRiverProps(
  scene: Phaser.Scene,
  node: DistrictNode,
  palette: (typeof DISTRICT_PALETTES)[string],
  weather: WeatherState,
  worldObjects: Phaser.GameObjects.GameObject[],
): void {
  const water = scene.add.rectangle(0, 238, node.width, 188, palette.water, 0.92).setOrigin(0, 0);
  worldObjects.push(water);
  for (let x = 0; x < node.width; x += 140) {
    const ripple = scene.add.rectangle(x, 320 + ((x / 140) % 3) * 18, 120, 4, palette.accent, 0.12);
    ripple.setRotation((x % 280) === 0 ? 0.03 : -0.03);
    worldObjects.push(ripple);
  }
  for (let x = 200; x < node.width; x += 340) {
    const lamp = scene.add.rectangle(x, 240, 6, 120, palette.window, 0.8).setOrigin(0.5, 1);
    const glow = scene.add.circle(x, 124, 18, palette.window, weather === 'light_rain' ? 0.22 : 0.15);
    worldObjects.push(lamp, glow);
  }
  for (let x = 80; x < node.width; x += 110) {
    worldObjects.push(scene.add.rectangle(x, 424, 80, 6, 0xb9d7ef, 0.55));
  }

  if (node.id === 'bridge_underpass') {
    const bridge = scene.add.rectangle(node.width * 0.48, 162, 520, 84, 0x1a2333, 0.96).setStrokeStyle(3, 0x405268);
    const bridgeGlow = scene.add.rectangle(node.width * 0.48, 196, 540, 8, palette.glow, 0.25);
    worldObjects.push(bridge, bridgeGlow);
  }
}

function drawResidentialProps(
  scene: Phaser.Scene,
  node: DistrictNode,
  palette: (typeof DISTRICT_PALETTES)[string],
  state: RunState,
  worldObjects: Phaser.GameObjects.GameObject[],
): void {
  for (let x = 160; x < node.width; x += 420) {
    const building = scene.add.rectangle(x, GAME_HEIGHT - 286, 280, 164, 0x1a1f28, 0.96).setOrigin(0, 0);
    worldObjects.push(building);
    for (let row = 0; row < 3; row += 1) {
      const lit = scene.add.rectangle(x + 50 + row * 58, GAME_HEIGHT - 236, 24, 18, palette.window, 0.65);
      worldObjects.push(lit);
    }
  }

  const mailbox = scene.add.container(node.width * 0.32, GAME_HEIGHT - 174);
  mailbox.add([
    scene.add.rectangle(0, -38, 96, 76, 0x394453, 0.94).setStrokeStyle(2, palette.accent),
    scene.add.line(0, -38, -44, 0, 44, 0, palette.window, 0.45).setLineWidth(2),
    scene.add.line(0, -16, -44, 0, 44, 0, palette.window, 0.45).setLineWidth(2),
  ]);
  worldObjects.push(mailbox);

  const vending = scene.add.container(node.width * 0.7, GAME_HEIGHT - 164);
  vending.add([
    scene.add.rectangle(0, -64, 86, 160, 0xdfeeff, 0.88).setStrokeStyle(3, palette.accent),
    scene.add.rectangle(0, -18, 54, 22, palette.window, 0.8),
  ]);
  worldObjects.push(vending);

  if (state.drift >= 3) {
    const rail = scene.add.rectangle(node.width * 0.78, 424, 220, 8, palette.accent, 0.4);
    const shimmer = scene.add.rectangle(node.width * 0.78, 372, 220, 70, palette.water, 0.22);
    worldObjects.push(rail, shimmer);
  }
}

function drawLaneSwitchMarkers(
  scene: Phaser.Scene,
  laneSwitchXs: number[],
  laneYs: number[],
  palette: (typeof DISTRICT_PALETTES)[string],
  worldObjects: Phaser.GameObjects.GameObject[],
): void {
  laneSwitchXs.forEach((markerX) => {
    laneYs.forEach((laneY, laneIndex) => {
      const sign = scene.add.circle(markerX, laneY - 84 + laneIndex * 6, 10, palette.accent, 0.16);
      const pole = scene.add.rectangle(markerX, laneY - 38 + laneIndex * 6, 4, 56, palette.accent, 0.45);
      worldObjects.push(sign, pole);
    });
  });
}

export function renderDistrict(
  scene: Phaser.Scene,
  node: DistrictNode,
  weather: WeatherState,
  state: RunState,
): RenderedDistrict {
  const palette = DISTRICT_PALETTES[node.paletteKey];
  const laneYs = node.laneCount === 3 ? [438, 546, 640] : [520, 632];
  const laneSwitchXs = node.laneCount === 3 ? [node.width * 0.26, node.width * 0.61] : [node.width * 0.44];
  const worldObjects: Phaser.GameObjects.GameObject[] = [];

  drawSky(scene, node.width, palette, worldObjects);
  drawBackdropBuildings(scene, node.width, palette, worldObjects, `${node.id}:${state.seed}`);
  addRepeatedProps(scene, node, palette, weather, state, worldObjects);

  if (node.type === 'station') {
    drawStationProps(scene, node, palette, worldObjects);
  } else if (node.type === 'commercial') {
    drawCommercialProps(scene, node, palette, worldObjects);
  } else if (node.type === 'river') {
    drawRiverProps(scene, node, palette, weather, worldObjects);
  } else {
    drawResidentialProps(scene, node, palette, state, worldObjects);
  }

  drawLaneSwitchMarkers(scene, laneSwitchXs, laneYs, palette, worldObjects);

  if (weather === 'light_rain') {
    const particles = scene.add.particles(node.width * 0.5, 0, '__WHITE', {
      x: { min: -GAME_WIDTH / 2, max: node.width },
      y: { min: 0, max: 0 },
      lifespan: 850,
      speedY: { min: 320, max: 520 },
      speedX: { min: -26, max: 24 },
      scale: { start: 0.16, end: 0.04 },
      alpha: { start: 0.35, end: 0 },
      quantity: 3,
      blendMode: 'ADD',
    });
    particles.setScrollFactor(0.2, 0);
    worldObjects.push(particles);
  }

  return {
    laneYs,
    laneSwitchXs,
    spawnX: 320,
    exitX: node.width - 360,
    worldObjects,
  };
}
