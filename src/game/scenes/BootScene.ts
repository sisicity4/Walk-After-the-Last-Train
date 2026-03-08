import Phaser from 'phaser';

import { setRuntimeMode } from '../runtimeDebug';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create(): void {
    const graphics = this.add.graphics();
    graphics.fillStyle(0xffffff, 1);
    graphics.fillRect(0, 0, 2, 6);
    graphics.generateTexture('__WHITE', 2, 6);
    graphics.destroy();

    setRuntimeMode('title');
    this.scene.start('TitleScene');
  }
}
