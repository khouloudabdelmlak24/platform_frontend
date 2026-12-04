export interface Recommendation {
  id: number;
  patientId: number;
  content: string;
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | null;
  createdAt: string;
}