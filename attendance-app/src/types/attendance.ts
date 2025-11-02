export type AttendanceStatus = "Hadir" | "Izin" | "Sakit" | "Alpha";

export type Gender = "Putra" | "Putri";

export interface AttendanceRecord {
  id: string;
  studentId: string;
  name: string;
  className: string;
  gender: Gender;
  status: AttendanceStatus;
  notes?: string;
  timestamp: string;
  date: string;
  week: string;
  month: string;
  latitude?: number;
  longitude?: number;
  locationAccuracy?: number;
  qrData?: string;
}
