import React, { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Circle, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Reminder, LocationData } from '../types';
import { Plus } from 'lucide-react';

// Fix for default Leaflet marker icons in React
const userIcon = L.divIcon({
  className: 'bg-blue-600 w-4 h-4 rounded-full border-2 border-white shadow-lg',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

const activeReminderIcon = L.divIcon({
  className: 'bg-indigo-500 w-3 h-3 rounded-full border border-white shadow-sm',
  iconSize: [12, 12],
  iconAnchor: [6, 6],
});

const selectedIcon = L.divIcon({
    className: 'flex items-center justify-center',
    html: `<div class="w-6 h-6 bg-red-500 rounded-full border-2 border-white shadow-xl animate-bounce flex items-center justify-center">
            <div class="w-2 h-2 bg-white rounded-full"></div>
           </div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 24],
    popupAnchor: [0, -28]
});

interface MapDisplayProps {
  userLocation: LocationData | null;
  reminders: Reminder[];
  selectedLocation: LocationData | null;
  onLocationSelect: (loc: LocationData) => void;
  onAddPointRequest: () => void;
}

const MapController: React.FC<{ 
    center: LocationData | null; 
    onMapClick: (lat: number, lng: number) => void 
}> = ({ center, onMapClick }) => {
  const map = useMap();
  
  useEffect(() => {
    if (center) {
      map.setView([center.lat, center.lng], map.getZoom(), { animate: true });
    }
  }, [center, map]);

  useMapEvents({
      click(e) {
          onMapClick(e.latlng.lat, e.latlng.lng);
      }
  });

  return null;
};

const MapDisplay: React.FC<MapDisplayProps> = ({ 
  userLocation, 
  reminders, 
  selectedLocation, 
  onLocationSelect,
  onAddPointRequest
}) => {
  // Default center: User location or London fallback
  const initCenter = userLocation || { lat: 51.505, lng: -0.09, name: 'London' };
  const popupRef = useRef<L.Popup>(null);

  // Check if selected location is actually an existing reminder
  const isExistingReminder = selectedLocation && reminders.some(r => 
      Math.abs(r.location.lat - selectedLocation.lat) < 0.0001 && 
      Math.abs(r.location.lng - selectedLocation.lng) < 0.0001
  );

  const handleMapClick = (lat: number, lng: number) => {
      // Just basic coords first, app will reverse geocode if needed
      onLocationSelect({
          lat,
          lng,
          name: "Marked Location" 
      });
  };

  useEffect(() => {
      // Auto-open popup if we just selected a new raw location
      if (selectedLocation && !isExistingReminder && popupRef.current) {
         // Small delay to ensure marker is rendered
         setTimeout(() => {
             // @ts-ignore - Leaflet types are sometimes finicky with React refs
             if (popupRef.current) popupRef.current._source.openPopup();
         }, 100);
      }
  }, [selectedLocation, isExistingReminder]);

  return (
    <MapContainer 
      center={[initCenter.lat, initCenter.lng]} 
      zoom={15} 
      style={{ height: '100%', width: '100%', zIndex: 0 }}
      zoomControl={false}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <MapController center={selectedLocation || userLocation} onMapClick={handleMapClick} />

      {/* User Location */}
      {userLocation && (
        <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon}>
          <Popup>You are here</Popup>
        </Marker>
      )}

      {/* Reminders Geofences */}
      {reminders.map(reminder => (
        <React.Fragment key={reminder.id}>
          {reminder.isActive && (
            <Circle 
              center={[reminder.location.lat, reminder.location.lng]}
              radius={reminder.radius}
              pathOptions={{ 
                color: '#6366f1', 
                fillColor: '#818cf8', 
                fillOpacity: 0.2, 
                weight: 1 
              }}
            />
          )}
          <Marker 
            position={[reminder.location.lat, reminder.location.lng]} 
            icon={activeReminderIcon}
            eventHandlers={{
              click: () => onLocationSelect(reminder.location)
            }}
          >
             <Popup>
               <div className="text-sm font-semibold">{reminder.title}</div>
               <div className="text-xs text-gray-500">{reminder.description}</div>
             </Popup>
          </Marker>
        </React.Fragment>
      ))}
      
      {/* Selected Temporary Location (Manual Pin) */}
      {selectedLocation && !isExistingReminder && (
          <Marker 
            position={[selectedLocation.lat, selectedLocation.lng]} 
            icon={selectedIcon}
            zIndexOffset={100}
          >
             {/* @ts-ignore */}
             <Popup ref={popupRef} closeButton={false} className="custom-popup">
                <div className="flex flex-col gap-2 items-center p-1">
                    <span className="text-xs font-semibold text-gray-600">Selected Point</span>
                    <button 
                        onClick={onAddPointRequest}
                        className="flex items-center gap-1 bg-indigo-600 text-white text-xs px-3 py-1.5 rounded-lg shadow hover:bg-indigo-700 transition-colors"
                    >
                        <Plus className="w-3 h-3" />
                        Set Reminder Here
                    </button>
                </div>
             </Popup>
          </Marker>
      )}
    </MapContainer>
  );
};

export default MapDisplay;