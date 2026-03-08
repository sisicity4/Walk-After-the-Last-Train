import Phaser from 'phaser';

import { setRuntimeMode } from '../runtimeDebug';
import type { NightMemo } from '../types';

interface MemoSceneData {
  memo: NightMemo;
}

export class MemoScene extends Phaser.Scene {
  private memo!: NightMemo;
  private confirmKey!: Phaser.Input.Keyboard.Key;
  private interactKey!: Phaser.Input.Keyboard.Key;
  private spaceKey!: Phaser.Input.Keyboard.Key;
  private restartKey!: Phaser.Input.Keyboard.Key;

  constructor() {
    super('MemoScene');
  }

  init(data: MemoSceneData): void {
    this.memo = data.memo;
  }

  create(): void {
    setRuntimeMode('memo');
    this.cameras.main.setBackgroundColor('#050913');
    const graphics = this.add.graphics();
    graphics.fillGradientStyle(0x071120, 0x071120, 0x18243c, 0x18243c, 1, 1, 1, 1);
    graphics.fillRect(0, 0, 1280, 720);
    graphics.fillStyle(0x6cc9eb, 0.09);
    graphics.fillEllipse(380, 180, 520, 140);
    graphics.fillEllipse(920, 250, 620, 180);

    this.add.rectangle(640, 360, 900, 480, 0x071018, 0.9).setStrokeStyle(2, 0x7fd6ff);
    this.add.text(214, 138, '夜道メモ', {
      fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif',
      fontSize: '24px',
      color: '#8ac5dd',
    });
    this.add.text(214, 176, this.memo.title, {
      fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif',
      fontSize: '42px',
      color: '#f3f8ff',
    });
    this.add.text(214, 244, this.memo.lines.join('\n'), {
      fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif',
      fontSize: '24px',
      color: '#d2e5ef',
      lineSpacing: 12,
      wordWrap: { width: 760 },
    });

    this.add.text(214, 380, `天気  ${this.memo.weatherIcon}`, {
      fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif',
      fontSize: '20px',
      color: '#eff7ff',
    });
    this.add.text(214, 420, `通った気配  ${this.memo.routeIcons.join(' ・ ')}`, {
      fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif',
      fontSize: '20px',
      color: '#eff7ff',
    });
    this.add.text(214, 460, `見かけた人  ${this.memo.npcLabels.join(' ・ ') || 'だれも覚えていない'}`, {
      fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif',
      fontSize: '20px',
      color: '#eff7ff',
    });
    this.add.text(214, 500, `今夜の断片  ${this.memo.tags.join(' / ') || '帰ることだけ考えていた'}`, {
      fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif',
      fontSize: '20px',
      color: '#eff7ff',
      wordWrap: { width: 760 },
    });
    this.add.text(214, 560, `Seed  ${this.memo.seedLabel}`, {
      fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif',
      fontSize: '18px',
      color: '#8eb2c7',
    });
    this.add.text(214, 618, 'E / Space / Enter でタイトルへ / R でもう一度歩く', {
      fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif',
      fontSize: '18px',
      color: '#8eb2c7',
    });

    this.confirmKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    this.interactKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.spaceKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.restartKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.R);
  }

  update(): void {
    if (
      Phaser.Input.Keyboard.JustDown(this.confirmKey) ||
      Phaser.Input.Keyboard.JustDown(this.interactKey) ||
      Phaser.Input.Keyboard.JustDown(this.spaceKey)
    ) {
      this.scene.start('TitleScene');
    }
    if (Phaser.Input.Keyboard.JustDown(this.restartKey)) {
      this.scene.start('RunScene');
    }
  }
}
