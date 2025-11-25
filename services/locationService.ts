import { Coordinates, LocationData } from "../types";
import { NOMINATIM_BASE_URL } from "../constants";

export const getCurrentPosition = (): Promise<GeolocationPosition> => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is not supported by your browser"));
    } else {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      });
    }
  });
};

export const calculateDistance = (coord1: Coordinates, coord2: Coordinates): number => {
  const R = 6371e3; // Earth radius in meters
  const φ1 = (coord1.lat * Math.PI) / 180;
  const φ2 = (coord2.lat * Math.PI) / 180;
  const Δφ = ((coord2.lat - coord1.lat) * Math.PI) / 180;
  const Δλ = ((coord2.lng - coord1.lng) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
};

export const searchLocation = async (query: string): Promise<LocationData[]> => {
  try {
    const params = new URLSearchParams({
      q: query,
      format: 'json',
      limit: '5',
      addressdetails: '1'
    });

    const response = await fetch(`${NOMINATIM_BASE_URL}?${params.toString()}`);
    if (!response.ok) throw new Error("Geocoding service error");
    
    const data = await response.json();
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return data.map((item: any) => ({
      lat: parseFloat(item.lat),
      lng: parseFloat(item.lon),
      name: item.name || item.display_name.split(',')[0],
      address: item.display_name
    }));
  } catch (error) {
    console.error("Geocoding error:", error);
    return [];
  }
};

export const reverseGeocode = async (lat: number, lng: number): Promise<LocationData> => {
    if (!navigator.onLine) {
        return {
            lat, 
            lng,
            name: `Marked Location`,
            address: `${lat.toFixed(4)}, ${lng.toFixed(4)}`
        };
    }

    try {
        const params = new URLSearchParams({
            lat: lat.toString(),
            lon: lng.toString(),
            format: 'json',
            zoom: '18',
            addressdetails: '1'
        });

        const response = await fetch(`${NOMINATIM_BASE_URL}/reverse?${params.toString()}`);
        if (!response.ok) throw new Error("Reverse geocoding error");
        
        const data = await response.json();
        
        // Construct a readable name
        const addr = data.address || {};
        const name = addr.amenity || addr.shop || addr.tourism || addr.building || addr.road || "Selected Location";
        
        return {
            lat,
            lng,
            name: name,
            address: data.display_name
        };
    } catch (error) {
        console.error("Reverse geocoding error", error);
        return {
            lat,
            lng,
            name: "Selected Location",
            address: `${lat.toFixed(4)}, ${lng.toFixed(4)}`
        };
    }
};