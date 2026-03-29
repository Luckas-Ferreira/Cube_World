import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type NpcState = 'resting' | 'working' | 'socializing' | 'moving';

export interface Npc {
  id: string;
  name: string;
  emoji: string;
  happiness: number;
  energy: number;
  social: number;
  state: NpcState;
  homeFloor: number;
  homeBuildingId: string;
  currentFloor: number;
  currentBuildingId: string;
  mood: string;
  stateTimer: number;
}

export interface CubeRoom {
  id: string;
  floor: number;
  buildingId: string;
  energyLevel: number;
  lightColor: string;
  npc: Npc;
  visitors: Npc[];
}

export interface Building {
  id: string;
  name: string;
  rooms: CubeRoom[];
  position: number; // horizontal position index
}

export interface GameEvent {
  time: string;
  message: string;
  type: 'system' | 'social' | 'move' | 'mood' | 'alert';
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

const SOCIAL_EMOJIS = ['💬', '❤️', '🎵', '⚡', '✨', '🤝', '🎉', '💡', '🌟', '🫶'];

const MOODS: Record<string, { emoji: string; label: string }> = {
  ecstatic: { emoji: '🤩', label: 'Extasiado' },
  happy: { emoji: '😊', label: 'Feliz' },
  neutral: { emoji: '😐', label: 'Neutro' },
  tired: { emoji: '😴', label: 'Cansado' },
  lonely: { emoji: '😢', label: 'Solitário' },
  angry: { emoji: '😤', label: 'Irritado' },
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
    const room: CubeRoom = {
      id: `room-${buildingId}-${floor}-${Date.now()}`,
      floor,
      buildingId,
      energyLevel: 70 + Math.random() * 30,
      lightColor: this.randomLightColor(),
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
    this.addEvent(
      timeDisplay,
      `${npc.emoji} ${npc.name} ${targetFloor > previousFloor ? '⬆️ subiu' : '⬇️ desceu'} para o andar ${targetFloor}.`,
      'move'
    );

    // Trigger interaction if visiting someone
    if (targetFloor !== npc.homeFloor || targetBuildingId !== npc.homeBuildingId) {
      setTimeout(() => this.triggerInteraction(npc, targetRoom, timeDisplay), 500);
    }

    return true;
  }

  clearEvents(): void {
    this._events.next([]);
  }

  addEvent(time: string, message: string, type: GameEvent['type']): void {
    const events = [{ time, message, type }, ...this._events.value].slice(0, 50);
    this._events.next(events);
  }

  getInteractionEmoji(): string {
    return SOCIAL_EMOJIS[Math.floor(Math.random() * SOCIAL_EMOJIS.length)];
  }

  getMoodInfo(mood: string): { emoji: string; label: string } {
    return MOODS[mood] || MOODS['neutral'];
  }

  private triggerInteraction(visitor: Npc, room: CubeRoom, timeDisplay: string): void {
    const host = room.npc;
    const emoji = this.getInteractionEmoji();

    visitor.happiness = Math.min(100, visitor.happiness + 8);
    visitor.social = Math.min(100, visitor.social + 15);
    visitor.state = 'socializing';
    visitor.stateTimer = 20;

    host.happiness = Math.min(100, host.happiness + 5);
    host.social = Math.min(100, host.social + 10);
    host.state = 'socializing';
    host.stateTimer = 20;

    this.updateMoods([visitor, host]);
    this._buildings.next([...this._buildings.value]);

    this.addEvent(
      timeDisplay,
      `${emoji} ${visitor.name} e ${host.name} estão interagindo!`,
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

    for (const building of buildings) {
      for (const room of building.rooms) {
        const npc = room.npc;

        // Decay stats
        npc.energy = Math.max(0, npc.energy - 0.04);
        npc.social = Math.max(0, npc.social - 0.03);
        npc.happiness = Math.max(0, npc.happiness - 0.01);

        // Room energy fluctuation
        room.energyLevel = Math.max(20, Math.min(100, room.energyLevel + (Math.random() - 0.5) * 0.5));

        // State timer
        if (npc.stateTimer > 0) {
          npc.stateTimer--;
          continue;
        }

        changed = true;

        if (npc.energy < 25) {
          // Need rest — go home if away
          if (npc.currentFloor !== npc.homeFloor || npc.currentBuildingId !== npc.homeBuildingId) {
            this.aiReturnHome(npc, buildings);
          }
          npc.state = 'resting';
          npc.stateTimer = 30 + Math.floor(Math.random() * 20);
          npc.energy = Math.min(100, npc.energy + 20);
        } else if (npc.social < 30 && building.rooms.length > 1) {
          // Try to socialize
          npc.state = 'socializing';
          npc.stateTimer = 25;
          if (npc.currentFloor === npc.homeFloor && npc.currentBuildingId === npc.homeBuildingId) {
            this.aiMoveToNeighbor(npc, building);
          }
        } else if (npc.currentFloor !== npc.homeFloor || npc.currentBuildingId !== npc.homeBuildingId) {
          // Go back home
          this.aiReturnHome(npc, buildings);
        } else {
          // Pick random activity at home
          const roll = Math.random();
          if (roll < 0.4) {
            npc.state = 'working';
            npc.stateTimer = 20 + Math.floor(Math.random() * 30);
            npc.energy = Math.max(0, npc.energy - 5);
            npc.happiness = Math.min(100, npc.happiness + 2);
          } else if (roll < 0.65 && building.rooms.length > 1) {
            this.aiMoveToNeighbor(npc, building);
          } else {
            npc.state = 'resting';
            npc.stateTimer = 15 + Math.floor(Math.random() * 15);
            npc.energy = Math.min(100, npc.energy + 10);
          }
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
      npc.stateTimer = 5;

      if (targetFloor !== npc.homeFloor || npc.currentBuildingId !== npc.homeBuildingId) {
        targetRoom.visitors = [...targetRoom.visitors.filter((v) => v.id !== npc.id), npc];

        const host = targetRoom.npc;
        npc.social = Math.min(100, npc.social + 10);
        npc.happiness = Math.min(100, npc.happiness + 3);
        host.social = Math.min(100, host.social + 5);
        host.happiness = Math.min(100, host.happiness + 2);
        host.state = 'socializing';
        host.stateTimer = 15;
      }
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
    npc.stateTimer = 10;
  }

  private updateMoods(npcs: Npc[]): void {
    npcs.forEach((npc) => this.updateMood(npc));
  }

  private updateMood(npc: Npc): void {
    const avg = (npc.happiness + npc.energy + npc.social) / 3;
    if (avg > 80) npc.mood = 'ecstatic';
    else if (avg > 60) npc.mood = 'happy';
    else if (avg > 40) npc.mood = 'neutral';
    else if (npc.energy < 20) npc.mood = 'tired';
    else if (npc.social < 20) npc.mood = 'lonely';
    else npc.mood = 'angry';
  }

  private randomLightColor(): string {
    const colors = ['#6366f1', '#a78bfa', '#2dd4bf', '#38bdf8', '#f59e0b', '#f43f5e'];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  ngOnDestroy(): void {
    if (this.aiTimer) clearInterval(this.aiTimer);
  }
}
