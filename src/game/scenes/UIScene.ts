import Phaser from 'phaser';

import { DIALOGUE_REVEAL_MS } from '../config';
import { audioManager } from '../systems/audio';
import type { SettingsState } from '../types';

interface ChoiceOption {
  id: string;
  label: string;
}

interface MenuItem {
  id: string;
  label: string;
  value?: () => string;
  adjust?: (direction: -1 | 1) => void;
}

type ModalState =
  | {
      kind: 'dialogue';
      title: string;
      body: string;
      revealed: number;
      instant: boolean;
      resolve: () => void;
    }
  | {
      kind: 'choice';
      title: string;
      body: string;
      options: ChoiceOption[];
      selected: number;
      resolve: (id: string) => void;
    }
  | {
      kind: 'menu';
      title: string;
      body: string;
      items: MenuItem[];
      selected: number;
      resolve: (id: string) => void;
    };

export class UIScene extends Phaser.Scene {
  private static readonly MODAL_WIDTH = 920;
  private static readonly DIALOGUE_MODAL_HEIGHT = 218;
  private static readonly SELECTION_MODAL_TOP = 328;
  private static readonly SELECTION_ROW_HEIGHT = 34;
  private static readonly SELECTION_MODAL_BOTTOM_PADDING = 40;

  private promptText!: Phaser.GameObjects.Text;
  private locationTitle!: Phaser.GameObjects.Text;
  private locationSubtitle!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text;
  private modalPanel!: Phaser.GameObjects.Rectangle;
  private modalTitle!: Phaser.GameObjects.Text;
  private modalBody!: Phaser.GameObjects.Text;
  private modalOptions: Phaser.GameObjects.Text[] = [];
  private progressPanel!: Phaser.GameObjects.Rectangle;
  private progressLabel!: Phaser.GameObjects.Text;
  private progressFill!: Phaser.GameObjects.Rectangle;
  private modalState: ModalState | null = null;
  private settings: SettingsState | null = null;
  private ready = false;
  private modalAcceptsInputAt = 0;
  private modalNeedsRelease = false;
  private locationTimer = 0;
  private currentPrompt: string | null = null;
  private pendingLocation: { title: string; subtitle: string } | null = null;
  private pendingStatus: string | null = null;
  private pendingProgress: { label: string; ratio: number } | null = null;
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
    super('UIScene');
  }

  private ensureModalOptionCount(count: number): void {
    while (this.modalOptions.length < count) {
      const index = this.modalOptions.length;
      const option = this.add
        .text(240, 528 + index * 34, '', {
          fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif',
          fontSize: '20px',
          color: '#b0cadd',
        })
        .setInteractive({ useHandCursor: true })
        .on('pointerover', () => this.hoverModalOption(index))
        .on('pointerdown', () => this.clickModalOption(index))
        .setDepth(121)
        .setVisible(false);
      this.modalOptions.push(option);
    }
  }

  private layoutModal(modalState: ModalState): void {
    const isDialogue = modalState.kind === 'dialogue';
    const optionCount = isDialogue ? 0 : modalState.kind === 'choice' ? modalState.options.length : modalState.items.length;
    const panelHeight = isDialogue
      ? UIScene.DIALOGUE_MODAL_HEIGHT
      : Math.max(
          UIScene.DIALOGUE_MODAL_HEIGHT,
          160 + optionCount * UIScene.SELECTION_ROW_HEIGHT + UIScene.SELECTION_MODAL_BOTTOM_PADDING,
        );
    const panelTop = isDialogue ? 395 : UIScene.SELECTION_MODAL_TOP;
    const panelCenterY = panelTop + panelHeight / 2;

    this.modalPanel.setPosition(640, panelCenterY).setSize(UIScene.MODAL_WIDTH, panelHeight);
    this.modalTitle.setPosition(220, panelTop + 15);
    this.modalBody.setPosition(220, panelTop + 59);

    this.modalOptions.forEach((option, index) => {
      option.setPosition(240, panelTop + 133 + index * UIScene.SELECTION_ROW_HEIGHT);
    });
  }

  create(): void {
    this.modalOptions = [];
    this.modalState = null;
    this.ready = false;
    this.modalAcceptsInputAt = 0;
    this.modalNeedsRelease = false;

    this.promptText = this.add
      .text(56, 660, '', {
        fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif',
        fontSize: '22px',
        color: '#f3fbff',
        backgroundColor: '#081119cc',
        padding: { x: 14, y: 10 },
      })
      .setDepth(100)
      .setVisible(false);

    this.locationTitle = this.add
      .text(56, 48, '', {
        fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif',
        fontSize: '32px',
        color: '#f2f7ff',
      })
      .setDepth(100);
    this.locationSubtitle = this.add
      .text(56, 88, '', {
        fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif',
        fontSize: '18px',
        color: '#98c7dd',
      })
      .setDepth(100);
    this.statusText = this.add
      .text(1030, 48, '', {
        fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif',
        fontSize: '18px',
        color: '#d9edf8',
        align: 'right',
      })
      .setOrigin(1, 0)
      .setDepth(100);

    this.modalPanel = this.add.rectangle(640, 504, 920, 218, 0x08111a, 0.9).setStrokeStyle(2, 0x7fd5ff);
    this.modalPanel
      .setDepth(120)
      .setVisible(false)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.advanceDialogueWithPointer());
    this.modalTitle = this.add
      .text(220, 410, '', {
        fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif',
        fontSize: '26px',
        color: '#f6fbff',
      })
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.advanceDialogueWithPointer())
      .setDepth(121)
      .setVisible(false);
    this.modalBody = this.add
      .text(220, 454, '', {
        fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif',
        fontSize: '22px',
        color: '#d7e7f0',
        wordWrap: { width: 780 },
        lineSpacing: 6,
      })
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.advanceDialogueWithPointer())
      .setDepth(121)
      .setVisible(false);

    this.ensureModalOptionCount(5);

    this.progressPanel = this.add.rectangle(640, 118, 340, 42, 0x08111a, 0.82).setStrokeStyle(2, 0x4fc6ea);
    this.progressPanel.setDepth(110).setVisible(false);
    this.progressLabel = this.add
      .text(472, 104, '', {
        fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif',
        fontSize: '18px',
        color: '#eff9ff',
      })
      .setDepth(111)
      .setVisible(false);
    this.progressFill = this.add.rectangle(500, 122, 0, 10, 0x67e6ff, 0.95).setOrigin(0, 0.5).setDepth(111);
    this.progressFill.setVisible(false);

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
    this.ready = true;

    if (this.currentPrompt) {
      this.setPrompt(this.currentPrompt);
    }
    if (this.pendingLocation) {
      this.showLocation(this.pendingLocation.title, this.pendingLocation.subtitle);
    }
    if (this.pendingStatus) {
      this.setStatus(this.pendingStatus);
    }
    if (this.pendingProgress) {
      this.setProgress(this.pendingProgress.label, this.pendingProgress.ratio);
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.ready = false;
      this.modalState = null;
      this.modalOptions = [];
      this.modalAcceptsInputAt = 0;
      this.modalNeedsRelease = false;
    });
  }

  setSettings(settings: SettingsState): void {
    this.settings = settings;
  }

  setPrompt(text: string | null): void {
    this.currentPrompt = text;
    if (!this.ready) {
      return;
    }
    if (text) {
      this.promptText.setText(text).setVisible(true);
    } else {
      this.promptText.setVisible(false);
    }
  }

  getCurrentPromptText(): string | null {
    if (this.modalState) {
      return this.modalState.title;
    }
    return this.currentPrompt;
  }

  showLocation(title: string, subtitle: string): void {
    this.pendingLocation = { title, subtitle };
    if (!this.ready) {
      return;
    }
    this.locationTitle.setText(title).setAlpha(1);
    this.locationSubtitle.setText(subtitle).setAlpha(1);
    this.locationTimer = 2200;
  }

  setStatus(text: string): void {
    this.pendingStatus = text;
    if (!this.ready) {
      return;
    }
    this.statusText.setText(text);
  }

  setProgress(label: string, ratio: number): void {
    this.pendingProgress = { label, ratio };
    if (!this.ready) {
      return;
    }
    this.progressPanel.setVisible(true);
    this.progressLabel.setText(label).setVisible(true);
    this.progressFill.width = Phaser.Math.Clamp(300 * ratio, 0, 300);
    this.progressFill.setVisible(true);
  }

  clearProgress(): void {
    this.pendingProgress = null;
    if (!this.ready) {
      return;
    }
    this.progressPanel.setVisible(false);
    this.progressLabel.setVisible(false);
    this.progressFill.setVisible(false);
  }

  async showDialogue(title: string, lines: string[], instant = false): Promise<void> {
    const body = lines.join('\n');
    return new Promise((resolve) => {
      this.openModal({
        kind: 'dialogue',
        title,
        body,
        revealed: instant ? body.length : 0,
        instant,
        resolve,
      });
    });
  }

  async openChoice(title: string, body: string, options: ChoiceOption[]): Promise<string> {
    return new Promise((resolve) => {
      this.openModal({
        kind: 'choice',
        title,
        body,
        options,
        selected: 0,
        resolve,
      });
    });
  }

  async openPauseMenu(
    settings: SettingsState,
    onAdjust: (settings: SettingsState) => void,
  ): Promise<'resume' | 'restart' | 'title'> {
    return new Promise((resolve) => {
      const items: MenuItem[] = [
        { id: 'resume', label: '戻る' },
        {
          id: 'master',
          label: '音量: 全体',
          value: () => `${Math.round(settings.volumes.master * 100)}%`,
          adjust: (direction) => {
            settings.volumes.master = Phaser.Math.Clamp(settings.volumes.master + direction * 0.05, 0, 1);
            onAdjust(settings);
          },
        },
        {
          id: 'music',
          label: '音量: 音楽',
          value: () => `${Math.round(settings.volumes.music * 100)}%`,
          adjust: (direction) => {
            settings.volumes.music = Phaser.Math.Clamp(settings.volumes.music + direction * 0.05, 0, 1);
            onAdjust(settings);
          },
        },
        {
          id: 'ambience',
          label: '音量: 環境音',
          value: () => `${Math.round(settings.volumes.ambience * 100)}%`,
          adjust: (direction) => {
            settings.volumes.ambience = Phaser.Math.Clamp(settings.volumes.ambience + direction * 0.05, 0, 1);
            onAdjust(settings);
          },
        },
        {
          id: 'sfx',
          label: '音量: 効果音',
          value: () => `${Math.round(settings.volumes.sfx * 100)}%`,
          adjust: (direction) => {
            settings.volumes.sfx = Phaser.Math.Clamp(settings.volumes.sfx + direction * 0.05, 0, 1);
            onAdjust(settings);
          },
        },
        {
          id: 'text-speed',
          label: '文字速度',
          value: () => (settings.textSpeed === 'standard' ? '標準' : 'ゆっくり'),
          adjust: () => {
            settings.textSpeed = settings.textSpeed === 'standard' ? 'slow' : 'standard';
            onAdjust(settings);
          },
        },
        { id: 'restart', label: 'この夜をやり直す' },
        { id: 'title', label: 'タイトルへ戻る' },
      ];

      this.openModal({
        kind: 'menu',
        title: 'ポーズ',
        body: '左右で調整、決定で項目を選択',
        items,
        selected: 0,
        resolve: (id) => resolve(id as 'resume' | 'restart' | 'title'),
      });
    });
  }

  private openModal(modalState: ModalState): void {
    this.modalState = modalState;
    this.modalAcceptsInputAt = this.time.now + 120;
    this.modalNeedsRelease = true;
    this.layoutModal(modalState);
    this.modalPanel.setVisible(true);
    this.modalTitle.setText(modalState.title).setVisible(true);
    this.modalBody
      .setText(
        modalState.kind === 'dialogue' ? modalState.body.slice(0, Math.floor(modalState.revealed)) : modalState.body,
      )
      .setVisible(true);
    this.renderModalOptions();
  }

  private closeModal(): void {
    this.modalState = null;
    this.modalNeedsRelease = false;
    this.modalPanel.setVisible(false);
    this.modalTitle.setVisible(false);
    this.modalBody.setVisible(false);
    this.modalOptions.forEach((option) => option.setVisible(false));
  }

  private renderModalOptions(): void {
    this.modalOptions.forEach((option) => option.setVisible(false));
    if (!this.modalState) {
      return;
    }
    if (this.modalState.kind === 'dialogue') {
      return;
    }

    const modalState = this.modalState;
    const entries = modalState.kind === 'choice' ? modalState.options : modalState.items;
    this.ensureModalOptionCount(entries.length);
    this.layoutModal(modalState);
    const selectedIndex = modalState.selected;
    entries.forEach((entry, index) => {
      const label =
        'value' in entry && typeof entry.value === 'function' ? `${entry.label}  ${entry.value()}` : entry.label;
      this.modalOptions[index]
        .setText(`${index === selectedIndex ? '▶' : '  '} ${label}`)
        .setColor(index === selectedIndex ? '#f7fbff' : '#9ec1d6')
        .setVisible(true);
    });
  }

  private hoverModalOption(index: number): void {
    if (!this.modalState || this.modalState.kind === 'dialogue' || !this.canAcceptModalInput()) {
      return;
    }
    this.modalState.selected = index;
    this.renderModalOptions();
  }

  private clickModalOption(index: number): void {
    if (!this.modalState || this.modalState.kind === 'dialogue' || !this.canAcceptModalInput()) {
      return;
    }
    this.modalState.selected = index;
    this.renderModalOptions();

    if (this.modalState.kind === 'choice') {
      const resolve = this.modalState.resolve;
      const selectedId = this.modalState.options[this.modalState.selected].id;
      audioManager.playConfirm();
      this.closeModal();
      resolve(selectedId);
      return;
    }

    const activeItem = this.modalState.items[this.modalState.selected];
    if (!activeItem.adjust || ['resume', 'restart', 'title'].includes(activeItem.id)) {
      const resolve = this.modalState.resolve;
      audioManager.playConfirm();
      this.closeModal();
      resolve(activeItem.id);
    }
  }

  private canAcceptModalInput(): boolean {
    return this.time.now >= this.modalAcceptsInputAt;
  }

  private advanceDialogue(): void {
    if (!this.modalState || this.modalState.kind !== 'dialogue' || !this.canAcceptModalInput()) {
      return;
    }
    if (this.modalState.revealed < this.modalState.body.length) {
      this.modalState.revealed = this.modalState.body.length;
      this.modalBody.setText(this.modalState.body);
      return;
    }

    const resolve = this.modalState.resolve;
    this.closeModal();
    resolve();
  }

  private advanceDialogueWithPointer(): void {
    this.advanceDialogue();
  }

  private moveSelection(offset: -1 | 1): void {
    if (!this.modalState || this.modalState.kind === 'dialogue') {
      return;
    }
    const length = this.modalState.kind === 'choice' ? this.modalState.options.length : this.modalState.items.length;
    this.modalState.selected = (this.modalState.selected + offset + length) % length;
    audioManager.playUiMove();
    this.renderModalOptions();
  }

  private confirmSelection(): void {
    if (!this.modalState || this.modalState.kind === 'dialogue') {
      return;
    }
    if (this.modalState.kind === 'choice') {
      const resolve = this.modalState.resolve;
      const selectedId = this.modalState.options[this.modalState.selected].id;
      audioManager.playConfirm();
      this.closeModal();
      resolve(selectedId);
      return;
    }

    const activeItem = this.modalState.items[this.modalState.selected];
    if (!activeItem.adjust || ['resume', 'restart', 'title'].includes(activeItem.id)) {
      const resolve = this.modalState.resolve;
      audioManager.playConfirm();
      this.closeModal();
      resolve(activeItem.id);
    }
  }

  private adjustMenu(direction: -1 | 1): void {
    if (!this.modalState || this.modalState.kind !== 'menu') {
      return;
    }
    const activeItem = this.modalState.items[this.modalState.selected];
    if (!activeItem.adjust) {
      return;
    }
    activeItem.adjust(direction);
    audioManager.playUiMove();
    this.renderModalOptions();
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

  private hasModalControlKeyHeld(): boolean {
    return (
      this.upKey.isDown ||
      this.altUpKey.isDown ||
      this.downKey.isDown ||
      this.altDownKey.isDown ||
      this.leftKey.isDown ||
      this.altLeftKey.isDown ||
      this.rightKey.isDown ||
      this.altRightKey.isDown ||
      this.confirmKey.isDown ||
      this.interactKey.isDown ||
      this.spaceKey.isDown ||
      this.cancelKey.isDown
    );
  }

  update(_time: number, delta: number): void {
    if (this.locationTimer > 0) {
      this.locationTimer -= delta;
      const alpha = Phaser.Math.Clamp(this.locationTimer / 500, 0, 1);
      this.locationTitle.setAlpha(alpha);
      this.locationSubtitle.setAlpha(alpha);
    }

    if (!this.modalState) {
      return;
    }

    if (this.modalState.kind === 'dialogue') {
      if (!this.modalState.instant && this.modalState.revealed < this.modalState.body.length) {
        const revealSpeed = DIALOGUE_REVEAL_MS[this.settings?.textSpeed ?? 'standard'];
        this.modalState.revealed = Math.min(
          this.modalState.body.length,
          this.modalState.revealed + delta / revealSpeed,
        );
        this.modalBody.setText(this.modalState.body.slice(0, Math.floor(this.modalState.revealed)));
      }
      if (this.canAcceptModalInput() && this.isConfirmPressed()) {
        this.advanceDialogue();
      }
      return;
    }

    if (!this.canAcceptModalInput()) {
      return;
    }

    if (this.modalNeedsRelease) {
      if (this.hasModalControlKeyHeld()) {
        return;
      }
      this.modalNeedsRelease = false;
    }

    if (this.isUpPressed()) {
      this.moveSelection(-1);
      return;
    }

    if (this.isDownPressed()) {
      this.moveSelection(1);
      return;
    }

    if (this.modalState.kind === 'menu') {
      if (Phaser.Input.Keyboard.JustDown(this.cancelKey)) {
        const resolve = this.modalState.resolve;
        audioManager.playConfirm();
        this.closeModal();
        resolve('resume');
        return;
      }
      if (this.isLeftPressed()) {
        this.adjustMenu(-1);
        return;
      }
      if (this.isRightPressed()) {
        this.adjustMenu(1);
        return;
      }
    }

    if (this.isConfirmPressed()) {
      this.confirmSelection();
    }
  }
}
