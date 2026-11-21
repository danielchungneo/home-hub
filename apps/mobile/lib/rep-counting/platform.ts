import { Platform } from 'react-native';
import Constants from 'expo-constants';

function isExpoGo(): boolean {
  return Constants.appOwnership === 'expo';
}

/** Verified sessions need a native build with expo-mediapipe-pose (not Expo Go). */
export function isRepCounterNativeSupported(): boolean {
  if (Platform.OS === 'web') return false;
  if (isExpoGo()) return false;
  return Platform.OS === 'ios' || Platform.OS === 'android';
}

export function repCounterUnsupportedTitle(): string {
  if (Platform.OS === 'web') return 'Phone build required';
  if (isExpoGo()) return 'Expo Go can’t run camera verify';
  return 'Camera verify unavailable';
}

export function repCounterUnsupportedMessage(): string {
  if (Platform.OS === 'web') {
    return 'Camera rep counting requires a native Home Hub build on a physical iPhone.';
  }
  if (isExpoGo()) {
    return 'You’re in Expo Go. Open the Home Hub development build from EAS, then scan the Metro QR again.';
  }
  return 'Camera rep counting needs the Home Hub development build on a physical device.';
}
