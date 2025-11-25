export interface Coordinates {
  lat: number;
  lng: number;
}

export interface LocationData extends Coordinates {
  name: string;
  address?: string;
}

export interface Reminder {
  id: string;
  title: string;
  description: string;
  location: LocationData;
  radius: number; // in meters
  isActive: boolean;
  createdAt: number;
  triggeredAt?: number;
}

export interface AIParseResult {
  title: string;
  description: string;
  suggestedLocationName?: string;
}
