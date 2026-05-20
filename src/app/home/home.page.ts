import { Component, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { TimeService, GameTime } from '../services/time.service';
import { BuildingService, Building, Npc, GameEvent } from '../services/building.service';
import { CityViewportComponent } from '../components/city-viewport/city-viewport.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, CityViewportComponent],
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
})
export class HomePage implements OnDestroy {
  private subs: Subscription[] = [];

  // Time
  gameTime: GameTime;
  displayTime = 'Dia 1 — 08:00';
  isNight = false;
  phase: GameTime['phase'] = 'day';
  speedLabel = '1x';

  // Building
  buildings: Building[] = [];
  activeBuildingId: string | null = null;
  events: GameEvent[] = [];
  selectedNpc: Npc | null = null;

  // UI
  showNpcPanel = false;

  constructor(
    private timeService: TimeService,
    private buildingService: BuildingService,
  ) {
    this.gameTime = this.timeService.currentTime;

    this.subs.push(
      this.timeService.time$.subscribe((t) => {
        this.gameTime = t;
        this.isNight = t.isNight;
        this.phase = t.phase;
      }),
      this.timeService.displayTime$.subscribe((d) => (this.displayTime = d)),
      this.buildingService.buildings$.subscribe((b) => (this.buildings = b)),
      this.buildingService.activeBuildingId$.subscribe((id) => (this.activeBuildingId = id)),
      this.buildingService.events$.subscribe((e) => (this.events = e)),
      this.buildingService.selectedNpc$.subscribe((n) => {
        this.selectedNpc = n;
        this.showNpcPanel = !!n;
      }),
    );
  }

  // Stats
  get totalBuildings(): number { return this.buildingService.totalBuildings; }
  get totalFloors(): number { return this.buildingService.totalFloors; }
  get npcCount(): number { return this.buildingService.totalNpcs; }
  get avgHappiness(): number { return this.buildingService.averageHappiness; }
  get totalEnergy(): number { return this.buildingService.totalEnergy; }
  get activeBuilding(): Building | null { return this.buildingService.activeBuilding; }

  get moodInfo(): { emoji: string; label: string } {
    if (!this.selectedNpc) return { emoji: '😐', label: 'Neutro' };
    return this.buildingService.getMoodInfo(this.selectedNpc.mood);
  }

  get stateLabel(): string {
    if (!this.selectedNpc) return '';
    return this.buildingService.getStateLabel(this.selectedNpc.state);
  }

  get stateEmoji(): string {
    if (!this.selectedNpc) return '';
    return this.buildingService.getStateEmoji(this.selectedNpc.state);
  }

  get skyGradient(): string {
    switch (this.phase) {
      case 'dawn':
        return 'linear-gradient(180deg, #fbbf24 0%, #f97316 20%, #87ceeb 60%, #e0f2fe 100%)';
      case 'day':
        return 'linear-gradient(180deg, #38bdf8 0%, #87ceeb 40%, #e0f2fe 100%)';
      case 'dusk':
        return 'linear-gradient(180deg, #1e1b4b 0%, #7c3aed 25%, #f97316 50%, #fbbf24 75%)';
      case 'night':
        return 'linear-gradient(180deg, #020617 0%, #0f172a 40%, #1e1b4b 100%)';
    }
  }

  // Actions
  addBuilding(): void {
    this.buildingService.addBuilding(this.displayTime);
  }

  addRoom(): void {
    this.buildingService.addRoomToActive(this.displayTime);
  }

  cycleSpeed(): void {
    const speed = this.timeService.cycleSpeed();
    this.speedLabel = `${speed}x`;
  }

  onCubeClicked(npc: Npc): void {
    this.buildingService.selectNpc(npc);
  }

  onBuildingSelected(id: string): void {
    this.buildingService.setActiveBuilding(id);
  }

  closePanel(): void {
    this.buildingService.selectNpc(null);
    this.showNpcPanel = false;
  }

  clearEvents(): void {
    this.buildingService.clearEvents();
  }

  moveNpcUp(): void {
    if (this.selectedNpc) {
      this.buildingService.moveNpcUp(this.selectedNpc, this.displayTime);
    }
  }

  moveNpcDown(): void {
    if (this.selectedNpc) {
      this.buildingService.moveNpcDown(this.selectedNpc, this.displayTime);
    }
  }

  trackEvent(index: number, _event: GameEvent): number {
    return index;
  }

  ngOnDestroy(): void {
    this.subs.forEach((s) => s.unsubscribe());
  }
}
