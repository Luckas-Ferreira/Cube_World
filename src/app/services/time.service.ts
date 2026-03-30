import { Injectable } from '@angular/core';
import { BehaviorSubject, interval, map } from 'rxjs';

export interface GameTime {
  hour: number;       // 0–23
  minute: number;     // 0–59
  dayCount: number;   // Total days elapsed
  isNight: boolean;   // true when hour >= 20 or hour < 6
  phase: 'dawn' | 'day' | 'dusk' | 'night';
}

@Injectable({ providedIn: 'root' })
export class TimeService {
  /** Game speed multiplier */
  private speedMultiplier = 1;
  private readonly TICK_MS = 250; // real ms per tick
  private readonly MINUTES_PER_TICK = 1; // game minutes per tick at 1x speed

  /** Float accumulator so fractional minutes aren't lost */
  private minuteAccumulator = 0;

  private _time = new BehaviorSubject<GameTime>({
    hour: 8,
    minute: 0,
    dayCount: 1,
    isNight: false,
    phase: 'day',
  });

  readonly time$ = this._time.asObservable();
  readonly isNight$ = this.time$.pipe(map((t) => t.isNight));
  readonly phase$ = this.time$.pipe(map((t) => t.phase));
  readonly displayTime$ = this.time$.pipe(
    map((t) => `Dia ${t.dayCount} — ${String(t.hour).padStart(2, '0')}:${String(t.minute).padStart(2, '0')}`)
  );

  private tickSub = interval(this.TICK_MS).subscribe(() => this.tick());

  get currentTime(): GameTime {
    return this._time.value;
  }

  get speed(): number {
    return this.speedMultiplier;
  }

  setSpeed(multiplier: number): void {
    this.speedMultiplier = Math.max(0, Math.min(multiplier, 10));
  }

  cycleSpeed(): number {
    const speeds = [1, 2, 4, 8];
    const idx = speeds.indexOf(this.speedMultiplier);
    this.speedMultiplier = speeds[(idx + 1) % speeds.length];
    return this.speedMultiplier;
  }

  private tick(): void {
    const current = this._time.value;
    this.minuteAccumulator += this.MINUTES_PER_TICK * this.speedMultiplier;

    // Only emit when at least 1 full minute has accumulated
    if (this.minuteAccumulator < 1) return;

    const wholeMinutes = Math.floor(this.minuteAccumulator);
    this.minuteAccumulator -= wholeMinutes;

    let minute = current.minute + wholeMinutes;
    let hour = current.hour;
    let dayCount = current.dayCount;

    while (minute >= 60) {
      minute -= 60;
      hour++;
    }
    while (hour >= 24) {
      hour -= 24;
      dayCount++;
    }

    const isNight = hour >= 20 || hour < 6;
    let phase: GameTime['phase'];
    if (hour >= 5 && hour < 8) phase = 'dawn';
    else if (hour >= 8 && hour < 18) phase = 'day';
    else if (hour >= 18 && hour < 20) phase = 'dusk';
    else phase = 'night';

    this._time.next({ hour, minute, dayCount, isNight, phase });
  }

  ngOnDestroy(): void {
    this.tickSub.unsubscribe();
  }
}
