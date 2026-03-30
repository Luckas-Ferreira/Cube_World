import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type NpcState =
  | 'resting'
  | 'working'
  | 'socializing'
  | 'moving'
  | 'eating'
  | 'reading'
  | 'exercising'
  | 'watching_tv'
  | 'cooking'
  | 'playing';

export interface Npc {
  id: string;
  name: string;
  emoji: string;
  happiness: number;
  energy: number;
  social: number;
  hunger: number;
  state: NpcState;
  homeFloor: number;
  homeBuildingId: string;
  currentFloor: number;
  currentBuildingId: string;
  mood: string;
  stateTimer: number;
}

export type RoomLayout = 'standard' | 'studio' | 'gamer' | 'bookworm' | 'chef' | 'minimalist' | 'luxury';

export interface CubeRoom {
  id: string;
  floor: number;
  buildingId: string;
  energyLevel: number;
  lightColor: string;
  wallColor: string;
  floorColor: string;
  layout: RoomLayout;
  hasTv: boolean;
  hasBookshelf: boolean;
  hasKitchen: boolean;
  hasPlant: boolean;
  hasPoster: boolean;
  npc: Npc;
  visitors: Npc[];
}

export interface Building {
  id: string;
  name: string;
  rooms: CubeRoom[];
  position: number;
}

export interface GameEvent {
  time: string;
  message: string;
  type: 'system' | 'social' | 'move' | 'mood' | 'alert' | 'activity';
}

const BUILDING_NAMES = [
  'Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta', 'Eta', 'Theta',
  'Iota', 'Kappa', 'Lambda', 'Omega', 'Sigma', 'Nova', 'Orion', 'Vega',
  'Pulsar', 'Nebula', 'Quasar', 'Cosmos',
];

const NPC_NAMES = [
  'Luna', 'Sol', 'Kai', 'Nova', 'Leo', 'Iris', 'Ash', 'Sage',
  'Zuri', 'Orion', 'Pax', 'Ivy', 'Finn', 'Nyx', 'Rio', 'Bloom',
  'Ember', 'Atlas', 'Cleo', 'Rune', 'Celeste', 'Felix', 'Jade', 'Storm',
  'Aurora', 'Phoenix', 'Lyra', 'Cosmo', 'Mika', 'Sora', 'Taro', 'Yuki',
];

const NPC_EMOJIS = [
  '😊', '😎', '🤓', '🧑‍💻', '👩‍🎨', '🧑‍🔬', '👩‍🚀', '🧑‍🍳',
  '🥷', '🧙', '🧑‍🎤', '🦸', '🧑‍✈️', '👻', '🤖', '🎃',
  '🐱', '🐶', '🦊', '🐼', '🐨', '🦁', '🐸', '🦉',
  '🧝', '🧛', '🧜', '🧞', '🧟', '🦹', '🧑‍🏫', '🧑‍⚕️',
];

const SOCIAL_EMOJIS = ['💬', '❤️', '🎵', '⚡', '✨', '🤝', '🎉', '💡', '🌟', '🫶', '🍕', '☕', '🎮', '📖', '🏋️'];

const ACTIVITY_MESSAGES: Record<string, string[]> = {
  eating: [
    'está fazendo um lanche 🍕',
    'está almoçando 🍽️',
    'está tomando café ☕',
    'está saboreando uma refeição 🥗',
  ],
  reading: [
    'está lendo um livro 📚',
    'está lendo notícias 📰',
    'está estudando 📖',
    'está lendo um mangá 📕',
  ],
  exercising: [
    'está se exercitando 🏋️',
    'está fazendo yoga 🧘',
    'está alongando 🤸',
    'está fazendo flexões 💪',
  ],
  watching_tv: [
    'está assistindo TV 📺',
    'está vendo um filme 🎬',
    'está maratonando série 🍿',
    'está assistindo ao noticiário 📡',
  ],
  cooking: [
    'está cozinhando 👨‍🍳',
    'está preparando um bolo 🎂',
    'está fazendo sopa 🍲',
    'está experimentando receita nova 🧑‍🍳',
  ],
  playing: [
    'está jogando videogame 🎮',
    'está jogando cartas 🃏',
    'está tocando violão 🎸',
    'está brincando com um pet 🐾',
  ],
  working: [
    'está trabalhando no computador 💻',
    'está em reunião online 📹',
    'está programando 🖥️',
    'está fazendo planilhas 📊',
  ],
};

