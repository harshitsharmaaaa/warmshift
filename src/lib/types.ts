export type RiskBand = "Low" | "Watch" | "Elevated" | "High";
export type CheckinStatus = "Scheduled" | "Due" | "Completed" | "Overdue";
export type ShiftStatus = "Scheduled" | "Active" | "Completed";

export interface LocationInfo {
  name: string;
  admin1?: string | null;
  country?: string | null;
  latitude: number;
  longitude: number;
  timezone?: string;
}

export interface Recommendation {
  code: string;
  text: string;
}

export interface PlanHour {
  at: string;
  timeLocal: string;
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  windSpeed: number;
  precipitation: number;
  weatherCode: number;
  score: number;
  riskBand: RiskBand;
  reasons: string[];
  recommendations: Recommendation[];
}

export interface ShiftPlan {
  generatedAt: string;
  timezone: string;
  forecastFetchedAt: string;
  source: string;
  overallScore: number;
  overallBand: RiskBand;
  durationHours: number;
  coldestHour: { at: string; timeLocal: string; apparentTemperature: number };
  highestRiskHour: { at: string; timeLocal: string; score: number; riskBand: RiskBand };
  overnightHours: number;
  prepPeriods: { from: string; to: string; peakScore: number }[];
  hourly: PlanHour[];
  checklist: Recommendation[];
  disclaimer: string;
}

export interface Shift {
  shiftId: string;
  workerId: string;
  workerName: string;
  location: LocationInfo;
  occupation: string;
  startAt: string;
  endAt: string;
  buddyName: string;
  checkinIntervalMinutes: number;
  status: ShiftStatus;
  plan: ShiftPlan;
  createdAt: string;
  startedAt?: string | null;
}

export interface Checkin {
  checkInId: string;
  shiftId: string;
  workerId: string;
  buddyName: string;
  dueAt: string;
  status: CheckinStatus;
  effectiveStatus?: CheckinStatus;
  completedAt?: string | null;
  escalatedAt?: string | null;
  createdAt: string;
}

export interface NotificationItem {
  notificationId: string;
  workerId: string;
  shiftId: string;
  checkInId?: string;
  type: string;
  title: string;
  message: string;
  buddyName?: string;
  dueAt?: string;
  createdAt: string;
  readAt?: string | null;
}

export interface WeatherForecast {
  timezone: string;
  fetchedAt: string;
  hourly: {
    timeLocal: string;
    at: string;
    temperature: number;
    apparentTemperature: number;
    humidity: number;
    windSpeed: number;
    precipitation: number;
    weatherCode: number;
  }[];
}
