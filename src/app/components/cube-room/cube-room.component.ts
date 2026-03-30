import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CubeRoom, Npc, NpcState, BuildingService } from '../../services/building.service';

@Component({
  selector: 'app-cube-room',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cube-room.component.html',
  styleUrls: ['./cube-room.component.scss'],
})
export class CubeRoomComponent implements OnChanges {
  @Input() room!: CubeRoom;
  @Input() isNight = false;
  @Input() phase: 'dawn' | 'day' | 'dusk' | 'night' = 'day';
  @Input() isSelected = false;
  @Input() detailLevel: 'interior' | 'exterior' = 'interior';
  @Output() cubeClicked = new EventEmitter<Npc>();

  interactionEmoji: string | null = null;
  showInteraction = false;

  constructor(private buildingService: BuildingService) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['room'] && !changes['room'].firstChange) {
      const prev = changes['room'].previousValue as CubeRoom | undefined;
      const curr = changes['room'].currentValue as CubeRoom;
      if (prev && curr.visitors.length > prev.visitors.length) {
        this.triggerInteractionBurst();
      }
    }
  }

  get stateLabel(): string {
    return this.buildingService.getStateLabel(this.room.npc.state);
  }

  get stateEmoji(): string {
    return this.buildingService.getStateEmoji(this.room.npc.state);
  }

  get stateDotClass(): string {
    return this.room.npc.state;
  }

  get happinessBarWidth(): string {
    return `${this.room.npc.happiness}%`;
  }

  get energyBarWidth(): string {
    return `${this.room.npc.energy}%`;
  }

  get socialBarWidth(): string {
    return `${this.room.npc.social}%`;
  }

  get hungerBarWidth(): string {
    return `${this.room.npc.hunger}%`;
  }

  get ledHappiness(): string {
    if (this.room.npc.happiness > 70) return 'on-green';
    if (this.room.npc.happiness > 40) return 'on-yellow';
    return 'on-red';
  }

  get ledEnergy(): string {
    if (this.room.npc.energy > 60) return 'on-blue';
    if (this.room.npc.energy > 30) return 'on-yellow';
    return 'on-red';
  }

  get ledSocial(): string {
    if (this.room.npc.social > 50) return 'on-purple';
    if (this.room.npc.social > 25) return 'on-yellow';
    return 'on-red';
  }

  get ledState(): string {
    switch (this.room.npc.state) {
      case 'working': return 'on-green';
      case 'resting': return 'on-blue';
      case 'socializing': return 'on-purple';
      case 'moving': return 'on-yellow';
      case 'eating':
      case 'cooking': return 'on-green';
      case 'reading': return 'on-blue';
      case 'exercising': return 'on-yellow';
      case 'watching_tv': return 'on-purple';
      case 'playing': return 'on-green';
      default: return '';
    }
  }

  get isNpcAway(): boolean {
    return this.room.npc.currentFloor !== this.room.npc.homeFloor
      || this.room.npc.currentBuildingId !== this.room.npc.homeBuildingId;
  }

  get cubeGlowStyle(): string {
    if (!this.isNight) return '';
    return `0 0 30px ${this.room.lightColor}33, inset 0 0 20px ${this.room.lightColor}11`;
  }

  get cubeBorderNight(): string {
    if (!this.isNight) return '';
    return this.room.lightColor + '44';
  }

  get showFurniture(): string {
    // Returns which furniture should be highlighted based on state
    return this.room.npc.state;
  }

  onCubeClick(): void {
    this.cubeClicked.emit(this.room.npc);
  }

  private triggerInteractionBurst(): void {
    this.interactionEmoji = this.buildingService.getInteractionEmoji();
    this.showInteraction = true;
    setTimeout(() => {
      this.showInteraction = false;
      this.interactionEmoji = null;
    }, 1200);
  }
}
