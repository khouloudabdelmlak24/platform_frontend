export type ActivityLevel = 'LOW' | 'MODERATE' | 'HIGH';
export type AlcoholConsumption = 'NONE' | 'OCCASIONAL' | 'REGULAR';

export interface Lifestyle {
  smoking: boolean;
  physicalActivity: ActivityLevel | null;
  diet: string | null;
  alcoholConsumption: AlcoholConsumption | null;
  sleepDuration: number | null;
  configured: boolean;
}

export interface LifestyleRequest {
  smoking: boolean;
  physicalActivity: ActivityLevel | null;
  diet: string | null;
  alcoholConsumption: AlcoholConsumption | null;
  sleepDuration: number | null;
}