/// <reference types="vite/client" />

import type Phaser from 'phaser';

declare global {
  interface Window {
    render_game_to_text: () => string;
    advanceTime: (ms: number) => void;
    __shudenGame?: Phaser.Game;
  }
}

export {};
