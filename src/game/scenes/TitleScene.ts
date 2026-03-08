import Phaser from 'phaser';

import { CONTROL_LINES, TITLE_COPY } from '../data/dialogue';
import { setRuntimeMode } from '../runtimeDebug';
import { audioManager } from '../systems/audio';
import { loadProgress, saveProgress } from '../systems/save';
import type { PersistentProgress } from '../types';

export class TitleScene extends Phaser.Scene {
  private progress!: PersistentProgress;
  private selectedIndex = 0;
  private inSettings = false;
  private menuTexts: Phaser.GameObjects.Text[] = [];
  private settingsTexts: Phaser.GameObjects.Text[] = [];
  private upKey!: Phaser.Input.Keyboard.Key;
  private altUpKey!: Phaser.Input.Keyboard.Key;
  private downKey!: Phaser.Input.Keyboard.Key;
  private altDownKey!: Phaser.Input.Keyboard.Key;
  private leftKey!: Phaser.Input.Keyboard.Key;
  private altLeftKey!: Phaser.Input.Keyboard.Key;
  private rightKey!: Phaser.Input.Keyboard.Key;
  private altRightKey!: Phaser.Input.Keyboard.Key;
  private confirmKey!: Phaser.Input.Keyboard.Key;
  private interactKey!: Phaser.Input.Keyboard.Key;
  private spaceKey!: Phaser.Input.Keyboard.Key;
  private cancelKey!: Phaser.Input.Keyboard.Key;

  constructor() {
    super('TitleScene');
  }

  create(): void {
    this.progress = loadProgress();
    this.selectedIndex = 0;
    this.inSettings = false;
    this.menuTexts = [];
    this.settingsTexts = [];
    setRuntimeMode('title');

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      void audioManager.unlock(this.progress.settings);
      audioManager.applySettings(this.progress.settings);
      this.scene.start('RunScene');
      return;
    }

    this.cameras.main.setBackgroundColor('#050913');
    const sky = this.add.graphics();
    sky.fillGradientStyle(0x08111f, 0x08111f, 0x151f38, 0x151f38, 1, 1, 1, 1);
    sky.fillRect(0, 0, 1280, 720);
    sky.fillStyle(0x79d4ff, 0.08);
    sky.fillEllipse(260, 180, 420, 120);
    sky.fillEllipse(980, 220, 520, 140);
    this.add.rectangle(640, 600, 1280, 240, 0x090c12, 0.92);
    this.add.rectangle(640, 560, 1280, 12, 0x63dfff, 0.08);

    this.add.text(86, 86, '終電以後', {
      fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif',
      fontSize: '58px',
      color: '#f3f8ff',
    });
    this.add.text(90, 156, 'After the Last Train', {
      fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif',
      fontSize: '22px',
      color: '#7bcde7',
    });

    this.add.text(90, 220, TITLE_COPY.join('\n'), {
      fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif',
      fontSize: '24px',
      color: '#d3e4ef',
      lineSpacing: 8,
    });

    const menuOptions = ['はじめる', '設定', '操作を見る'];
    this.menuTexts = menuOptions.map((label, index) =>
      this.add
        .text(92, 394 + index * 40, label, {
          fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif',
          fontSize: '28px',
          color: '#89abc0',
        })
        .setInteractive({ useHandCursor: true })
        .on('pointerover', () => {
          this.selectedIndex = index;
          this.refreshMenu();
        })
        .on('pointerdown', () => {
          this.selectedIndex = index;
          this.refreshMenu();
          this.confirmSelection();
        }),
    );

