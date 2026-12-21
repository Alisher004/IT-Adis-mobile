import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AppData } from '../domain/types';
import { seedData } from './seed';

const KEY = 'it-adis:data:v1';

export async function loadData(): Promise<AppData> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return seedData;
  try {
    return JSON.parse(raw) as AppData;
  } catch {
    // бузулган сакталган маалымат — демо маалымат менен баштайбыз
    return seedData;
  }
}

export async function saveData(data: AppData): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(data));
}
