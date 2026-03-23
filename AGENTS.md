# AGENTS.md

## リポジトリの見方

- `src/main.ts`: エントリーポイント
- `src/game/index.ts`: Phaser 起動設定
- `src/game/scenes`: ゲーム進行の中心。`RunScene` がプレイ本体
- `src/game/data`: 今後の追加コンテンツを増やす主要編集点
- `src/game/systems`: 純粋ロジック。テスト対象にしやすい層
- `docs`: 企画・表現・ロードマップ
- `docs/development-checklist.md`: 直近タスク、検証手順、Git / Vercel 運用メモ
- `docs/asset-sources.md`: 外部アセットの出典、ライセンス、実装先

## 主要スクリプト

- `npm run dev`: ローカル起動
- `npm run typecheck`: TypeScript チェック
- `npm run lint`: ESLint
- `npm run test`: Vitest
- `npm run build`: 本番ビルド

## コーディング方針

- TypeScript strict を前提にする
- ルート、イベント、NPC は `src/game/data` に寄せる
- シーン内のハードコードは、位置情報やテンポ感の調整に限定する
- UI 文言、コメント、ドキュメントは日本語で統一する
- 生成図形ベースの描画なので、外部画像を足すときは置換しやすい形で入れる

## テスト方針

- 純粋ロジックは `src/game/__tests__` に追加する
- ルートの到達性、ドリフト上限、メモ生成、イベント条件、保存処理をまず守る
- ブラウザ挙動は `window.render_game_to_text` と `window.advanceTime` を使って検証する

## 安全に編集しやすい場所

- `src/game/data/*.ts`
- `src/game/systems/*.ts`
- `docs/*.md`
- `README.md`

## 注意点

- `RunScene` は入力、移動、イベント進行をまとめて持つ。大きくしすぎる場合は `systems` か `rendering` に切り出す
- Tone.js は `audio.ts` で遅延読み込みしているので、起動直後に直接触らない
- 保存は `localStorage` の `shuden-igo:save-v1` を使う
- 自動検証用に `?autostart=1&debugspeed=6` を付けるとタイトルを飛ばして高速で確認できる
- 直近の運用ルールや確認項目は `docs/development-checklist.md` を先に見る
