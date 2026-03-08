import type { MemoContext, NightMemo } from '../types';

import { MEMO_LINES } from '../data/memoFragments';
import { getWeatherIcon } from './weather';

function compactTags(tags: string[]): string[] {
  return tags.filter((tag, index) => tags.indexOf(tag) === index).slice(0, 3);
}

export function selectEndingKey(context: MemoContext): 'steam' | 'song' | 'river' {
  if (context.boughtItem === 'hot_drink' || context.warmth >= 3) {
    return 'steam';
  }
  if (context.heardBusker || context.drift >= 2) {
    return 'song';
  }
  return 'river';
}

export function generateNightMemo(context: MemoContext): NightMemo {
  const endingKey = selectEndingKey(context);
  const detailLine =
    context.drift >= 2
      ? MEMO_LINES.driftHigh[context.routeHistory.length % MEMO_LINES.driftHigh.length]
      : MEMO_LINES.driftLow[context.memoTags.length % MEMO_LINES.driftLow.length];

  const opening = MEMO_LINES.openings[context.routeHistory.length % MEMO_LINES.openings.length];
  const warmthLine =
    context.warmth > 1
      ? MEMO_LINES.warmth[context.warmth % MEMO_LINES.warmth.length]
      : detailLine;
  const ending = MEMO_LINES.endings[endingKey];

  return {
    title: ending[0],
    endingKey,
    lines: [opening, context.heardBusker || context.drift >= 2 ? detailLine : context.warmth > 1 ? warmthLine : ending[1]],
    tags: compactTags(context.memoTags),
    routeIcons: context.routeHistory.map((nodeId) => {
      if (nodeId.includes('station')) {
        return '駅';
      }
      if (nodeId.includes('konbini') || nodeId.includes('arcade')) {
        return '店';
      }
      if (nodeId.includes('river') || nodeId.includes('bridge')) {
        return '川';
      }
      if (nodeId.includes('home')) {
        return '玄';
      }
      return '住';
    }),
    weatherIcon: getWeatherIcon(context.weather),
    npcLabels: context.encounteredNpcIds.slice(0, 2),
    seedLabel: context.seed,
  };
}
