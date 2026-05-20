import { Component, Input, Output, EventEmitter, ElementRef, ViewChild, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Building, Npc } from '../../services/building.service';
import { BuildingStackComponent } from '../building-stack/building-stack.component';

@Component({
  selector: 'app-city-viewport',
  standalone: true,
  imports: [CommonModule, BuildingStackComponent],
  templateUrl: './city-viewport.component.html',
  styleUrls: ['./city-viewport.component.scss'],
})
export class CityViewportComponent implements AfterViewInit, OnDestroy {
  @ViewChild('cityCanvas') cityCanvas!: ElementRef<HTMLDivElement>;

  @Input() buildings: Building[] = [];
  @Input() isNight = false;
  @Input() phase: 'dawn' | 'day' | 'dusk' | 'night' = 'day';
  @Input() activeBuildingId: string | null = null;
  @Input() selectedNpcId: string | null = null;
  @Output() cubeClicked = new EventEmitter<Npc>();
  @Output() buildingSelected = new EventEmitter<string>();

  zoom = 1;
  minZoom = 0.25;
  maxZoom = 2.0;

  private isPotentialDrag = false;
  private isDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private scrollStartX = 0;
  private scrollStartY = 0;
  private readonly DRAG_THRESHOLD = 5;

  private wheelHandler = (e: WheelEvent) => this.onWheel(e);

  ngAfterViewInit(): void {
    const el = this.cityCanvas?.nativeElement;
    if (el) {
      el.addEventListener('wheel', this.wheelHandler, { passive: false });
    }
  }

  ngOnDestroy(): void {
    const el = this.cityCanvas?.nativeElement;
    if (el) {
      el.removeEventListener('wheel', this.wheelHandler);
    }
  }

  onWheel(e: WheelEvent): void {
    // Allow zoom without modifier keys for easier use
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.06 : 0.06;
    this.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.zoom + delta));
  }

  zoomIn(): void {
    this.zoom = Math.min(this.maxZoom, this.zoom + 0.15);
  }

  zoomOut(): void {
    this.zoom = Math.max(this.minZoom, this.zoom - 0.15);
  }

  resetZoom(): void {
    this.zoom = 1;
  }

  /** Level of detail based on zoom:
   * 'interior' = zoom >= 0.65 → show full room interiors
   * 'exterior' = zoom < 0.65 → show building facade with windows
   */
  get detailLevel(): 'interior' | 'exterior' {
    return this.zoom >= 0.65 ? 'interior' : 'exterior';
  }

  onMouseDown(e: MouseEvent): void {
    if (e.button !== 0 && e.button !== 1) return;
    this.isPotentialDrag = true;
    this.isDragging = false;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    const el = this.cityCanvas.nativeElement;
    this.scrollStartX = el.scrollLeft;
    this.scrollStartY = el.scrollTop;
  }

  onMouseMove(e: MouseEvent): void {
    if (!this.isPotentialDrag) return;
    const dx = e.clientX - this.dragStartX;
    const dy = e.clientY - this.dragStartY;

    if (!this.isDragging && (Math.abs(dx) > this.DRAG_THRESHOLD || Math.abs(dy) > this.DRAG_THRESHOLD)) {
      this.isDragging = true;
    }

    if (this.isDragging) {
      const el = this.cityCanvas.nativeElement;
      el.scrollLeft = this.scrollStartX - dx;
      el.scrollTop = this.scrollStartY - dy;
      e.preventDefault();
    }
  }

  onMouseUp(): void {
    this.isPotentialDrag = false;
    this.isDragging = false;
  }

  onCubeClicked(npc: Npc): void {
    this.cubeClicked.emit(npc);
  }

  onBuildingSelected(id: string): void {
    this.buildingSelected.emit(id);
  }

  trackBuilding(_index: number, building: Building): string {
    return building.id;
  }

  get zoomPercent(): number {
    return Math.round(this.zoom * 100);
  }
}
