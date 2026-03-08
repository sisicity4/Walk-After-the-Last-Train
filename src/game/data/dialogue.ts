export const TITLE_COPY = [
  '終電を逃した。',
  '帰るだけのはずだった。',
  'でも、今夜の道は少しだけつながり方を忘れている。',
] as const;

export const CONTROL_LINES = [
  '移動: A / D または ← / →',
  'レーン変更: W / S または ↑ / ↓',
  '調べる・決定: E / Space / Enter',
  'ポーズ: Esc',
  '全画面: F',
] as const;

export const INTERNAL_NOTES = {
  start: 'まだ明るいと思っていた名残だけが、駅前に残っている。',
  repeatedLandmark: '同じ白さが、違う場所で光っている。',
  homeHint: '急がないといけないものが、部屋の向こうにある気がする。',
} as const;

export const LOCATION_SUBTITLES: Record<string, string> = {
  station_gate_plaza: '終電の気配が消えた駅前',
  terminal_taxi_edge: 'タクシーが残る終端の車寄せ',
  konbini_corner: '白い光が滲む曲がり角のコンビニ',
  shutter_arcade: 'シャッター街の湿った屋根',
  river_walk: '長すぎる川沿い',
  bridge_underpass: '橋の影が続きすぎる場所',
  residential_slope: '自転車の多い住宅地の坂',
  apartment_approach: '明かりの薄い帰り道',
  home_entry: '玄関の前',
};
