import Phaser from 'phaser';

import {
  GAME_HEIGHT,
  GAME_WIDTH,
  INTERACTION_RADIUS,
  LISTEN_DURATION_MS,
  PLAYER_BASE_SPEED,
  PLAYER_FAST_SPEED,
  SHELTER_DURATION_MS,
  TRANSITION_MS,
} from '../config';
import { LOCATION_SUBTITLES } from '../data/dialogue';
import { getDistrictNode } from '../data/districts';
import { getEvent, getEventsForNode } from '../data/events';
import { getNpc, getNpcPlacements } from '../data/npcs';
import { getAutoTransition, getResolvedChoices, HOME_NODE_ID, START_NODE_ID } from '../data/routes';
import { setActiveRunScene, setRuntimeMode } from '../runtimeDebug';
import { renderDistrict } from '../rendering/districtRenderer';
import { createFigure, createPlayerFigure, getLaneScale } from '../rendering/figures';
import { audioManager } from '../systems/audio';
import { raiseDrift, resolveChoiceDestination } from '../systems/drift';
import { getNearbyInteraction } from '../systems/interaction';
import { generateNightMemo } from '../systems/memo';
import { createRunState, markNpcEncounter, moveToNode } from '../systems/runState';
import { loadProgress, pushMemo, saveProgress } from '../systems/save';
import { getWeatherLabel } from '../systems/weather';
import type {
  EventChoice,
  InteractionPoint,
  NpcDefinition,
  PersistentProgress,
  RunState,
  SettingsState,
} from '../types';

import type { UIScene } from './UIScene';

interface EventPlacement {
  nodeId: string;
  x: number;
  lane: number;
}

interface LiveNpc {
  definition: NpcDefinition;
  container: Phaser.GameObjects.Container;
  placementX: number;
  lane: number;
  phaseOffset: number;
  seen: boolean;
  interaction?: InteractionPoint;
}

const EVENT_PLACEMENTS: Record<string, EventPlacement[]> = {
  station_board: [{ nodeId: 'station_gate_plaza', x: 1200, lane: 1 }],
  salaryman_follow: [{ nodeId: 'station_gate_plaza', x: 1760, lane: 1 }],
  bus_stop_wait: [{ nodeId: 'terminal_taxi_edge', x: 2050, lane: 1 }],
  dry_umbrella_follow: [
    { nodeId: 'terminal_taxi_edge', x: 4050, lane: 2 },
    { nodeId: 'residential_slope', x: 2820, lane: 1 },
  ],
  konbini_shop: [{ nodeId: 'konbini_corner', x: 2380, lane: 1 }],
  student_follow: [{ nodeId: 'konbini_corner', x: 2460, lane: 1 }],
  awning_wait: [{ nodeId: 'shutter_arcade', x: 2320, lane: 1 }],
  busker_listen: [
    { nodeId: 'shutter_arcade', x: 4210, lane: 1 },
    { nodeId: 'river_walk', x: 4700, lane: 1 },
  ],
  repeat_sign: [
    { nodeId: 'river_walk', x: 6420, lane: 0 },
    { nodeId: 'bridge_underpass', x: 2620, lane: 0 },
  ],
  river_notice: [{ nodeId: 'river_walk', x: 5660, lane: 0 }],
  runner_follow: [{ nodeId: 'bridge_underpass', x: 4540, lane: 0 }],
  home_hint: [
    { nodeId: 'residential_slope', x: 5300, lane: 1 },
    { nodeId: 'apartment_approach', x: 2840, lane: 1 },
  ],
  mailbox_pause: [{ nodeId: 'apartment_approach', x: 1960, lane: 1 }],
  home_door: [{ nodeId: 'home_entry', x: 2800, lane: 1 }],
};

const AMBIENT_INTERACTION_NPCS = new Set(['clerk', 'cyclist', 'bus_waiter']);

function cloneSettings(settings: SettingsState): SettingsState {
  return {
    textSpeed: settings.textSpeed,
    volumes: { ...settings.volumes },
  };
}

