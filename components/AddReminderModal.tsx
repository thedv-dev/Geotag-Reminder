import React, { useState, useEffect } from 'react';
import { Loader2, MapPin, Search, Sparkles, X, WifiOff, Navigation, Map } from 'lucide-react';
import { LocationData, AIParseResult } from '../types';
import { parseReminderInput } from '../services/geminiService';
import { searchLocation } from '../services/locationService';
import { DEFAULT_RADIUS } from '../constants';

interface AddReminderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (title: string, desc: string, location: LocationData, radius: number) => void;
  userLocation: LocationData | null;
  isOnline: boolean;
  preSelectedLocation: LocationData | null;
  onPickOnMap: () => void;
}

const AddReminderModal: React.FC<AddReminderModalProps> = ({ 
    isOpen, 
    onClose, 
    onAdd, 
    userLocation, 
    isOnline, 
    preSelectedLocation,
    onPickOnMap
}) => {
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [parsedData, setParsedData] = useState<AIParseResult | null>(null);
  const [searchResults, setSearchResults] = useState<LocationData[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<LocationData | null>(null);
  const [radius, setRadius] = useState(DEFAULT_RADIUS);
  const [step, setStep] = useState<'input' | 'confirm'>('input');

  useEffect(() => {
    if (isOpen) {
        if (preSelectedLocation) {
            setSelectedLocation(preSelectedLocation);
            // If we have a location already, we can technically skip to step 2 if we wanted,
            // but usually the user needs to type the task first.
            // We just ensure that when they hit 'next', this location is preserved.
        }
    } else {
      // Reset state on close
      setInput('');
      setParsedData(null);
      setSearchResults([]);
      setSelectedLocation(null);
      setStep('input');
    }
  }, [isOpen, preSelectedLocation]);

  const handleProcess = async () => {
    if (!input.trim()) return;
    setIsProcessing(true);
    try {
      const result = await parseReminderInput(input);
      setParsedData(result);
      
      // Decision Logic:
      // 1. If preSelectedLocation exists (manual map click), use it.
      // 2. If online and AI found a location name, search for it.
      // 3. Fallback to user location.
      
      if (preSelectedLocation) {
          setSelectedLocation(preSelectedLocation);
      } else if (result.suggestedLocationName && isOnline) {
        const locations = await searchLocation(result.suggestedLocationName);
        setSearchResults(locations);
        if (locations.length > 0) {
            setSelectedLocation(locations[0]);
        }
      } else if (userLocation && !selectedLocation) {
        // Only default if we haven't selected anything yet
        setSelectedLocation({ ...userLocation, name: result.suggestedLocationName || "My Current Location" });
      }
      setStep('confirm');
    } catch (error) {
      console.error(error);
      // Fallback
      setStep('confirm');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirm = () => {
    if (parsedData && selectedLocation) {
      onAdd(parsedData.title, parsedData.description, selectedLocation, radius);
      onClose();
    }
  };

  const handleManualSearch = async (query: string) => {
    if (!query || !isOnline) return;
    setIsProcessing(true);
    const locations = await searchLocation(query);
    setSearchResults(locations);
    setIsProcessing(false);
  };

  const useCurrentLocation = () => {
    if (userLocation) {
        setSelectedLocation({ ...userLocation, name: "Current Location" });
        setSearchResults([]);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center pointer-events-none">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm pointer-events-auto transition-opacity" onClick={onClose} />
      
      <div className="relative w-full max-w-lg bg-white sm:rounded-2xl rounded-t-2xl shadow-2xl overflow-hidden pointer-events-auto flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-100 bg-gray-50">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            {step === 'input' ? (
                isOnline ? <Sparkles className="w-5 h-5 text-indigo-500" /> : <WifiOff className="w-5 h-5 text-gray-500" />
            ) : <MapPin className="w-5 h-5 text-indigo-500" />}
            {step === 'input' ? 'New Reminder' : 'Confirm Details'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full text-gray-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto">
          {step === 'input' ? (
            <div className="space-y-4">
              {!isOnline && (
                <div className="bg-amber-50 text-amber-800 p-3 rounded-lg text-sm flex items-center gap-2">
                    <WifiOff className="w-4 h-4" />
                    Offline mode. AI and Search disabled.
                </div>
              )}
              
              <label className="block">
                <span className="text-sm font-medium text-gray-700">What needs to be done?</span>
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="e.g., Buy milk..."
                  className="mt-1 block w-full rounded-xl border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 bg-gray-50 p-3 resize-none h-32 text-base"
                  autoFocus
                />
              </label>

              {/* Quick Visual Check of Pre-selected Location */}
              {preSelectedLocation && (
                  <div className="flex items-center gap-2 text-xs text-indigo-600 bg-indigo-50 p-2 rounded-lg border border-indigo-100">
                      <MapPin className="w-4 h-4" />
                      Location selected from map: <span className="font-semibold">{preSelectedLocation.name}</span>
                  </div>
              )}

              <div className="flex justify-end">
                <button
                  onClick={handleProcess}
                  disabled={!input.trim() || isProcessing}
                  className={`flex items-center gap-2 px-6 py-3 rounded-xl font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-95 text-white ${isOnline ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-gray-700 hover:bg-gray-800'}`}
                >
                  {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                      isOnline ? <><Sparkles className="w-5 h-5" /> Next</> : "Next"
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Title & Desc */}
              <div className="space-y-3">
                <div className="bg-indigo-50 p-3 rounded-lg border border-indigo-100">
                  <input
                    value={parsedData?.title || ''}
                    onChange={(e) => setParsedData(prev => prev ? ({ ...prev, title: e.target.value }) : null)}
                    className="w-full bg-transparent font-semibold text-gray-900 placeholder-gray-400 focus:outline-none text-lg"
                    placeholder="Title"
                  />
                  <input
                    value={parsedData?.description || ''}
                    onChange={(e) => setParsedData(prev => prev ? ({ ...prev, description: e.target.value }) : null)}
                    className="w-full bg-transparent text-gray-600 placeholder-gray-400 focus:outline-none text-sm mt-1"
                    placeholder="Description"
                  />
                </div>
              </div>

              {/* Location Selection */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Location</label>
                
                {isOnline ? (
                    <div className="relative">
                    <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search for a place..."
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                        onKeyDown={(e) => {
                        if (e.key === 'Enter') handleManualSearch(e.currentTarget.value);
                        }}
                        defaultValue={parsedData?.suggestedLocationName}
                    />
                    </div>
                ) : (
                    <div className="text-sm text-gray-500 italic mb-2">
                        Map search unavailable offline.
                    </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                    {/* Use Current Location */}
                    <button 
                        onClick={useCurrentLocation}
                        className="flex items-center justify-center gap-2 py-2.5 bg-green-50 text-green-700 border border-green-200 rounded-lg hover:bg-green-100 transition-colors font-medium text-sm"
                    >
                        <Navigation className="w-4 h-4" />
                        Current Location
                    </button>
                    {/* Pick on Map */}
                    <button 
                        onClick={onPickOnMap}
                        className="flex items-center justify-center gap-2 py-2.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors font-medium text-sm"
                    >
                        <Map className="w-4 h-4" />
                        Pick on Map
                    </button>
                </div>
                
                {/* Search Results */}
                {searchResults.length > 0 && isOnline && (
                  <div className="mt-2 max-h-40 overflow-y-auto border border-gray-200 rounded-lg divide-y divide-gray-100 bg-white">
                    {searchResults.map((loc, idx) => (
                      <button
                        key={idx}
                        onClick={() => setSelectedLocation(loc)}
                        className={`w-full text-left p-3 hover:bg-indigo-50 transition-colors flex items-start gap-3 ${selectedLocation?.lat === loc.lat ? 'bg-indigo-50 ring-1 ring-indigo-500 z-10' : ''}`}
                      >
                        <MapPin className="w-4 h-4 text-indigo-500 mt-1 shrink-0" />
                        <div>
                          <div className="text-sm font-medium text-gray-900">{loc.name}</div>
                          {loc.address && <div className="text-xs text-gray-500 line-clamp-1">{loc.address}</div>}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
                
                {selectedLocation && (
                    <div className="mt-2 text-xs text-indigo-600 font-mono bg-indigo-50 p-2 rounded flex items-center justify-between">
                        <div>
                            <span className="font-bold">{selectedLocation.name}</span><br/>
                            {selectedLocation.lat.toFixed(4)}, {selectedLocation.lng.toFixed(4)}
                        </div>
                        {selectedLocation.name === "Marked Location" && isOnline && (
                            <span className="text-[10px] bg-indigo-100 px-1 rounded">Coords</span>
                        )}
                    </div>
                )}
              </div>

              {/* Radius Slider */}
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="font-medium text-gray-700">Trigger Radius</span>
                  <span className="text-indigo-600 font-bold">{radius}m</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="1000"
                  step="50"
                  value={radius}
                  onChange={(e) => setRadius(Number(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setStep('input')}
                  className="flex-1 py-3 px-4 rounded-xl text-gray-700 bg-gray-100 hover:bg-gray-200 font-medium"
                >
                  Back
                </button>
                <button
                  onClick={handleConfirm}
                  disabled={!selectedLocation}
                  className="flex-1 py-3 px-4 rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 font-medium disabled:opacity-50 shadow-lg shadow-indigo-200"
                >
                  Set Reminder
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AddReminderModal;