const VISIT_MESSAGES = [
  'foi visitar {host} para conversar 💬',
  'passou na casa de {host} para um café ☕',
  'foi jogar videogame com {host} 🎮',
  'foi assistir filme com {host} 🍿',
  'levou um bolo para {host} 🎂',
  'foi estudar junto com {host} 📚',
  'convidou {host} para um jogo de cartas 🃏',
  'foi tocar música com {host} 🎵',
];

const MOODS: Record<string, { emoji: string; label: string }> = {
  ecstatic: { emoji: '🤩', label: 'Extasiado' },
  happy: { emoji: '😊', label: 'Feliz' },
  neutral: { emoji: '😐', label: 'Neutro' },
  tired: { emoji: '😴', label: 'Cansado' },
  lonely: { emoji: '😢', label: 'Solitário' },
  angry: { emoji: '😤', label: 'Irritado' },
  hungry: { emoji: '🤤', label: 'Com Fome' },
  energetic: { emoji: '⚡', label: 'Energético' },
};

@Injectable({ providedIn: 'root' })
export class BuildingService {
  private _buildings = new BehaviorSubject<Building[]>([]);
  private _activeBuildingId = new BehaviorSubject<string | null>(null);
  private _events = new BehaviorSubject<GameEvent[]>([
    { time: '00:00', message: 'Bem-vindo ao Cube World! Crie seu primeiro prédio.', type: 'system' },
  ]);
  private _selectedNpc = new BehaviorSubject<Npc | null>(null);

  readonly buildings$ = this._buildings.asObservable();
  readonly activeBuildingId$ = this._activeBuildingId.asObservable();
  readonly events$ = this._events.asObservable();
  readonly selectedNpc$ = this._selectedNpc.asObservable();

  private npcNameIndex = 0;
  private buildingNameIndex = 0;
  private aiTimer: ReturnType<typeof setInterval> | null = null;
  private activityEventCooldown = 0;

  constructor() {
    this.startAILoop();
  }

  get buildings(): Building[] {
    return this._buildings.value;
  }

  get activeBuilding(): Building | null {
    const id = this._activeBuildingId.value;
    return this._buildings.value.find((b) => b.id === id) || null;
  }

  get totalBuildings(): number {
    return this._buildings.value.length;
  }

  get totalFloors(): number {
    return this._buildings.value.reduce((acc, b) => acc + b.rooms.length, 0);
  }

  get totalNpcs(): number {
    return this.totalFloors;
  }

  get averageHappiness(): number {
    const allRooms = this._buildings.value.flatMap((b) => b.rooms);
    if (allRooms.length === 0) return 0;
    const sum = allRooms.reduce((acc, r) => acc + r.npc.happiness, 0);
    return Math.round(sum / allRooms.length);
  }

  get totalEnergy(): number {
    return this._buildings.value.flatMap((b) => b.rooms).reduce((acc, r) => acc + r.energyLevel, 0);
  }

  selectNpc(npc: Npc | null): void {
    this._selectedNpc.next(npc);
  }

  setActiveBuilding(id: string): void {
    this._activeBuildingId.next(id);
  }

