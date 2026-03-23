# 外部アセット出典

## 方針

- 本リポジトリに取り込む外部アセットは、再配布と商用利用に支障が少ないものを優先する
- ライセンス文書を同梱し、出典 URL をここに残す
- ゲーム本体に合わせて最小限だけ取り込む

## 採用アセット

### 1. Zen Kaku Gothic New

- 用途: タイトル、UI、夜道メモの日本語表示フォント
- 配布元: Google Fonts / GitHub
- URL: https://github.com/googlefonts/zen-kakugothic
- ライセンス: SIL Open Font License 1.1
- 同梱先:
  - `public/assets/fonts/zen-kaku-gothic/ZenKakuGothicNew-Regular.ttf`
  - `public/assets/fonts/zen-kaku-gothic/ZenKakuGothicNew-Bold.ttf`
  - `public/assets/fonts/zen-kaku-gothic/OFL.txt`

### 2. Kenney Interface Sounds

- 用途: UI 移動音、決定音、コンビニ寄り時のチャイム
- 配布元: Kenney
- URL: https://kenney.nl/assets/interface-sounds
- ライセンス: Creative Commons CC0 1.0
- 同梱先:
  - `public/assets/sfx/kenney-interface-sounds/ui-move.ogg`
  - `public/assets/sfx/kenney-interface-sounds/ui-confirm.ogg`
  - `public/assets/sfx/kenney-interface-sounds/door-chime.ogg`
  - `public/assets/sfx/kenney-interface-sounds/LICENSE.txt`

## 実装メモ

- フォントは `src/style.css` の `@font-face` と `src/game/config.ts` の `UI_FONT_FAMILY` で利用
- 効果音は `src/game/systems/audio.ts` で既存の Tone.js 合成音とフォールバック併用
- ライセンス確認が必要なアセットを追加するときは、このファイルを更新してからコミットする
