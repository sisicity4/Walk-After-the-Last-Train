import type { WeatherState } from '../types';

import { hashSeed } from './random';

export function pickWeather(seed: string): WeatherState {
  return hashSeed(seed) % 4 === 0 ? 'light_rain' : 'dry';
}

export function getWeatherLabel(weather: WeatherState): string {
  return weather === 'light_rain' ? '小雨' : '乾いた夜';
}

export function getWeatherIcon(weather: WeatherState): string {
  return weather === 'light_rain' ? '雨' : '晴';
}
