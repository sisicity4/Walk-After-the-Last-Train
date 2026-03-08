import type Phaser from 'phaser';

import type { RunScene } from './scenes/RunScene';
import type { RuntimeMode } from './types';

const runtime = {
  game: null as Phaser.Game | null,
  mode: 'boot' as RuntimeMode,
  activeRunScene: null as RunScene | null,
};

export function registerGame(game: Phaser.Game): void {
  runtime.game = game;
}

export function setRuntimeMode(mode: RuntimeMode): void {
  runtime.mode = mode;
}

export function setActiveRunScene(scene: RunScene | null): void {
  runtime.activeRunScene = scene;
  if (scene) {
    runtime.mode = 'run';
  }
}

export function renderRuntimeToText(): string {
  if (runtime.activeRunScene) {
    return runtime.activeRunScene.renderToText();
  }

  return JSON.stringify({
    mode: runtime.mode,
  });
}

export function advanceRuntime(ms: number): void {
  runtime.activeRunScene?.debugAdvance(ms);
}
