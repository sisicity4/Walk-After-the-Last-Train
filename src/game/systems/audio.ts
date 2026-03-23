import type * as ToneNS from 'tone';

import { AUDIO_THEMES } from '../data/audioThemes';
import type { SettingsState, WeatherState } from '../types';

type ToneModule = typeof ToneNS;

interface ThemeContext {
  ambienceKey: string;
  drift: number;
  weather: WeatherState;
  heardBusker: boolean;
  nearHome: boolean;
}

function toDecibels(value: number): number {
  return -36 + value * 36;
}

class AudioManager {
  private static readonly UI_MOVE_SAMPLE = '/assets/sfx/kenney-interface-sounds/ui-move.ogg';
  private static readonly UI_CONFIRM_SAMPLE = '/assets/sfx/kenney-interface-sounds/ui-confirm.ogg';
  private static readonly DOOR_CHIME_SAMPLE = '/assets/sfx/kenney-interface-sounds/door-chime.ogg';

  private tone: ToneModule | null = null;
  private ready = false;
  private started = false;
  private disposed = false;
  private themeContext: ThemeContext = {
    ambienceKey: 'station_hum',
    drift: 0,
    weather: 'dry',
    heardBusker: false,
    nearHome: false,
  };

  private transportLoops: ToneNS.Loop[] = [];
  private padSynth: ToneNS.PolySynth | null = null;
  private pulseSynth: ToneNS.MonoSynth | null = null;
  private sparkleSynth: ToneNS.Synth | null = null;
  private buskerSynth: ToneNS.PolySynth | null = null;
  private noiseSynth: ToneNS.NoiseSynth | null = null;
  private masterVolume: ToneNS.Volume | null = null;
  private musicVolume: ToneNS.Volume | null = null;
  private ambienceVolume: ToneNS.Volume | null = null;
  private sfxVolume: ToneNS.Volume | null = null;
  private padIndex = 0;
  private pulseIndex = 0;
  private ambienceIndex = 0;
  private currentSampleVolume = 0.6;
  private uiMoveSample: HTMLAudioElement | null = null;
  private uiConfirmSample: HTMLAudioElement | null = null;
  private doorChimeSample: HTMLAudioElement | null = null;

  async unlock(settings: SettingsState): Promise<void> {
    if (this.disposed) {
      return;
    }
    if (!this.tone) {
      this.tone = await import('tone');
    }

    await this.tone.start();

    if (!this.ready) {
      this.buildGraph();
    }

    this.primeSampleBank();
    this.applySettings(settings);

    if (!this.started && this.tone.Transport.state !== 'started') {
      this.tone.Transport.start();
      this.started = true;
    }
  }

