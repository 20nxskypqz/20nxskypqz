export const APP_VERSION = 'Version 0.26.12.08.7';

export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCvRul6OMC1mJo7M8-4-FDhjBb5y78hiRI',
  authDomain: 'vela-20nxskypqz.firebaseapp.com',
  projectId: 'vela-20nxskypqz',
  storageBucket: 'vela-20nxskypqz.firebasestorage.app',
  messagingSenderId: '857598195779',
  appId: '1:857598195779:web:46f2fe98deef1988bc3cf6',
  measurementId: 'G-BLY4PVPT56'
};

export const BRAND_PRESETS = [
  { name: 'ส้ม', hex: '#FF6411' },
  { name: 'แดง', hex: '#E11D48' },
  { name: 'ชมพู', hex: '#DB2777' },
  { name: 'ม่วง', hex: '#7C3AED' },
  { name: 'น้ำเงิน', hex: '#2563EB' },
  { name: 'เขียว', hex: '#16A34A' },
  { name: 'ดำ', hex: '#171717' }
];

export const REMINDER_PRESETS = [
  { minutes: 0, label: 'เมื่อถึงเวลา' },
  { minutes: 5, label: '5 นาที' },
  { minutes: 15, label: '15 นาที' },
  { minutes: 30, label: '30 นาที' },
  { minutes: 60, label: '1 ชั่วโมง' },
  { minutes: 1440, label: '1 วัน' }
];

export const DEFAULT_PROFILE = {
  theme: 'light',
  brandColor: '#FF6411',
  startView: 'month',
  weekStart: 0,
  timeFormat: '24',
  yearFormat: 'be',
  showHolidays: true,
  showLunar: true,
  notificationsEnabled: false,
  defaultReminders: [15]
};
