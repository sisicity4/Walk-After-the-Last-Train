import type { EventDefinition, RunState, WeatherState } from '../types';

import { getDistrictNode } from './districts';

export const EVENTS: EventDefinition[] = [
  {
    id: 'station_board',
    kind: 'inspect',
    label: '発車案内',
    prompt: '発車案内を見返す',
    districtIds: ['station_gate_plaza'],
    memoTags: ['発車案内を見返した'],
    dialogue: ['最終の表示だけ、もう暗くなっている。'],
  },
  {
    id: 'salaryman_follow',
    kind: 'inspect',
    label: '急いだ会社員',
    prompt: '会社員の背中を見る',
    districtIds: ['station_gate_plaza'],
    memoTags: ['まだ間に合うと言う人を見た'],
    dialogue: ['「まだ間に合う」', '何に、とは言わなかった。'],
    choices: [
      {
        id: 'follow-salaryman',
        label: '少しだけあとを追う',
        driftDelta: 1,
        memoTags: ['会社員を追った'],
        followNpcId: 'salaryman',
        narration: ['改札を背にしたまま、同じ背中が少し先にいる。'],
      },
      {
        id: 'leave-salaryman',
        label: 'そのまま歩く',
        urgencyDelta: 1,
        narration: ['帰るだけだ、と言い聞かせる。'],
      },
    ],
  },
  {
    id: 'bus_stop_wait',
    kind: 'inspect',
    label: '終わらないバス停',
    prompt: 'バス停を見る',
    districtIds: ['terminal_taxi_edge'],
    memoTags: ['来ないバス停を見た'],
    dialogue: ['「次、って書いてあるうちは待てるから」'],
  },
  {
    id: 'dry_umbrella_follow',
    kind: 'inspect',
    label: '傘の人',
    prompt: '傘の人を見る',
    districtIds: ['terminal_taxi_edge', 'residential_slope'],
    memoTags: ['乾いた夜の傘'],
    dialogue: ['地面は乾いているのに、傘だけが閉じない。'],
    choices: [
      {
        id: 'follow-umbrella',
        label: '傘の先を追う',
        driftDelta: 1,
        warmthDelta: 1,
        memoTags: ['傘の人を追った'],
        followNpcId: 'umbrella',
        narration: ['少し先で、同じ傘がまた角を曲がる。'],
      },
      {
        id: 'leave-umbrella',
        label: '見送る',
        urgencyDelta: 1,
        narration: ['濡れていないのは自分だけかもしれない。'],
      },
    ],
  },
  {
    id: 'konbini_shop',
    kind: 'shop',
    label: 'コンビニ',
    prompt: 'コンビニの明かりに寄る',
    districtIds: ['konbini_corner'],
    memoTags: ['コンビニに寄った'],
    dialogue: ['自動ドアの音だけが、外よりはっきりしている。'],
    choices: [
      {
        id: 'buy-hot-drink',
        label: '温かい缶コーヒーを買う',
        boughtItem: 'hot_drink',
        warmthDelta: 2,
        driftDelta: 1,
        memoTags: ['温かいものを買った'],
        narration: ['缶の熱が、まだ現実の形をしている。'],
      },
      {
        id: 'buy-sweet-bread',
        label: '甘いパンを買う',
        boughtItem: 'sweet_bread',
        warmthDelta: 1,
        memoTags: ['甘いパンを買った'],
        narration: ['袋の甘い匂いが、夜道だけ少しやわらかくする。'],
      },
      {
        id: 'buy-nothing',
        label: '何も買わない',
        urgencyDelta: 1,
        narration: ['明るさだけ借りて、外へ戻る。'],
      },
    ],
  },
  {
    id: 'student_follow',
    kind: 'inspect',
    label: '限定品を探す学生',
    prompt: '学生の独り言を聞く',
    districtIds: ['konbini_corner'],
    memoTags: ['同じ限定品を探す人を見た'],
    dialogue: ['「このへんなら、まだあると思ったのに」'],
    choices: [
      {
        id: 'follow-student',
        label: '次の棚の話を聞く',
        driftDelta: 1,
        memoTags: ['学生の探し物が気になった'],
        narration: ['棚の話なのに、次の角の話みたいに聞こえた。'],
      },
      {
        id: 'leave-student',
        label: 'そのまま出る',
        urgencyDelta: 1,
        narration: ['欲しいものがある顔だけ覚えて、通り過ぎる。'],
      },
    ],
  },
  {
    id: 'awning_wait',
    kind: 'shelter',
    label: '軒先',
    prompt: '軒先で足を止める',
    districtIds: ['shutter_arcade'],
    weather: ['light_rain'],
    lingerMs: 3600,
    warmthImpact: 1,
    memoTags: ['軒先で雨を見た'],
    dialogue: ['雨は強くない。けれど、少しだけ立ち止まる理由にはなる。'],
    choices: [
      {
        id: 'wait-awning',
        label: '少しだけ雨宿りする',
        warmthDelta: 1,
        memoTags: ['雨宿りした'],
        narration: ['屋根に当たる音で、時間の伸び方が変わる。'],
      },
      {
        id: 'walk-rain',
        label: 'そのまま歩く',
        urgencyDelta: 1,
        narration: ['濡れるほどでもないのに、夜だけが少し重い。'],
      },
    ],
  },
  {
    id: 'busker_listen',
    kind: 'listen',
    label: '路上ライブ',
    prompt: '路上ライブに耳を向ける',
    districtIds: ['shutter_arcade', 'river_walk'],
    lingerMs: 6500,
    memoTags: ['路上ライブを聴いた'],
    dialogue: ['同じフレーズなのに、前に聴いた場所と湿度が違う。'],
    choices: [
      {
        id: 'listen-busker',
        label: '最後まで聴く',
        warmthDelta: 2,
        driftDelta: 1,
        memoTags: ['演奏を追った'],
        narration: ['曲の終わりだけが、もう少し先の道を知っている。'],
      },
      {
        id: 'leave-busker',
        label: '途中で離れる',
        urgencyDelta: 1,
        narration: ['背中を向けても、フレーズだけはついてくる。'],
      },
    ],
  },
  {
    id: 'repeat_sign',
    kind: 'inspect',
    label: '見覚えのある看板',
    prompt: '白い看板を確かめる',
    districtIds: ['river_walk', 'bridge_underpass'],
    minDrift: 1,
    memoTags: ['同じ看板を見た'],
    dialogue: ['橋を渡ったはずなのに、さっきの白さがまた立っている。'],
    choices: [
      {
        id: 'inspect-repeat-sign',
        label: '近くで見る',
        driftDelta: 1,
        memoTags: ['看板を確かめた'],
        narration: ['住所だけが、少し前のままだった。'],
      },
      {
        id: 'ignore-repeat-sign',
        label: '見ないことにする',
        urgencyDelta: 1,
        narration: ['見ないと決めても、視界の端では光り続ける。'],
      },
    ],
  },
  {
    id: 'river_notice',
    kind: 'inspect',
    label: '川面',
    prompt: '川面を見る',
    districtIds: ['river_walk'],
    memoTags: ['川の長さが気になった'],
    dialogue: ['水だけが、地図より正直そうに流れている。'],
  },
  {
    id: 'runner_follow',
    kind: 'inspect',
    label: '逆走するランナー',
    prompt: 'ランナーを見る',
    districtIds: ['bridge_underpass'],
    memoTags: ['逆走するランナーを見た'],
    dialogue: ['橋の下なのに、風上へ向かって走っていく。'],
    choices: [
      {
        id: 'follow-runner',
        label: 'しばらく目で追う',
        driftDelta: 1,
        memoTags: ['ランナーを追った'],
        followNpcId: 'runner',
        narration: ['追いつかない距離だけ、きれいに保たれている。'],
      },
      {
        id: 'leave-runner',
        label: '自分の足で進む',
        urgencyDelta: 1,
        narration: ['橋の影は、足音の数だけ深くなる。'],
      },
    ],
  },
  {
    id: 'home_hint',
    kind: 'inspect',
    label: 'ポケットの振動',
    prompt: 'ポケットに触れる',
    districtIds: ['residential_slope', 'apartment_approach'],
    memoTags: ['家のことを思い出した'],
    dialogue: ['通知は開かなくても、待たせているものの輪郭だけは伝わる。'],
  },
  {
    id: 'mailbox_pause',
    kind: 'inspect',
    label: '郵便受け',
    prompt: '郵便受けの列を見る',
    districtIds: ['apartment_approach'],
    memoTags: ['郵便受けの前で止まった'],
    dialogue: ['この並びだけ、ちゃんと家へ戻るための形をしている。'],
  },
  {
    id: 'home_door',
    kind: 'home',
    label: '玄関のドア',
    prompt: 'ドアに手をかける',
    districtIds: ['home_entry'],
    memoTags: ['帰宅した'],
    dialogue: ['中には、少しだけ遅れてはいけないものがある。'],
  },
];

