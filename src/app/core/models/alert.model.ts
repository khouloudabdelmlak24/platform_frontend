export type AlertSeverity = 'INFO' | 'WARNING' | 'CRITICAL';

export interface PatientAlert {
  id: number;
  patientId: number;
  measurementId: number | null;
  type: string;
  severity: AlertSeverity;
  message: string;
  acknowledged: boolean;
  acknowledgedAt: string | null;
  createdAt: string;
}