  private buildGraph(): void {
    if (!this.tone || this.ready) {
      return;
    }

    const Tone = this.tone;
    this.masterVolume = new Tone.Volume(0).toDestination();
    this.musicVolume = new Tone.Volume(0).connect(this.masterVolume);
    this.ambienceVolume = new Tone.Volume(0).connect(this.masterVolume);
    this.sfxVolume = new Tone.Volume(0).connect(this.masterVolume);

    this.padSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.7, release: 2.8 },
    }).connect(this.musicVolume);
    this.pulseSynth = new Tone.MonoSynth({
      oscillator: { type: 'square' },
      filter: { Q: 1, type: 'lowpass', rolloff: -12 },
      envelope: { attack: 0.01, decay: 0.18, sustain: 0.1, release: 0.7 },
    }).connect(this.musicVolume);
    this.sparkleSynth = new Tone.Synth({
      oscillator: { type: 'sine' },
      envelope: { attack: 0.01, decay: 0.1, sustain: 0.1, release: 0.8 },
    }).connect(this.ambienceVolume);
    this.buskerSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'sawtooth6' },
      envelope: { attack: 0.02, decay: 0.25, sustain: 0.2, release: 1.4 },
    }).connect(this.musicVolume);
    this.noiseSynth = new Tone.NoiseSynth({
      noise: { type: 'pink' },
      envelope: { attack: 0.02, decay: 0.15, sustain: 0, release: 0.2 },
    }).connect(this.ambienceVolume);

    this.transportLoops = [
      new Tone.Loop((time) => this.triggerPad(time), '2n').start(0),
      new Tone.Loop((time) => this.triggerPulse(time), '4n').start('8n'),
      new Tone.Loop((time) => this.triggerAmbience(time), '1n').start('4n'),
      new Tone.Loop((time) => this.triggerBusker(time), '2n').start('2n'),
    ];

    Tone.Transport.bpm.value = 78;
    this.ready = true;
  }

  private primeSampleBank(): void {
    if (typeof Audio === 'undefined' || this.uiMoveSample) {
      return;
    }

    const createSample = (src: string): HTMLAudioElement => {
      const sample = new Audio(src);
      sample.preload = 'auto';
      sample.load();
      return sample;
    };

    this.uiMoveSample = createSample(AudioManager.UI_MOVE_SAMPLE);
    this.uiConfirmSample = createSample(AudioManager.UI_CONFIRM_SAMPLE);
    this.doorChimeSample = createSample(AudioManager.DOOR_CHIME_SAMPLE);
  }

  private playSample(sample: HTMLAudioElement | null, fallback: () => void, volumeMultiplier = 1): void {
    if (!sample || this.currentSampleVolume <= 0) {
      fallback();
      return;
    }

    const instance = sample.cloneNode() as HTMLAudioElement;
    instance.volume = Math.max(0, Math.min(1, this.currentSampleVolume * volumeMultiplier));
    void instance.play().catch(() => fallback());
  }

  private getActiveTheme() {
    return AUDIO_THEMES[this.themeContext.ambienceKey] ?? AUDIO_THEMES.station_hum;
  }

  private triggerPad(time: number): void {
    if (!this.padSynth || !this.tone) {
      return;
    }
    const theme = this.getActiveTheme();
    this.tone.Transport.bpm.rampTo(theme.bpm - this.themeContext.drift * 2, 1.2);
    const note = theme.padNotes[this.padIndex % theme.padNotes.length];
    this.padSynth.set({ detune: this.themeContext.drift * 5 });
    this.padSynth.triggerAttackRelease(note, '1m', time, this.themeContext.nearHome ? 0.2 : 0.35);
    this.padIndex += 1;
  }

  private triggerPulse(time: number): void {
    if (!this.pulseSynth || !this.noiseSynth) {
      return;
    }
    const theme = this.getActiveTheme();
    if (!this.themeContext.nearHome) {
      const note = theme.pulseNotes[this.pulseIndex % theme.pulseNotes.length];
      this.pulseSynth.triggerAttackRelease(note, '8n', time, 0.45);
    }
    if (this.themeContext.weather === 'light_rain') {
      this.noiseSynth.triggerAttackRelease('16n', time, 0.08);
    }
    this.pulseIndex += 1;
  }

  private triggerAmbience(time: number): void {
    if (!this.sparkleSynth) {
      return;
    }
    const theme = this.getActiveTheme();
    const note = theme.ambienceNotes[this.ambienceIndex % theme.ambienceNotes.length];
    this.sparkleSynth.triggerAttackRelease(note, '8n', time, 0.18);
    this.ambienceIndex += 1;
  }

  private triggerBusker(time: number): void {
    if (!this.buskerSynth || !this.themeContext.heardBusker) {
      return;
    }
    const theme = this.getActiveTheme();
    const notes = theme.buskerNotes.slice(0, 2);
    this.buskerSynth.triggerAttackRelease(notes, '4n', time, this.themeContext.nearHome ? 0.18 : 0.28);
  }

  applySettings(settings: SettingsState): void {
    if (!this.masterVolume || !this.musicVolume || !this.ambienceVolume || !this.sfxVolume) {
      this.currentSampleVolume = settings.volumes.master * settings.volumes.sfx;
      return;
    }
    this.masterVolume.volume.value = toDecibels(settings.volumes.master);
    this.musicVolume.volume.value = toDecibels(settings.volumes.music);
    this.ambienceVolume.volume.value = toDecibels(settings.volumes.ambience);
    this.sfxVolume.volume.value = toDecibels(settings.volumes.sfx);
    this.currentSampleVolume = settings.volumes.master * settings.volumes.sfx;
  }

  updateTheme(next: ThemeContext): void {
    this.themeContext = next;
  }

  playUiMove(): void {
    this.playSample(this.uiMoveSample, () => {
      this.sparkleSynth?.triggerAttackRelease('C5', '16n', undefined, 0.18);
    }, 0.65);
  }

  playConfirm(): void {
    this.playSample(this.uiConfirmSample, () => {
      this.buskerSynth?.triggerAttackRelease(['A4', 'C5'], '16n', undefined, 0.25);
    });
  }

  playDoorChime(): void {
    this.playSample(this.doorChimeSample, () => {
      this.buskerSynth?.triggerAttackRelease(['E5', 'A5'], '8n', undefined, 0.28);
    }, 0.9);
  }

  playFootstep(weather: WeatherState): void {
    if (weather === 'light_rain') {
      this.noiseSynth?.triggerAttackRelease('32n', undefined, 0.1);
      return;
    }
    this.sparkleSynth?.triggerAttackRelease('A4', '32n', undefined, 0.06);
  }

  setPaused(paused: boolean): void {
    if (!this.tone) {
      return;
    }
    this.tone.Destination.mute = paused;
  }

  dispose(): void {
    this.disposed = true;
    this.transportLoops.forEach((loop) => loop.dispose());
    this.transportLoops = [];
    this.padSynth?.dispose();
    this.pulseSynth?.dispose();
    this.sparkleSynth?.dispose();
    this.buskerSynth?.dispose();
    this.noiseSynth?.dispose();
    this.masterVolume?.dispose();
    this.musicVolume?.dispose();
    this.ambienceVolume?.dispose();
    this.sfxVolume?.dispose();
  }
}

export const audioManager = new AudioManager();