export class RunScene extends Phaser.Scene {
  private progress!: PersistentProgress;
  private settings!: SettingsState;
  private state!: RunState;
  private ui!: UIScene;
  private currentNode = getDistrictNode(START_NODE_ID);
  private player!: Phaser.GameObjects.Container;
  private playerX = 320;
  private playerLane = 1;
  private targetPlayerY = 0;
  private laneYs: number[] = [];
  private laneSwitchXs: number[] = [];
  private exitX = 0;
  private worldObjects: Phaser.GameObjects.GameObject[] = [];
  private interactions: InteractionPoint[] = [];
  private currentNearby: InteractionPoint | null = null;
  private liveNpcs: LiveNpc[] = [];
  private elapsedMs = 0;
  private footstepTimer = 0;
  private debugSpeedMultiplier = 1;
  private inputLocked = false;
  private interactionCooldownUntil = 0;
  private pauseMenuOpen = false;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;
  private keyW!: Phaser.Input.Keyboard.Key;
  private keyS!: Phaser.Input.Keyboard.Key;
  private keyE!: Phaser.Input.Keyboard.Key;
  private keySpace!: Phaser.Input.Keyboard.Key;
  private keyEnter!: Phaser.Input.Keyboard.Key;
  private keyShift!: Phaser.Input.Keyboard.Key;
  private keyEsc!: Phaser.Input.Keyboard.Key;
  private keyF!: Phaser.Input.Keyboard.Key;

  constructor() {
    super('RunScene');
  }

  private resetRuntimeState(): void {
    this.currentNode = getDistrictNode(START_NODE_ID);
    this.playerX = 320;
    this.playerLane = 1;
    this.targetPlayerY = 0;
    this.laneYs = [];
    this.laneSwitchXs = [];
    this.exitX = 0;
    this.worldObjects = [];
    this.interactions = [];
    this.currentNearby = null;
    this.liveNpcs = [];
    this.elapsedMs = 0;
    this.footstepTimer = 0;
    this.debugSpeedMultiplier = 1;
    this.inputLocked = false;
    this.interactionCooldownUntil = 0;
    this.pauseMenuOpen = false;
  }

  create(): void {
    this.resetRuntimeState();
    this.progress = loadProgress();
    this.settings = cloneSettings(this.progress.settings);
    this.state = createRunState(this.progress);
    const params = new URLSearchParams(window.location.search);
    const debugSpeed = Number(params.get('debugspeed') ?? '1');
    this.debugSpeedMultiplier = Number.isFinite(debugSpeed) && debugSpeed > 0 ? debugSpeed : 1;
    this.currentNode = getDistrictNode(this.state.currentNodeId);
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.keyA = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyD = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.keyW = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.keyS = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    this.keyE = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.keySpace = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.keyEnter = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    this.keyShift = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    this.keyEsc = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    this.keyF = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.F);

    if (!this.scene.isActive('UIScene')) {
      this.scene.launch('UIScene');
    }
    this.ui = this.scene.get('UIScene') as UIScene;
    this.ui.setSettings(this.settings);

    this.player = createPlayerFigure(this, this.playerX, GAME_HEIGHT - 130);
    this.player.setDepth(25);

    this.buildNode(this.state.currentNodeId, true);
    this.cameras.main.setBounds(0, 0, this.currentNode.width, GAME_HEIGHT);
    this.cameras.main.fadeIn(250, 0, 0, 0);

