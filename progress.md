Original prompt: 「終電以後」のブラウザ向け MVP 垂直スライスを、日本語 UI / ドキュメント付きで新規実装する。

## 進捗
- 2026-03-08: Vite + TypeScript の空プロジェクトを作成。
- 2026-03-08: Phaser / Tone.js / Vitest / ESLint の導入準備を開始。
- 2026-03-08: シーン構成、データ駆動ルート、ドリフト、イベント、夜道メモ、Tone.js 音響骨格を実装。
- 2026-03-08: README / AGENTS / docs を追加し、テスト雛形を作成。
- 2026-03-08: `npm run lint` / `npm run test` / `npm run build` を通過。
- 2026-03-08: Playwright スモークでタイトル表示、`?autostart=1` からの実ラン開始、分岐モーダル表示を確認。

## TODO
- 分岐モーダルのキーボード操作をさらに自動検証しやすくする。
- プレイ時間と UI 可読性の調整余地を洗う。
