# アートディレクション

## キーワード

- damp asphalt
- fluorescent white
- muted cyan
- sodium-vapor amber
- apartment window yellow
- river black-blue reflection

## 現在の実装方針

- 外部アセットなしで、図形描画と発光表現を中心に構成
- 遠景ビル、電柱、コンビニ看板、ガードレール、郵便受けを反復モチーフにする
- 地区ごとにパレットを切り替え、同じプロップでも印象を変える
- 雨天時は反射ラインと粒子を足して、夜気の密度を上げる

## 置き換えやすい要素

- `src/game/rendering/districtRenderer.ts`
- `src/game/rendering/figures.ts`

ここを差し替えれば、将来イラスト背景やスプライトに移行しやすい。
