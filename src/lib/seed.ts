import type { Settings } from './types';

export const defaultSettings: Settings = {
  theme: 'system',
  notificationAccess: false,
  dailyLimit: 3000,
  mergeDuplicates: true,
  onboarded: false,
  profile: { name: 'Kanha Dewangan', initials: 'KD' },
};
