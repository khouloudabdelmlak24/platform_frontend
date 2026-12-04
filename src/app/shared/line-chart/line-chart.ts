import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface ChartSeries {
  name: string;
  color: string;
  values: (number | null)[];
}

@Component({
  selector: 'app-line-chart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './line-chart.html',
  styleUrl: './line-chart.css'
})
export class LineChart {

  @Input() title = '';
  @Input() unit = '';
  @Input() labels: string[] = [];
  @Input() series: ChartSeries[] = [];

  readonly width = 600;
  readonly height = 240;
  readonly left = 44;
  readonly right = 14;
  readonly top = 14;
  readonly bottom = 34;

  get hasData(): boolean {
    return this.labels.length >= 1 &&
      this.series.some(s => s.values.some(v => v != null));
  }

  private range(): { min: number; max: number } {
    const values = this.series
      .flatMap(s => s.values)
      .filter((v): v is number => v != null);

    if (values.length === 0) {
      return { min: 0, max: 1 };
    }

    let min = Math.min(...values);
    let max = Math.max(...values);
    if (min === max) {
      min -= 1;
      max += 1;
    }
    const pad = (max - min) * 0.1;
    return { min: min - pad, max: max + pad };
  }

  private x(index: number): number {
    const plotWidth = this.width - this.left - this.right;
    const n = this.labels.length;
    return n <= 1 ? this.left + plotWidth / 2 : this.left + (plotWidth * index) / (n - 1);
  }

  private y(value: number): number {
    const { min, max } = this.range();
    const plotHeight = this.height - this.top - this.bottom;
    return this.top + plotHeight - ((value - min) / (max - min)) * plotHeight;
  }

  get gridLines(): { y: number; label: string }[] {
    const { min, max } = this.range();
    const decimals = max - min < 5 ? 1 : 0;
    const lines: { y: number; label: string }[] = [];
    for (let k = 0; k <= 4; k++) {
      const value = min + ((max - min) * k) / 4;
      lines.push({ y: this.y(value), label: value.toFixed(decimals) });
    }
    return lines;
  }

  get xTicks(): { x: number; label: string }[] {
    const n = this.labels.length;
    if (n === 0) {
      return [];
    }
    const indexes = Array.from(new Set([0, Math.floor((n - 1) / 2), n - 1]));
    return indexes.map(i => ({ x: this.x(i), label: this.labels[i] }));
  }

  points(series: ChartSeries): string {
    return series.values
      .map((v, i) => (v == null ? null : `${this.x(i)},${this.y(v)}`))
      .filter((p): p is string => p !== null)
      .join(' ');
  }

  dots(series: ChartSeries): { x: number; y: number; tip: string }[] {
    const result: { x: number; y: number; tip: string }[] = [];
    series.values.forEach((v, i) => {
      if (v != null) {
        const rounded = Math.round(v * 10) / 10;
        result.push({
          x: this.x(i),
          y: this.y(v),
          tip: `${this.labels[i]} : ${rounded}${this.unit ? ' ' + this.unit : ''}`
        });
      }
    });
    return result;
  }
}