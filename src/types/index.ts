export interface Staff {
  id: string;
  name: string;
}

export interface Location {
  id: string;
  name: string;
}

export interface ShiftRecord {
  id: string;
  staffId: string;
  locationId: string;
  clockIn: string; // ISO timestamp
  clockOut?: string; // ISO timestamp
}

export interface AppData {
  staff: Staff[];
  locations: Location[];
  shifts: ShiftRecord[];
}