export const EVENT_BY_ID = new Map(EVENTS.map((event) => [event.id, event]));

export function getEvent(eventId: string): EventDefinition {
  const event = EVENT_BY_ID.get(eventId);
  if (!event) {
    throw new Error(`未知のイベントです: ${eventId}`);
  }

  return event;
}

export function eventMatchesState(eventId: string, state: RunState): boolean {
  const event = getEvent(eventId);
  const district = getDistrictNode(state.currentNodeId);

  if (event.districtIds && !event.districtIds.includes(state.currentNodeId)) {
    return false;
  }

  if (event.districtTypes && !event.districtTypes.includes(district.type)) {
    return false;
  }

  if (event.weather && !event.weather.includes(state.weather)) {
    return false;
  }

  if (event.minDrift !== undefined && state.drift < event.minDrift) {
    return false;
  }

  if (event.requiresBusker && !state.heardBusker) {
    return false;
  }

  return true;
}

export function getEventsForNode(nodeId: string, weather: WeatherState, state: RunState): EventDefinition[] {
  const district = getDistrictNode(nodeId);
  return district.eventPool
    .map((eventId) => getEvent(eventId))
    .filter((event) => {
      if (event.weather && !event.weather.includes(weather)) {
        return false;
      }
      if (event.minDrift !== undefined && state.drift < event.minDrift) {
        return false;
      }
      if (event.districtIds && !event.districtIds.includes(nodeId)) {
        return false;
      }
      return true;
    });
}
