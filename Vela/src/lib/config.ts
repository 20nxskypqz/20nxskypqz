import type { UserProfile } from '@/types/vela';

export const APP_VERSION = 'Version 0.26.12.28.23';

export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCvRul6OMC1mJo7M8-4-FDhjBb5y78hiRI',
  authDomain: 'vela-20nxskypqz.firebaseapp.com',
  projectId: 'vela-20nxskypqz',
  storageBucket: 'vela-20nxskypqz.firebasestorage.app',
  messagingSenderId: '857598195779',
  appId: '1:857598195779:web:46f2fe98deef1988bc3cf6',
  measurementId: 'G-BLY4PVPT56'
};

export const DEFAULT_BRAND_COLOR = '#FF6411';

export const REMINDER_PRESETS = [
  { minutes: 0, label: 'เมื่อถึงเวลา' },
  { minutes: 5, label: '5 นาที' },
  { minutes: 10, label: '10 นาที' },
  { minutes: 15, label: '15 นาที' },
  { minutes: 30, label: '30 นาที' },
  { minutes: 60, label: '1 ชั่วโมง' },
  { minutes: 120, label: '2 ชั่วโมง' },
  { minutes: 1440, label: '1 วัน' },
  { minutes: 2880, label: '2 วัน' },
  { minutes: 10080, label: '1 สัปดาห์' }
] as const;

export const DEFAULT_PROFILE: UserProfile = {
  theme: 'light',
  brandColor: DEFAULT_BRAND_COLOR,
  startView: 'month',
  weekStart: 0,
  timeFormat: '24',
  yearFormat: 'be',
  showHolidays: true,
  showWanPhra: true,
  showLunar: true,
  notificationsEnabled: false,
  defaultReminders: [15],
  homeWidgetEnabled: false,
  homeWidgetToken: '',
  homeWidgetSize: 'medium'
};
