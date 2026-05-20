import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Building, Npc } from '../../services/building.service';
import { CubeRoomComponent } from '../cube-room/cube-room.component';

@Component({
  selector: 'app-building-stack',
  standalone: true,
  imports: [CommonModule, CubeRoomComponent],
  templateUrl: './building-stack.component.html',
  styleUrls: ['./building-stack.component.scss'],
})
export class BuildingStackComponent {
  @Input() building!: Building;
  @Input() isNight = false;
  @Input() phase: 'dawn' | 'day' | 'dusk' | 'night' = 'day';
  @Input() isActive = false;
  @Input() selectedNpcId: string | null = null;
  @Input() detailLevel: 'interior' | 'exterior' = 'interior';
  @Input() zoom = 1;
  @Output() cubeClicked = new EventEmitter<Npc>();
  @Output() buildingSelected = new EventEmitter<string>();

  onBuildingClick(): void {
    this.buildingSelected.emit(this.building.id);
  }

  onCubeClicked(npc: Npc): void {
    this.cubeClicked.emit(npc);
  }

  trackRoom(_index: number, room: any): string {
    return room.id;
  }
}