    setActiveRunScene(this);
    setRuntimeMode('run');
    void audioManager.unlock(this.settings);
    audioManager.applySettings(this.settings);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      setActiveRunScene(null);
    });
  }

  private clearNode(): void {
    this.worldObjects.forEach((object) => object.destroy());
    this.worldObjects = [];
    this.liveNpcs.forEach((npc) => npc.container.destroy());
    this.liveNpcs = [];
    this.interactions = [];
  }

  private buildNode(nodeId: string, initial = false): void {
    this.clearNode();
    this.currentNode = getDistrictNode(nodeId);
    this.state.currentNodeId = nodeId;

    const rendered = renderDistrict(this, this.currentNode, this.state.weather, this.state);
    this.worldObjects = rendered.worldObjects;
    this.laneYs = rendered.laneYs;
    this.laneSwitchXs = rendered.laneSwitchXs;
    this.exitX = rendered.exitX;
    this.playerLane = Math.min(this.playerLane, this.laneYs.length - 1);
    this.playerX = initial ? rendered.spawnX : rendered.spawnX + 20;
    this.targetPlayerY = this.laneYs[this.playerLane];
    this.player.setPosition(this.playerX, this.targetPlayerY);
    this.player.setScale(getLaneScale(this.playerLane, this.laneYs.length));
    this.cameras.main.setBounds(0, 0, this.currentNode.width, GAME_HEIGHT);
    this.cameras.main.scrollX = Phaser.Math.Clamp(this.playerX - 420, 0, Math.max(0, this.currentNode.width - GAME_WIDTH));

    this.spawnNpcs();
    this.buildEventInteractions();
    this.buildExitInteraction();
    this.ui.showLocation(this.currentNode.displayName, LOCATION_SUBTITLES[this.currentNode.id] ?? '');
    this.refreshStatusText();
    this.refreshAudioTheme();
  }

  private spawnNpcs(): void {
    const placements = getNpcPlacements(this.currentNode.id, this.state.weather, this.state);
    placements.forEach((placement, index) => {
      const definition = getNpc(placement.npcId);
      const container = createFigure(
        this,
        placement.x,
        this.laneYs[Math.min(placement.lane, this.laneYs.length - 1)],
        definition.color,
        definition.silhouette,
      );
      container.setDepth(8 + placement.lane);
      container.setScale(getLaneScale(placement.lane, this.laneYs.length));
      const liveNpc: LiveNpc = {
        definition,
        container,
        placementX: placement.x,
        lane: Math.min(placement.lane, this.laneYs.length - 1),
        phaseOffset: index * 0.9,
        seen: false,
      };

      if (AMBIENT_INTERACTION_NPCS.has(definition.id)) {
        liveNpc.interaction = {
          id: `npc:${definition.id}:${index}`,
          kind: 'npc',
          x: placement.x,
          lane: liveNpc.lane,
          radius: INTERACTION_RADIUS,
          prompt: `${definition.displayName}を見る`,
          label: definition.displayName,
          npcId: definition.id,
        };
        this.interactions.push(liveNpc.interaction);
      }

      this.liveNpcs.push(liveNpc);
    });
  }

  private buildEventInteractions(): void {
    const events = getEventsForNode(this.currentNode.id, this.state.weather, this.state);
    events.forEach((event) => {
      const placement = EVENT_PLACEMENTS[event.id]?.find((candidate) => candidate.nodeId === this.currentNode.id);
      if (!placement) {
        return;
      }

      this.interactions.push({
        id: `event:${event.id}`,
        kind: event.id === 'home_door' ? 'ending' : 'event',
        x: placement.x,
        lane: Math.min(placement.lane, this.laneYs.length - 1),
        radius: INTERACTION_RADIUS,
        prompt: `${event.prompt}  [E]`,
        label: event.label,
        eventId: event.id,
      });
    });
  }

  private buildExitInteraction(): void {
    if (this.currentNode.id === HOME_NODE_ID) {
      return;
    }
    const autoTransition = getAutoTransition(this.currentNode.id);
    const prompt =
      this.currentNode.exits.length > 0 ? '次の道を選ぶ  [E]' : autoTransition ? '先へ進む  [E]' : null;
    if (!prompt) {
      return;
    }

    this.interactions.push({
      id: `branch:${this.currentNode.id}`,
      kind: 'branch',
      x: this.exitX,
      lane: -1,
      radius: 120,
      prompt,
      label: '道の先',
    });
  }

  private refreshStatusText(): void {
    const boughtLabel =
      this.state.boughtItem === 'hot_drink'
        ? '缶コーヒー'
        : this.state.boughtItem === 'sweet_bread'
          ? '甘いパン'
          : 'なし';
    this.ui.setStatus(
      `${getWeatherLabel(this.state.weather)}\nドリフト ${this.state.drift}\nあたたかさ ${this.state.warmth}\n急ぎ ${this.state.urgency}\n買い物 ${boughtLabel}`,
    );
  }

  private refreshAudioTheme(): void {
    const nearBusker = this.liveNpcs.some(
      (npc) => npc.definition.id === 'busker' && Math.abs(npc.container.x - this.playerX) < 420,
    );
    audioManager.updateTheme({
      ambienceKey: this.currentNode.ambienceKey,
      drift: this.state.drift,
      weather: this.state.weather,
      heardBusker: this.state.heardBusker || nearBusker,
      nearHome: this.currentNode.type === 'residential' || this.currentNode.id === HOME_NODE_ID,
    });
  }

  private canChangeLane(direction: -1 | 1): boolean {
    const nextLane = this.playerLane + direction;
    if (nextLane < 0 || nextLane >= this.laneYs.length) {
      return false;
    }
    return this.laneSwitchXs.some((laneX) => Math.abs(laneX - this.playerX) < 160);
  }

  private handleMovement(delta: number): void {
    const moveLeft = this.cursors.left.isDown || this.keyA.isDown;
    const moveRight = this.cursors.right.isDown || this.keyD.isDown;
    const direction = moveLeft === moveRight ? 0 : moveLeft ? -1 : 1;
    const speed = (this.keyShift.isDown ? PLAYER_FAST_SPEED : PLAYER_BASE_SPEED) * this.debugSpeedMultiplier;

    if (direction !== 0) {
      this.playerX = Phaser.Math.Clamp(this.playerX + direction * speed * (delta / 1000), 180, this.currentNode.width - 180);
      this.footstepTimer += delta;
      if (this.footstepTimer >= (this.keyShift.isDown ? 180 : 260)) {
        audioManager.playFootstep(this.state.weather);
        this.footstepTimer = 0;
      }
    }

    if (Phaser.Input.Keyboard.JustDown(this.cursors.up) || Phaser.Input.Keyboard.JustDown(this.keyW)) {
      if (this.canChangeLane(-1)) {
        this.playerLane -= 1;
      }
    }
    if (Phaser.Input.Keyboard.JustDown(this.cursors.down) || Phaser.Input.Keyboard.JustDown(this.keyS)) {
      if (this.canChangeLane(1)) {
        this.playerLane += 1;
      }
    }

    this.targetPlayerY = this.laneYs[this.playerLane];
    this.player.y = Phaser.Math.Linear(this.player.y, this.targetPlayerY, 0.22);
    this.player.x = this.playerX;
    this.player.setScale(getLaneScale(this.playerLane, this.laneYs.length));
    this.player.setDepth(24 + this.playerLane);
    this.cameras.main.scrollX = Phaser.Math.Clamp(
      this.playerX - 420,
      0,
      Math.max(0, this.currentNode.width - GAME_WIDTH),
    );
  }

  private updateNpcs(time: number): void {
    this.liveNpcs.forEach((npc) => {
      const amplitude = npc.definition.behavior === 'runner' ? 240 : npc.definition.behavior === 'walker' ? 48 : 0;
      if (npc.definition.behavior === 'runner') {
        npc.container.x = npc.placementX + Math.sin(time / 520 + npc.phaseOffset) * amplitude - 40;
      } else if (npc.definition.behavior === 'walker') {
        npc.container.x = npc.placementX + Math.sin(time / 1200 + npc.phaseOffset) * amplitude;
      } else if (npc.definition.behavior === 'cyclist') {
        npc.container.x = npc.placementX + (((time / 7) + npc.phaseOffset * 140) % 520) - 260;
      } else {
        npc.container.x = npc.placementX;
      }

      npc.container.y = this.laneYs[npc.lane];
      npc.container.setScale(getLaneScale(npc.lane, this.laneYs.length));
      if (npc.interaction) {
        npc.interaction.x = npc.container.x;
      }

      if (!npc.seen && Math.abs(npc.container.x - this.playerX) < 260) {
        markNpcEncounter(this.state, npc.definition.id);
        npc.seen = true;
      }
    });
  }

  private refreshNearbyInteraction(): void {
    this.currentNearby = getNearbyInteraction(this.playerX, this.playerLane, this.interactions);
    this.ui.setPrompt(this.currentNearby?.prompt ?? null);
  }

  private async performTimedHold(label: string, durationMs: number): Promise<void> {
    const adjustedDurationMs = durationMs / this.debugSpeedMultiplier;
    return new Promise((resolve) => {
      let elapsed = 0;
      const timer = this.time.addEvent({
        delay: 60,
        loop: true,
        callback: () => {
          elapsed += 60;
          this.ui.setProgress(label, elapsed / adjustedDurationMs);
          if (elapsed >= adjustedDurationMs) {
            timer.destroy();
            this.ui.clearProgress();
            resolve();
          }
        },
      });
    });
  }

  private applyEventChoice(eventId: string, choice: EventChoice): void {
    this.state.warmth += choice.warmthDelta ?? 0;
    this.state.urgency += choice.urgencyDelta ?? 0;
    if (choice.boughtItem) {
      this.state.boughtItem = choice.boughtItem;
      this.state.visitedKonbini = true;
    }
    if (choice.followNpcId && !this.state.followedNpcIds.includes(choice.followNpcId)) {
      this.state.followedNpcIds.push(choice.followNpcId);
    }
    if (choice.memoTags) {
      choice.memoTags.forEach((tag) => {
        if (!this.state.memoTags.includes(tag)) {
          this.state.memoTags.push(tag);
        }
      });
    }
    if (choice.driftDelta) {
      raiseDrift(this.state, choice.driftDelta, eventId === 'repeat_sign' ? '道がずれた' : undefined);
    }
  }

  private async handleEventInteraction(eventId: string): Promise<void> {
    const event = getEvent(eventId);
    await this.ui.showDialogue(event.label, event.dialogue);

    if (event.kind === 'home') {
      await this.finishRun();
      return;
    }

    if (event.driftImpact) {
      raiseDrift(this.state, event.driftImpact);
    }
    this.state.warmth += event.warmthImpact ?? 0;
    this.state.urgency += event.urgencyImpact ?? 0;
    event.memoTags.forEach((tag) => {
      if (!this.state.memoTags.includes(tag)) {
        this.state.memoTags.push(tag);
      }
    });

    let chosen: EventChoice | undefined;
    if (event.choices && event.choices.length > 0) {
      const choiceId = await this.ui.openChoice(
        event.label,
        'どうする？',
        event.choices.map((choice) => ({ id: choice.id, label: choice.label })),
      );
      chosen = event.choices.find((choice) => choice.id === choiceId);
    }

    if (!chosen) {
      this.refreshStatusText();
      return;
    }

    if (
      event.id === 'busker_listen' &&
      chosen.id === 'listen-busker'
    ) {
      await this.performTimedHold('曲が終わるまで立ち止まる', LISTEN_DURATION_MS);
      this.state.heardBusker = true;
      this.state.listenedToBusker = true;
    }

    if (event.id === 'awning_wait' && chosen.id === 'wait-awning') {
      await this.performTimedHold('雨の音を聞く', SHELTER_DURATION_MS);
    }

    this.applyEventChoice(event.id, chosen);

    if (chosen.narration) {
      await this.ui.showDialogue('夜道', chosen.narration);
    }

    if (event.id === 'konbini_shop') {
      audioManager.playDoorChime();
    } else {
      audioManager.playConfirm();
    }

    this.refreshStatusText();
    this.refreshAudioTheme();
  }

  private async handleAmbientNpc(npcId: string): Promise<void> {
    const npc = getNpc(npcId);
    markNpcEncounter(this.state, npcId);
    await this.ui.showDialogue(npc.displayName, npc.dialogue);
    if (this.state.repeatedNpcIds.includes(npcId) && !this.state.memoTags.includes('同じ人に会った')) {
      this.state.memoTags.push('同じ人に会った');
    }
    this.refreshStatusText();
  }

  private async handleBranch(): Promise<void> {
    if (this.currentNode.exits.length > 0) {
      const resolvedChoices = getResolvedChoices(this.currentNode.id, this.state);
      const choiceId = await this.ui.openChoice(
        '次の道',
        '足を向ける先を決める',
        resolvedChoices.map((choice) => ({ id: choice.id, label: choice.label })),
      );
      const selected = resolvedChoices.find((choice) => choice.id === choiceId);
      if (!selected) {
        return;
      }

      this.state.urgency += selected.urgencyDelta ?? 0;
      const destination = resolveChoiceDestination(selected, this.state);
      if (selected.to !== destination && !this.state.memoTags.includes('道のつながりがずれた')) {
        this.state.memoTags.push('道のつながりがずれた');
      }
      moveToNode(this.state, destination);
      await this.transitionTo(destination);
      return;
    }

    const nextNode = getAutoTransition(this.currentNode.id);
    if (nextNode) {
      moveToNode(this.state, nextNode);
      await this.transitionTo(nextNode);
    }
  }

  private async transitionTo(nodeId: string): Promise<void> {
    await new Promise<void>((resolve) => {
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => resolve());
      this.cameras.main.fadeOut(TRANSITION_MS, 0, 0, 0);
    });
    this.buildNode(nodeId);
    this.cameras.main.fadeIn(TRANSITION_MS, 0, 0, 0);
  }

  private async finishRun(): Promise<void> {
    const memo = generateNightMemo({
      weather: this.state.weather,
      drift: this.state.drift,
      warmth: this.state.warmth,
      urgency: this.state.urgency,
      boughtItem: this.state.boughtItem,
      heardBusker: this.state.heardBusker,
      repeatedNpcIds: this.state.repeatedNpcIds,
      routeHistory: this.state.routeHistory,
      memoTags: this.state.memoTags,
      encounteredNpcIds: this.state.encounteredNpcIds,
      seed: this.state.seed,
    });
    this.progress.settings = this.settings;
    this.progress = pushMemo(this.progress, memo, this.state.encounteredNpcIds);
    saveProgress(this.progress);
    setActiveRunScene(null);
    this.scene.stop('UIScene');
    this.scene.start('MemoScene', { memo });
  }

  private async interact(): Promise<void> {
    if (!this.currentNearby || this.inputLocked) {
      return;
    }

    this.inputLocked = true;
    this.ui.setPrompt(null);
    try {
      if (this.currentNearby.kind === 'event' || this.currentNearby.kind === 'ending') {
        await this.handleEventInteraction(this.currentNearby.eventId!);
      } else if (this.currentNearby.kind === 'branch') {
        await this.handleBranch();
      } else if (this.currentNearby.kind === 'npc') {
        await this.handleAmbientNpc(this.currentNearby.npcId!);
      }
    } catch (error) {
      console.error('interaction failed', error);
    } finally {
      this.inputLocked = false;
      this.interactionCooldownUntil = this.time.now + 180;
      if (this.sys.isActive()) {
        this.refreshNearbyInteraction();
      }
    }
  }

  private async openPauseMenu(): Promise<void> {
    this.pauseMenuOpen = true;
    setRuntimeMode('paused');
    audioManager.setPaused(true);
    let choice: 'resume' | 'restart' | 'title' = 'resume';
    try {
      choice = await this.ui.openPauseMenu(this.settings, (settings) => {
        this.settings = cloneSettings(settings);
        this.ui.setSettings(this.settings);
        this.progress.settings = this.settings;
        saveProgress(this.progress);
        audioManager.applySettings(this.settings);
      });
    } catch (error) {
      console.error('pause menu failed', error);
    } finally {
      audioManager.setPaused(false);
    }
    if (choice === 'restart') {
      this.scene.stop('UIScene');
      this.scene.restart();
      return;
    }
    if (choice === 'title') {
      this.scene.stop('UIScene');
      this.scene.start('TitleScene');
      return;
    }
    this.pauseMenuOpen = false;
    this.interactionCooldownUntil = this.time.now + 180;
    setRuntimeMode('run');
  }

  debugAdvance(ms: number): void {
    const steps = Math.max(1, Math.round(ms / (1000 / 60)));
    for (let step = 0; step < steps; step += 1) {
      this.update(this.elapsedMs, 1000 / 60);
    }
  }

  renderToText(): string {
    const visibleNpcIds = this.liveNpcs
      .filter(
        (npc) =>
          npc.container.x >= this.cameras.main.scrollX - 120 &&
          npc.container.x <= this.cameras.main.scrollX + GAME_WIDTH + 120,
      )
      .map((npc) => npc.definition.id);

    return JSON.stringify({
      coordinateSystem: 'xは右に増加、laneは0が奥側。画面はプレイヤー追従。',
      mode: this.pauseMenuOpen ? 'paused' : 'run',
      districtId: this.currentNode.id,
      player: {
        x: Math.round(this.playerX),
        lane: this.playerLane,
        y: Math.round(this.player.y),
      },
      nearbyInteractables: this.interactions
        .filter((interaction) => Math.abs(interaction.x - this.playerX) < 320)
        .map((interaction) => ({
          id: interaction.id,
          label: interaction.label,
          prompt: interaction.prompt,
        })),
      visibleNpcIds,
      weather: this.state.weather,
      drift: this.state.drift,
      routeChoices: this.currentNode.exits.map((choice) => choice.label),
      currentPrompt: this.ui.getCurrentPromptText(),
    });
  }

  update(time: number, delta: number): void {
    this.elapsedMs = time + delta;
    if (Phaser.Input.Keyboard.JustDown(this.keyF)) {
      if (this.scale.isFullscreen) {
        this.scale.stopFullscreen();
      } else {
        void this.scale.startFullscreen();
      }
    }

    if (this.pauseMenuOpen) {
      return;
    }

    if (Phaser.Input.Keyboard.JustDown(this.keyEsc) && !this.inputLocked) {
      void this.openPauseMenu();
      return;
    }

    this.updateNpcs(time);

    if (!this.inputLocked) {
      this.handleMovement(delta);
      this.refreshNearbyInteraction();
      const canInteractNow = this.time.now >= this.interactionCooldownUntil;
      if (
        canInteractNow &&
        (Phaser.Input.Keyboard.JustDown(this.keyE) ||
          Phaser.Input.Keyboard.JustDown(this.keySpace) ||
          Phaser.Input.Keyboard.JustDown(this.keyEnter))
      ) {
        void this.interact();
      }
    }

    this.refreshAudioTheme();
  }
}
