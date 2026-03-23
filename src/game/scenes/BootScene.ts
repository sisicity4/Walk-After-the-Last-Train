import Phaser from 'phaser';

import { UI_FONT_FAMILY } from '../config';
import { setRuntimeMode } from '../runtimeDebug';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create(): void {
    if (typeof document !== 'undefined' && 'fonts' in document) {
      void document.fonts.load(`400 16px ${UI_FONT_FAMILY}`);
      void document.fonts.load(`700 16px ${UI_FONT_FAMILY}`);
    }

    const graphics = this.add.graphics();
    graphics.fillStyle(0xffffff, 1);
    graphics.fillRect(0, 0, 2, 6);
    graphics.generateTexture('__WHITE', 2, 6);
    graphics.destroy();

    setRuntimeMode('title');
    this.scene.start('TitleScene');
  }
}
