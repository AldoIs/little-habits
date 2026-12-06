export interface Reminder {
  id: string;
  habitId: string;
  enabled: boolean;
  time: string; // HH:mm
  days: number[]; // 0 (Sun) - 6 (Sat)
  message: string;
  lastTriggeredDate?: string; // YYYY-MM-DD
}