  addBuilding(timeDisplay: string): Building {
    const nameIdx = this.buildingNameIndex % BUILDING_NAMES.length;
    const name = `Edifício ${BUILDING_NAMES[nameIdx]}`;
    this.buildingNameIndex++;

    const building: Building = {
      id: `bld-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      rooms: [],
      position: this._buildings.value.length,
    };

    this._buildings.next([...this._buildings.value, building]);
    this._activeBuildingId.next(building.id);
    this.addEvent(timeDisplay, `🏗️ ${name} foi fundado!`, 'system');

    // Auto-add first floor
    this.addRoom(building.id, timeDisplay);

    return building;
  }

  addRoom(buildingId: string, timeDisplay: string): CubeRoom | null {
    const buildings = [...this._buildings.value];
    const building = buildings.find((b) => b.id === buildingId);
    if (!building) return null;

    const floor = building.rooms.length + 1;
    const npc = this.createNpc(floor, buildingId);
    const layout = this.randomLayout();
    const { wallColor, floorColor } = this.randomRoomColors();
    const room: CubeRoom = {
      id: `room-${buildingId}-${floor}-${Date.now()}`,
      floor,
      buildingId,
      energyLevel: 70 + Math.random() * 30,
      lightColor: this.randomLightColor(),
      wallColor,
      floorColor,
      layout,
      hasTv: layout === 'gamer' || layout === 'luxury' || Math.random() > 0.4,
      hasBookshelf: layout === 'bookworm' || layout === 'standard' || Math.random() > 0.5,
      hasKitchen: layout === 'chef' || layout === 'standard' || layout === 'luxury' || Math.random() > 0.5,
      hasPlant: Math.random() > 0.4,
      hasPoster: Math.random() > 0.5,
      npc,
      visitors: [],
    };

    building.rooms = [...building.rooms, room];
    this._buildings.next(buildings);
    this.addEvent(timeDisplay, `🏠 ${building.name} — Andar ${floor}: ${npc.emoji} ${npc.name} se mudou.`, 'system');
    return room;
  }

  addRoomToActive(timeDisplay: string): CubeRoom | null {
    const id = this._activeBuildingId.value;
    if (!id) return null;
    return this.addRoom(id, timeDisplay);
  }

  moveNpcUp(npc: Npc, timeDisplay: string): boolean {
    return this.moveNpc(npc, npc.currentFloor + 1, npc.currentBuildingId, timeDisplay);
  }

  moveNpcDown(npc: Npc, timeDisplay: string): boolean {
    return this.moveNpc(npc, npc.currentFloor - 1, npc.currentBuildingId, timeDisplay);
  }

  moveNpc(npc: Npc, targetFloor: number, targetBuildingId: string, timeDisplay: string): boolean {
    const buildings = [...this._buildings.value];
    const sourceBuilding = buildings.find((b) => b.id === npc.currentBuildingId);
    const targetBuilding = buildings.find((b) => b.id === targetBuildingId);
    if (!sourceBuilding || !targetBuilding) return false;
    if (targetFloor < 1 || targetFloor > targetBuilding.rooms.length) return false;

    const sourceRoom = sourceBuilding.rooms.find((r) => r.floor === npc.currentFloor);
    const targetRoom = targetBuilding.rooms.find((r) => r.floor === targetFloor);
    if (!sourceRoom || !targetRoom) return false;

    // Remove from visitors of source (if visiting)
    if (npc.currentFloor !== npc.homeFloor || npc.currentBuildingId !== npc.homeBuildingId) {
      sourceRoom.visitors = sourceRoom.visitors.filter((v) => v.id !== npc.id);
    }

    const previousFloor = npc.currentFloor;
    const previousBuildingId = npc.currentBuildingId;
    npc.currentFloor = targetFloor;
    npc.currentBuildingId = targetBuildingId;
    npc.state = 'moving';
    npc.stateTimer = 3;

    // Add as visitor to target (if not home)
    if (targetFloor !== npc.homeFloor || targetBuildingId !== npc.homeBuildingId) {
      targetRoom.visitors = [...targetRoom.visitors.filter((v) => v.id !== npc.id), npc];
    }

    // Update npc reference in home room
    const homeBuilding = buildings.find((b) => b.id === npc.homeBuildingId);
    const homeRoom = homeBuilding?.rooms.find((r) => r.floor === npc.homeFloor);
    if (homeRoom) {
      homeRoom.npc = { ...npc };
    }

    this._buildings.next(buildings);

    const crossBuilding = previousBuildingId !== targetBuildingId;
    const dirEmoji = targetFloor > previousFloor ? '⬆️ subiu' : '⬇️ desceu';
    const moveMsg = crossBuilding
      ? `${npc.emoji} ${npc.name} foi para ${targetBuilding.name}, andar ${targetFloor}.`
      : `${npc.emoji} ${npc.name} ${dirEmoji} para o andar ${targetFloor}.`;

    this.addEvent(timeDisplay, moveMsg, 'move');

    // Trigger interaction if visiting someone
    if (targetFloor !== npc.homeFloor || targetBuildingId !== npc.homeBuildingId) {
      setTimeout(() => this.triggerVisitInteraction(npc, targetRoom, timeDisplay), 500);
    }

    return true;
  }

  clearEvents(): void {
    this._events.next([]);
  }

  addEvent(time: string, message: string, type: GameEvent['type']): void {
    const events = [{ time, message, type }, ...this._events.value].slice(0, 80);
    this._events.next(events);
  }

  getInteractionEmoji(): string {
    return SOCIAL_EMOJIS[Math.floor(Math.random() * SOCIAL_EMOJIS.length)];
  }

  getMoodInfo(mood: string): { emoji: string; label: string } {
    return MOODS[mood] || MOODS['neutral'];
  }

  getStateLabel(state: NpcState): string {
    const labels: Record<NpcState, string> = {
      resting: 'Descansando',
      working: 'Trabalhando',
      socializing: 'Socializando',
      moving: 'Em Movimento',
      eating: 'Comendo',
      reading: 'Lendo',
      exercising: 'Exercitando',
      watching_tv: 'Assistindo TV',
      cooking: 'Cozinhando',
      playing: 'Jogando',
    };
    return labels[state] || state;
  }

  getStateEmoji(state: NpcState): string {
    const emojis: Record<NpcState, string> = {
      resting: '😴',
      working: '💼',
      socializing: '💬',
      moving: '🚶',
      eating: '🍽️',
      reading: '📖',
      exercising: '🏋️',
      watching_tv: '📺',
      cooking: '👨‍🍳',
      playing: '🎮',
    };
    return emojis[state] || '❓';
  }

  private triggerVisitInteraction(visitor: Npc, room: CubeRoom, timeDisplay: string): void {
    const host = room.npc;
    const emoji = this.getInteractionEmoji();

    visitor.happiness = Math.min(100, visitor.happiness + 10);
    visitor.social = Math.min(100, visitor.social + 18);
    visitor.state = 'socializing';
    visitor.stateTimer = 25;

    host.happiness = Math.min(100, host.happiness + 7);
    host.social = Math.min(100, host.social + 12);
    host.state = 'socializing';
    host.stateTimer = 25;

    this.updateMoods([visitor, host]);
    this._buildings.next([...this._buildings.value]);

    const visitMsg = VISIT_MESSAGES[Math.floor(Math.random() * VISIT_MESSAGES.length)]
      .replace('{host}', host.name);

    this.addEvent(
      timeDisplay,
      `${emoji} ${visitor.name} ${visitMsg}`,
      'social'
    );
  }

  private createNpc(floor: number, buildingId: string): Npc {
    const nameIdx = this.npcNameIndex % NPC_NAMES.length;
    const name = NPC_NAMES[nameIdx];
    const emoji = NPC_EMOJIS[nameIdx];
    this.npcNameIndex++;

    const npc: Npc = {
      id: `npc-${buildingId}-${floor}-${Date.now()}`,
      name,
      emoji,
      happiness: 60 + Math.random() * 30,
      energy: 70 + Math.random() * 30,
      social: 40 + Math.random() * 30,
      hunger: 60 + Math.random() * 30,
      state: 'resting',
      homeFloor: floor,
      homeBuildingId: buildingId,
      currentFloor: floor,
      currentBuildingId: buildingId,
      mood: 'happy',
      stateTimer: 10 + Math.floor(Math.random() * 20),
    };

    this.updateMood(npc);
    return npc;
  }

  private startAILoop(): void {
    this.aiTimer = setInterval(() => this.aiTick(), 100);
  }

  private aiTick(): void {
    const buildings = this._buildings.value;
    if (buildings.length === 0) return;

    let changed = false;
    if (this.activityEventCooldown > 0) this.activityEventCooldown--;

    for (const building of buildings) {
      for (const room of building.rooms) {
        const npc = room.npc;

        // Decay stats
        npc.energy = Math.max(0, npc.energy - 0.04);
        npc.social = Math.max(0, npc.social - 0.035);
        npc.happiness = Math.max(0, npc.happiness - 0.01);
        npc.hunger = Math.max(0, npc.hunger - 0.05);

        // Room energy fluctuation
        room.energyLevel = Math.max(20, Math.min(100, room.energyLevel + (Math.random() - 0.5) * 0.5));

        // State timer
        if (npc.stateTimer > 0) {
          npc.stateTimer--;
          continue;
        }

        changed = true;

        // Priority needs
        if (npc.energy < 20) {
          // Exhausted — go home and rest
          if (npc.currentFloor !== npc.homeFloor || npc.currentBuildingId !== npc.homeBuildingId) {
            this.aiReturnHome(npc, buildings);
          }
          npc.state = 'resting';
          npc.stateTimer = 30 + Math.floor(Math.random() * 20);
          npc.energy = Math.min(100, npc.energy + 25);
        } else if (npc.hunger < 20) {
          // Hungry — go home and eat/cook
          if (npc.currentFloor !== npc.homeFloor || npc.currentBuildingId !== npc.homeBuildingId) {
            this.aiReturnHome(npc, buildings);
          }
          const cookOrEat = Math.random() > 0.5;
          npc.state = cookOrEat ? 'cooking' : 'eating';
          npc.stateTimer = 10 + Math.floor(Math.random() * 10);
          npc.hunger = Math.min(100, npc.hunger + 30);
          npc.energy = Math.min(100, npc.energy + 5);
          npc.happiness = Math.min(100, npc.happiness + 3);
        } else if (npc.social < 25 && this.totalFloors > 1) {
          // Lonely — go visit someone
          npc.state = 'socializing';
          npc.stateTimer = 25;
          if (npc.currentFloor === npc.homeFloor && npc.currentBuildingId === npc.homeBuildingId) {
            // Try to visit someone
            if (building.rooms.length > 1 && Math.random() > 0.3) {
              this.aiMoveToNeighbor(npc, building);
            } else if (this._buildings.value.length > 1) {
              this.aiVisitOtherBuilding(npc, building);
            }
          }
        } else if (npc.currentFloor !== npc.homeFloor || npc.currentBuildingId !== npc.homeBuildingId) {
          // Away from home — maybe stay socializing or go back
          const stayChance = Math.random();
          if (stayChance < 0.4) {
            // Stay and socialize more
            npc.state = 'socializing';
            npc.stateTimer = 15 + Math.floor(Math.random() * 15);
            npc.social = Math.min(100, npc.social + 8);
            npc.happiness = Math.min(100, npc.happiness + 3);
          } else {
            // Go back home
            this.aiReturnHome(npc, buildings);
          }
        } else {
          // At home — pick a varied activity
          this.aiPickHomeActivity(npc, building);
        }

        this.updateMood(npc);
      }
    }

    if (changed) {
      const selected = this._selectedNpc.value;
      if (selected) {
        for (const b of buildings) {
          const freshNpc = b.rooms.find((r) => r.npc.id === selected.id)?.npc;
          if (freshNpc) { this._selectedNpc.next({ ...freshNpc }); break; }
        }
      }
    }

    this._buildings.next([...buildings]);
  }

  private aiPickHomeActivity(npc: Npc, building: Building): void {
    const roll = Math.random();

    if (roll < 0.12) {
      npc.state = 'working';
      npc.stateTimer = 20 + Math.floor(Math.random() * 30);
      npc.energy = Math.max(0, npc.energy - 5);
      npc.happiness = Math.min(100, npc.happiness + 2);
      this.maybeLogActivity(npc, 'working');
    } else if (roll < 0.20) {
      npc.state = 'eating';
      npc.stateTimer = 8 + Math.floor(Math.random() * 10);
      npc.hunger = Math.min(100, npc.hunger + 25);
      npc.energy = Math.min(100, npc.energy + 5);
      npc.happiness = Math.min(100, npc.happiness + 3);
      this.maybeLogActivity(npc, 'eating');
    } else if (roll < 0.28) {
      npc.state = 'reading';
      npc.stateTimer = 15 + Math.floor(Math.random() * 20);
      npc.happiness = Math.min(100, npc.happiness + 4);
      this.maybeLogActivity(npc, 'reading');
    } else if (roll < 0.36) {
      npc.state = 'exercising';
      npc.stateTimer = 10 + Math.floor(Math.random() * 15);
      npc.energy = Math.max(0, npc.energy - 8);
      npc.happiness = Math.min(100, npc.happiness + 6);
      npc.social = Math.min(100, npc.social + 2);
      this.maybeLogActivity(npc, 'exercising');
    } else if (roll < 0.44) {
      npc.state = 'watching_tv';
      npc.stateTimer = 18 + Math.floor(Math.random() * 25);
      npc.energy = Math.min(100, npc.energy + 3);
      npc.happiness = Math.min(100, npc.happiness + 2);
      this.maybeLogActivity(npc, 'watching_tv');
    } else if (roll < 0.50) {
      npc.state = 'cooking';
      npc.stateTimer = 8 + Math.floor(Math.random() * 12);
      npc.hunger = Math.min(100, npc.hunger + 20);
      npc.happiness = Math.min(100, npc.happiness + 4);
      this.maybeLogActivity(npc, 'cooking');
    } else if (roll < 0.58) {
      npc.state = 'playing';
      npc.stateTimer = 15 + Math.floor(Math.random() * 20);
      npc.happiness = Math.min(100, npc.happiness + 7);
      npc.energy = Math.max(0, npc.energy - 3);
      this.maybeLogActivity(npc, 'playing');
    } else if (roll < 0.74 && building.rooms.length > 1) {
      // Visit neighbor in same building
      this.aiMoveToNeighbor(npc, building);
    } else if (roll < 0.84 && this._buildings.value.length > 1) {
      // Visit someone in another building
      this.aiVisitOtherBuilding(npc, building);
    } else {
      npc.state = 'resting';
      npc.stateTimer = 12 + Math.floor(Math.random() * 15);
      npc.energy = Math.min(100, npc.energy + 12);
    }
  }

  private maybeLogActivity(npc: Npc, activity: string): void {
    if (this.activityEventCooldown > 0) return;
    const messages = ACTIVITY_MESSAGES[activity];
    if (!messages) return;
    const msg = messages[Math.floor(Math.random() * messages.length)];
    this.addEvent('', `${npc.emoji} ${npc.name} ${msg}`, 'activity');
    this.activityEventCooldown = 15; // Don't spam
  }

  private aiMoveToNeighbor(npc: Npc, building: Building): void {
    const maxFloor = building.rooms.length;
    let targetFloor: number;

    if (npc.currentFloor === 1) {
      targetFloor = 2;
    } else if (npc.currentFloor === maxFloor) {
      targetFloor = maxFloor - 1;
    } else {
      targetFloor = Math.random() > 0.5 ? npc.currentFloor + 1 : npc.currentFloor - 1;
    }

    const sourceRoom = building.rooms.find((r) => r.floor === npc.currentFloor);
    const targetRoom = building.rooms.find((r) => r.floor === targetFloor);

    if (sourceRoom && targetRoom) {
      if (npc.currentFloor !== npc.homeFloor || npc.currentBuildingId !== npc.homeBuildingId) {
        sourceRoom.visitors = sourceRoom.visitors.filter((v) => v.id !== npc.id);
      }

      npc.currentFloor = targetFloor;
      npc.state = 'moving';
      npc.stateTimer = 4;

      if (targetFloor !== npc.homeFloor || npc.currentBuildingId !== npc.homeBuildingId) {
        targetRoom.visitors = [...targetRoom.visitors.filter((v) => v.id !== npc.id), npc];

        const host = targetRoom.npc;
        npc.social = Math.min(100, npc.social + 12);
        npc.happiness = Math.min(100, npc.happiness + 5);
        host.social = Math.min(100, host.social + 8);
        host.happiness = Math.min(100, host.happiness + 3);
        host.state = 'socializing';
        host.stateTimer = 18;

        // Log the visit
        const visitMsg = VISIT_MESSAGES[Math.floor(Math.random() * VISIT_MESSAGES.length)]
          .replace('{host}', host.name);
        if (this.activityEventCooldown <= 0) {
          this.addEvent('', `${npc.emoji} ${npc.name} ${visitMsg}`, 'social');
          this.activityEventCooldown = 10;
        }
      }
    }
  }

  private aiVisitOtherBuilding(npc: Npc, currentBuilding: Building): void {
    const otherBuildings = this._buildings.value.filter(
      (b) => b.id !== currentBuilding.id && b.rooms.length > 0
    );
    if (otherBuildings.length === 0) return;

    const targetBuilding = otherBuildings[Math.floor(Math.random() * otherBuildings.length)];
    const targetFloor = 1 + Math.floor(Math.random() * targetBuilding.rooms.length);
    const targetRoom = targetBuilding.rooms.find((r) => r.floor === targetFloor);

    if (!targetRoom) return;

    // Remove from current visitors
    const sourceRoom = currentBuilding.rooms.find((r) => r.floor === npc.currentFloor);
    if (sourceRoom && (npc.currentFloor !== npc.homeFloor || npc.currentBuildingId !== npc.homeBuildingId)) {
      sourceRoom.visitors = sourceRoom.visitors.filter((v) => v.id !== npc.id);
    }

    npc.currentFloor = targetFloor;
    npc.currentBuildingId = targetBuilding.id;
    npc.state = 'moving';
    npc.stateTimer = 6;

    // Add as visitor
    targetRoom.visitors = [...targetRoom.visitors.filter((v) => v.id !== npc.id), npc];

    const host = targetRoom.npc;
    npc.social = Math.min(100, npc.social + 15);
    npc.happiness = Math.min(100, npc.happiness + 5);
    host.social = Math.min(100, host.social + 10);
    host.happiness = Math.min(100, host.happiness + 4);
    host.state = 'socializing';
    host.stateTimer = 20;

    // Update home room reference
    const homeBuilding = this._buildings.value.find((b) => b.id === npc.homeBuildingId);
    const homeRoom = homeBuilding?.rooms.find((r) => r.floor === npc.homeFloor);
    if (homeRoom) {
      homeRoom.npc = { ...npc };
    }

    if (this.activityEventCooldown <= 0) {
      this.addEvent(
        '',
        `🏢 ${npc.emoji} ${npc.name} saiu de ${currentBuilding.name} e foi visitar ${host.name} no ${targetBuilding.name}!`,
        'social'
      );
      this.activityEventCooldown = 8;
    }
  }

  private aiReturnHome(npc: Npc, buildings: Building[]): void {
    // Remove from current room visitors
    const currentBuilding = buildings.find((b) => b.id === npc.currentBuildingId);
    if (currentBuilding) {
      const currentRoom = currentBuilding.rooms.find((r) => r.floor === npc.currentFloor);
      if (currentRoom && (npc.currentFloor !== npc.homeFloor || npc.currentBuildingId !== npc.homeBuildingId)) {
        currentRoom.visitors = currentRoom.visitors.filter((v) => v.id !== npc.id);
      }
    }
    npc.currentFloor = npc.homeFloor;
    npc.currentBuildingId = npc.homeBuildingId;
    npc.state = 'resting';
    npc.stateTimer = 8;
  }

  private updateMoods(npcs: Npc[]): void {
    npcs.forEach((npc) => this.updateMood(npc));
  }

  private updateMood(npc: Npc): void {
    const avg = (npc.happiness + npc.energy + npc.social) / 3;
    if (avg > 80) npc.mood = 'ecstatic';
    else if (npc.energy > 85 && npc.happiness > 70) npc.mood = 'energetic';
    else if (avg > 60) npc.mood = 'happy';
    else if (avg > 40) npc.mood = 'neutral';
    else if (npc.hunger < 20) npc.mood = 'hungry';
    else if (npc.energy < 20) npc.mood = 'tired';
    else if (npc.social < 20) npc.mood = 'lonely';
    else npc.mood = 'angry';
  }

  private randomLightColor(): string {
    const colors = ['#6366f1', '#a78bfa', '#2dd4bf', '#38bdf8', '#f59e0b', '#f43f5e', '#22c55e', '#ec4899'];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  private randomLayout(): RoomLayout {
    const layouts: RoomLayout[] = ['standard', 'studio', 'gamer', 'bookworm', 'chef', 'minimalist', 'luxury'];
    return layouts[Math.floor(Math.random() * layouts.length)];
  }

  private randomRoomColors(): { wallColor: string; floorColor: string } {
    const wallColors = [
      { wall: '#e8ddd0', floor: '#b8956a' }, // cream / wood
      { wall: '#dce8e0', floor: '#8a9e8f' }, // sage green / grey wood
      { wall: '#e0d8e8', floor: '#a08a7a' }, // lavender / walnut
      { wall: '#e8e0d0', floor: '#c4a882' }, // warm beige / oak
      { wall: '#d8e4e8', floor: '#7a8e9e' }, // sky blue / dark wood
      { wall: '#e8d8d4', floor: '#b0907a' }, // pink beige / cherry
      { wall: '#e0e0d0', floor: '#9a956a' }, // olive / bamboo
      { wall: '#e4dce8', floor: '#8a7a6a' }, // lilac / dark walnut
    ];
    const choice = wallColors[Math.floor(Math.random() * wallColors.length)];
    return { wallColor: choice.wall, floorColor: choice.floor };
  }

  ngOnDestroy(): void {
    if (this.aiTimer) clearInterval(this.aiTimer);
  }
}