    this.settingsTexts = [
      this.add.text(730, 260, '', { fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif', fontSize: '24px', color: '#f4fbff' }),
      this.add.text(730, 302, '', { fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif', fontSize: '24px', color: '#f4fbff' }),
      this.add.text(730, 344, '', { fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif', fontSize: '24px', color: '#f4fbff' }),
      this.add.text(730, 386, '', { fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif', fontSize: '24px', color: '#f4fbff' }),
      this.add.text(730, 428, '', { fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif', fontSize: '24px', color: '#f4fbff' }),
      this.add.text(730, 486, 'E / Space / Enter で戻る', {
        fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif',
        fontSize: '18px',
        color: '#8fb4ca',
      }),
    ];

    this.add.text(730, 96, '操作', {
      fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif',
      fontSize: '28px',
      color: '#f4fbff',
    });
    this.add.text(730, 136, CONTROL_LINES.join('\n'), {
      fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif',
      fontSize: '18px',
      color: '#cbddea',
      lineSpacing: 10,
    });

    this.add.text(730, 548, `見た夜: ${this.progress.runsCompleted} 回`, {
      fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif',
      fontSize: '20px',
      color: '#f4fbff',
    });
    const memoPreview = this.progress.lastFiveMemos[0];
    this.add.text(
      730,
      582,
      memoPreview ? `前回: ${memoPreview.title}\n${memoPreview.lines[0]}` : '前回: まだ記録がありません。',
      {
        fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif',
        fontSize: '16px',
        color: '#92b6cb',
        wordWrap: { width: 430 },
        lineSpacing: 6,
      },
    );

    this.upKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
    this.altUpKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.downKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN);
    this.altDownKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    this.leftKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
    this.altLeftKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.rightKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
    this.altRightKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.confirmKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    this.interactKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.spaceKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.cancelKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    this.refreshMenu();
    this.refreshSettings();
  }

  private refreshMenu(): void {
    this.menuTexts.forEach((text, index) => {
      text.setColor(index === this.selectedIndex ? '#f8fbff' : '#84a8bd');
      text.setText(`${index === this.selectedIndex ? '▶ ' : '  '}${text.text.replace(/^▶?\s*/, '')}`);
    });
  }

  private refreshSettings(): void {
    const { volumes, textSpeed } = this.progress.settings;
    const values = [
      `全体音量  ${Math.round(volumes.master * 100)}%`,
      `音楽  ${Math.round(volumes.music * 100)}%`,
      `環境音  ${Math.round(volumes.ambience * 100)}%`,
      `効果音  ${Math.round(volumes.sfx * 100)}%`,
      `文字速度  ${textSpeed === 'standard' ? '標準' : 'ゆっくり'}`,
    ];
    this.settingsTexts.slice(0, 5).forEach((text, index) => {
      text.setText(values[index]).setVisible(this.inSettings);
    });
    this.settingsTexts[5].setVisible(this.inSettings);
  }

  private confirmSelection(): void {
    if (this.selectedIndex === 0) {
      void audioManager.unlock(this.progress.settings);
      audioManager.applySettings(this.progress.settings);
      this.scene.start('RunScene');
    } else if (this.selectedIndex === 1) {
      this.inSettings = true;
      this.selectedIndex = 0;
      this.refreshSettings();
    } else {
      this.cameras.main.shake(120, 0.0015);
    }
  }

  private applyAdjustment(direction: -1 | 1): void {
    switch (this.selectedIndex) {
      case 0:
        this.progress.settings.volumes.master = Phaser.Math.Clamp(this.progress.settings.volumes.master + direction * 0.05, 0, 1);
        break;
      case 1:
        this.progress.settings.volumes.music = Phaser.Math.Clamp(this.progress.settings.volumes.music + direction * 0.05, 0, 1);
        break;
      case 2:
        this.progress.settings.volumes.ambience = Phaser.Math.Clamp(this.progress.settings.volumes.ambience + direction * 0.05, 0, 1);
        break;
      case 3:
        this.progress.settings.volumes.sfx = Phaser.Math.Clamp(this.progress.settings.volumes.sfx + direction * 0.05, 0, 1);
        break;
      case 4:
        this.progress.settings.textSpeed = this.progress.settings.textSpeed === 'standard' ? 'slow' : 'standard';
        break;
      default:
        break;
    }

    saveProgress(this.progress);
    audioManager.applySettings(this.progress.settings);
    this.refreshSettings();
  }

  private isConfirmPressed(): boolean {
    return (
      Phaser.Input.Keyboard.JustDown(this.confirmKey) ||
      Phaser.Input.Keyboard.JustDown(this.interactKey) ||
      Phaser.Input.Keyboard.JustDown(this.spaceKey)
    );
  }

  private isUpPressed(): boolean {
    return Phaser.Input.Keyboard.JustDown(this.upKey) || Phaser.Input.Keyboard.JustDown(this.altUpKey);
  }

  private isDownPressed(): boolean {
    return Phaser.Input.Keyboard.JustDown(this.downKey) || Phaser.Input.Keyboard.JustDown(this.altDownKey);
  }

  private isLeftPressed(): boolean {
    return Phaser.Input.Keyboard.JustDown(this.leftKey) || Phaser.Input.Keyboard.JustDown(this.altLeftKey);
  }

  private isRightPressed(): boolean {
    return Phaser.Input.Keyboard.JustDown(this.rightKey) || Phaser.Input.Keyboard.JustDown(this.altRightKey);
  }

  update(): void {
    if (!this.inSettings) {
      if (this.isUpPressed()) {
        this.selectedIndex = (this.selectedIndex + this.menuTexts.length - 1) % this.menuTexts.length;
        audioManager.playUiMove();
        this.refreshMenu();
      }
      if (this.isDownPressed()) {
        this.selectedIndex = (this.selectedIndex + 1) % this.menuTexts.length;
        audioManager.playUiMove();
        this.refreshMenu();
      }
      if (this.isConfirmPressed()) {
        this.confirmSelection();
      }
      return;
    }

    if (this.isUpPressed()) {
      this.selectedIndex = (this.selectedIndex + 4) % 5;
      this.refreshSettings();
    }
    if (this.isDownPressed()) {
      this.selectedIndex = (this.selectedIndex + 1) % 5;
      this.refreshSettings();
    }
    if (this.isLeftPressed()) {
      this.applyAdjustment(-1);
    }
    if (this.isRightPressed()) {
      this.applyAdjustment(1);
    }
    if (Phaser.Input.Keyboard.JustDown(this.cancelKey) || this.isConfirmPressed()) {
      this.inSettings = false;
      this.selectedIndex = 0;
      this.refreshMenu();
      this.refreshSettings();
    }
  }
}
