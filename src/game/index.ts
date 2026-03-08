import Phaser from 'phaser';

import { GAME_HEIGHT, GAME_WIDTH } from './config';
import { advanceRuntime, registerGame, renderRuntimeToText } from './runtimeDebug';
import { BootScene } from './scenes/BootScene';
import { MemoScene } from './scenes/MemoScene';
import { RunScene } from './scenes/RunScene';
import { TitleScene } from './scenes/TitleScene';
import { UIScene } from './scenes/UIScene';

export function startGame(parent: HTMLDivElement): Phaser.Game {
  parent.innerHTML = '';

  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#050914',
    render: {
      pixelArt: false,
      antialias: true,
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
    },
    scene: [BootScene, TitleScene, RunScene, UIScene, MemoScene],
  });

  registerGame(game);
  window.render_game_to_text = () => renderRuntimeToText();
  window.advanceTime = (ms: number) => advanceRuntime(ms);
  window.__shudenGame = game;

  return game;
}
