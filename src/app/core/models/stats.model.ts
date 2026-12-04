export type Trend = 'UP' | 'DOWN' | 'STABLE' | 'INSUFFICIENT_DATA';

export interface MeasurementStats {
  count: number;
  avgSystolic: number | null;
  avgDiastolic: number | null;
  minSystolic: number | null;
  maxSystolic: number | null;
  minDiastolic: number | null;
  maxDiastolic: number | null;
  avgGlucose: number | null;
  avgCholesterol: number | null;
  avgWeight: number | null;
  avgBmi: number | null;
  systolicTrend: Trend;
  diastolicTrend: Trend;
  weightTrend: Trend;
  bmiTrend: Trend;
}