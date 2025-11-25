import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Navigation, Bell, Trash2, MapPin, WifiOff, Zap, Battery } from 'lucide-react';
import { Reminder, LocationData } from './types';
import * as Storage from './services/storageService';
import * as LocationService from './services/locationService';
import MapDisplay from './components/MapDisplay';
import AddReminderModal from './components/AddReminderModal';

const App: React.FC = () => {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [userLocation, setUserLocation] = useState<LocationData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<LocationData | null>(null);
  const [activeTab, setActiveTab] = useState<'map' | 'list'>('map');
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  
  // Power Mode: High Accuracy vs Battery Saver (Low Accuracy)
  const [powerMode, setPowerMode] = useState<'high' | 'saver'>('high');

  // Initialize
  useEffect(() => {
    // Network Listeners
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Load data
    const savedReminders = Storage.getReminders();
    setReminders(savedReminders);
    
    const lastLoc = Storage.getLastLocation();
    if (lastLoc) setUserLocation(lastLoc);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Location Watching Logic
  useEffect(() => {
    if (!navigator.geolocation) return;

    console.log(`Starting location watch. Mode: ${powerMode}`);
    
    const options: PositionOptions = {
        enableHighAccuracy: powerMode === 'high',
        timeout: powerMode === 'high' ? 5000 : 20000,
        maximumAge: powerMode === 'high' ? 0 : 30000,
    };

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const newLoc = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          name: "Current Location"
        };
        setUserLocation(newLoc);
        Storage.saveLastLocation(newLoc);
        checkReminders(newLoc, reminders); // Check immediately on update
      },
      (err) => console.error("Location error", err),
      options
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [powerMode, reminders]); // Re-run when power mode or reminders list changes (to capture closure)

  // Check reminders logic
  const checkReminders = useCallback((currentLoc: LocationData, currentReminders: Reminder[]) => {
    const updatedReminders = currentReminders.map(reminder => {
      if (!reminder.isActive) return reminder;

      const dist = LocationService.calculateDistance(currentLoc, reminder.location);
      if (dist <= reminder.radius) {
        triggerNotification(reminder);
        return { ...reminder, isActive: false, triggeredAt: Date.now() };
      }
      return reminder;
    });

    if (currentReminders.some((r, i) => r.isActive !== updatedReminders[i].isActive)) {
      setReminders(updatedReminders);
      Storage.saveReminders(updatedReminders);
    }
  }, []);

  const triggerNotification = (reminder: Reminder) => {
    if (Notification.permission === 'granted') {
      new Notification(`Arrived at ${reminder.location.name}`, {
        body: reminder.title,
        icon: '/vite.svg',
        tag: reminder.id
      });
    } else if (Notification.permission !== 'denied') {
      Notification.requestPermission();
    }
    
    if (navigator.vibrate) {
      navigator.vibrate([200, 100, 200]);
    }
    
    setTimeout(() => alert(`📍 Arrived! \n${reminder.title}: ${reminder.description}`), 100);
  };

  const handleAddReminder = (title: string, desc: string, location: LocationData, radius: number) => {
    const newReminder: Reminder = {
      id: crypto.randomUUID(),
      title,
      description: desc,
      location,
      radius,
      isActive: true,
      createdAt: Date.now(),
    };
    const updated = [...reminders, newReminder];
    setReminders(updated);
    Storage.saveReminders(updated);
    
    // Clear selection so we don't accidentally edit it or create another one immediately
    setSelectedLocation(null);
  };

  const handleDeleteReminder = (id: string) => {
    const updated = reminders.filter(r => r.id !== id);
    setReminders(updated);
    Storage.saveReminders(updated);
  };

  const toggleReminder = (id: string) => {
    const updated = reminders.map(r => r.id === id ? { ...r, isActive: !r.isActive } : r);
    setReminders(updated);
    Storage.saveReminders(updated);
  };

  const centerOnUser = () => {
    if (userLocation) setSelectedLocation(userLocation);
  };

  const handleLocationSelect = async (loc: LocationData) => {
      // If it's a raw coordinate (no proper name yet), try to reverse geocode it
      // but only update state once to avoid jumping UI
      if (loc.name === "Marked Location" || loc.name === "Selected Location") {
          const detailedLoc = await LocationService.reverseGeocode(loc.lat, loc.lng);
          setSelectedLocation(detailedLoc);
      } else {
          setSelectedLocation(loc);
      }
  };

  const handleAddPointRequest = () => {
      // Triggered from Map Popup
      setIsModalOpen(true);
  };

  // Check if selected location matches an existing reminder
  const isSelectedLocationAReminder = selectedLocation && reminders.some(r => r.location.lat === selectedLocation.lat && r.location.lng === selectedLocation.lng);

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-50 relative overflow-hidden">
      
      {/* Top Bar */}
      <header className="absolute top-0 left-0 right-0 z-20 p-3 pointer-events-none flex flex-col gap-2">
        <div className="flex justify-between items-start">
          <div className="bg-white/90 backdrop-blur-md px-4 py-2 rounded-full shadow-lg border border-gray-100 pointer-events-auto flex items-center gap-3">
            <h1 className="font-bold text-gray-800 flex items-center gap-2 text-sm sm:text-base">
              <Navigation className="w-5 h-5 text-indigo-600" />
              GeoMind
            </h1>
            {!isOnline && (
                <div className="flex items-center gap-1 text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                    <WifiOff className="w-3 h-3" />
                    <span className="hidden sm:inline">Offline</span>
                </div>
            )}
          </div>
          
          <div className="flex flex-col items-end gap-2">
            {/* View Toggle */}
            <div className="bg-white/90 backdrop-blur-md p-1.5 rounded-full shadow-lg border border-gray-100 pointer-events-auto flex gap-1">
                <button 
                onClick={() => setActiveTab('map')} 
                className={`p-2 rounded-full transition-colors ${activeTab === 'map' ? 'bg-indigo-100 text-indigo-600' : 'text-gray-500 hover:bg-gray-100'}`}
                >
                <MapPin className="w-5 h-5" />
                </button>
                <button 
                onClick={() => setActiveTab('list')} 
                className={`p-2 rounded-full transition-colors ${activeTab === 'list' ? 'bg-indigo-100 text-indigo-600' : 'text-gray-500 hover:bg-gray-100'}`}
                >
                <Bell className="w-5 h-5" />
                {reminders.filter(r => r.isActive).length > 0 && (
                    <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span>
                )}
                </button>
            </div>

            {/* Battery Mode Toggle */}
            <button 
                onClick={() => setPowerMode(prev => prev === 'high' ? 'saver' : 'high')}
                className={`pointer-events-auto flex items-center gap-2 px-3 py-1.5 rounded-full shadow-md text-xs font-semibold transition-all border ${
                    powerMode === 'high' 
                    ? 'bg-blue-50 text-blue-700 border-blue-200' 
                    : 'bg-green-50 text-green-700 border-green-200'
                }`}
            >
                {powerMode === 'high' ? (
                    <> <Zap className="w-3 h-3 fill-current" /> High Accuracy </>
                ) : (
                    <> <Battery className="w-3 h-3 fill-current" /> Battery Saver </>
                )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 relative">
        {activeTab === 'map' ? (
          <div className="w-full h-full relative bg-slate-200">
            {/* Offline Grid Pattern Fallback */}
            {!isOnline && (
                 <div className="absolute inset-0 z-0 opacity-10 bg-[radial-gradient(#444_1px,transparent_1px)] [background-size:20px_20px]"></div>
            )}
            
            <MapDisplay 
              userLocation={userLocation} 
              reminders={reminders} 
              selectedLocation={selectedLocation}
              onLocationSelect={handleLocationSelect}
              onAddPointRequest={handleAddPointRequest}
            />
            
            {/* Map Controls */}
            <div className="absolute bottom-24 right-4 flex flex-col gap-3 z-[400]">
               <button 
                 onClick={centerOnUser}
                 className="w-12 h-12 bg-white rounded-full shadow-xl flex items-center justify-center text-gray-700 hover:text-indigo-600 transition-colors active:scale-95"
               >
                 <Navigation className="w-6 h-6" />
               </button>
            </div>
          </div>
        ) : (
          <div className="w-full h-full overflow-y-auto pb-32 pt-28 px-4">
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-800">Your Reminders</h2>
                <div className="text-sm text-gray-500 bg-white px-2 py-1 rounded-lg border border-gray-200 shadow-sm">
                    {reminders.filter(r => r.isActive).length} Active
                </div>
            </div>
            
            {reminders.length === 0 ? (
              <div className="text-center text-gray-400 mt-20">
                <Bell className="w-16 h-16 mx-auto mb-4 opacity-20" />
                <p>No reminders set yet.</p>
                <p className="text-sm mt-2">Tap the + button to add one.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {reminders.map(reminder => (
                  <div key={reminder.id} className={`bg-white p-4 rounded-xl shadow-sm border border-gray-100 transition-all ${!reminder.isActive ? 'opacity-60 grayscale-[0.5]' : ''}`}>
                     <div className="flex justify-between items-start mb-2">
                       <h3 className="font-semibold text-gray-800 text-lg leading-tight pr-2">{reminder.title}</h3>
                       <div className="flex gap-2 shrink-0">
                         <button onClick={() => toggleReminder(reminder.id)} className={`text-xs px-2 py-1 rounded-md font-medium transition-colors ${reminder.isActive ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                           {reminder.isActive ? 'Active' : 'Done'}
                         </button>
                         <button onClick={() => handleDeleteReminder(reminder.id)} className="text-gray-400 hover:text-red-500 p-1">
                           <Trash2 className="w-4 h-4" />
                         </button>
                       </div>
                     </div>
                     <p className="text-gray-600 text-sm mb-3">{reminder.description}</p>
                     <div className="flex items-center gap-2 text-xs text-gray-500 bg-gray-50 p-2 rounded-lg">
                       <MapPin className="w-3 h-3 shrink-0" />
                       <span className="truncate max-w-[150px]">{reminder.location.name}</span>
                       <span className="ml-auto font-mono text-indigo-400">{reminder.radius}m</span>
                     </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* FAB - Add Button */}
      {/* Hide FAB if we have selected a non-reminder location, because the Map Popup button handles it nicely */}
      {/* Or keep it but allow it to use the selection */}
      <div className="absolute bottom-6 left-0 right-0 flex justify-center z-30 pointer-events-none">
        <button
          onClick={() => setIsModalOpen(true)}
          className="pointer-events-auto bg-indigo-600 text-white rounded-2xl px-6 py-4 shadow-xl shadow-indigo-300 flex items-center gap-2 font-semibold hover:bg-indigo-700 hover:scale-105 active:scale-95 transition-all"
        >
          <Plus className="w-6 h-6" />
          <span className="text-lg">Add Reminder</span>
        </button>
      </div>

      <AddReminderModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)}
        onAdd={handleAddReminder}
        userLocation={userLocation}
        isOnline={isOnline}
        // Only pass preSelectedLocation if it's NOT an existing reminder (i.e., it's a draft point)
        preSelectedLocation={!isSelectedLocationAReminder ? selectedLocation : null}
        onPickOnMap={() => setIsModalOpen(false)}
      />
    </div>
  );
};

export default App;