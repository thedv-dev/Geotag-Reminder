import { Reminder, LocationData } from '../types';
import { STORAGE_KEYS } from '../constants';

export const getReminders = (): Reminder[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.REMINDERS);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error("Failed to load reminders", error);
    return [];
  }
};

export const saveReminders = (reminders: Reminder[]): void => {
  try {
    localStorage.setItem(STORAGE_KEYS.REMINDERS, JSON.stringify(reminders));
  } catch (error) {
    console.error("Failed to save reminders", error);
  }
};

export const saveLastLocation = (location: LocationData): void => {
  try {
    localStorage.setItem('geomind_last_location', JSON.stringify(location));
  } catch (e) {
    // ignore
  }
};

export const getLastLocation = (): LocationData | null => {
  try {
    const data = localStorage.getItem('geomind_last_location');
    return data ? JSON.parse(data) : null;
  } catch (e) {
    return null;
  }
};
