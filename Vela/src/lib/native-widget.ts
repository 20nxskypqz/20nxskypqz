import { Capacitor, registerPlugin } from '@capacitor/core';
import { DEFAULT_BRAND_COLOR } from '@/lib/config';
import type { TimetableSlot, UserProfile } from '@/types/vela';

interface VelaWidgetPluginInterface {
  syncTimetable(options: { payload: string }): Promise<void>;
  clearTimetable(): Promise<void>;
}

const VelaWidget = registerPlugin<VelaWidgetPluginInterface>('VelaWidget');

export function isNativeAndroidApp(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export async function syncNativeTimetableWidget(
  profile: UserProfile,
  timetable: TimetableSlot[]
): Promise<void> {
  if (!isNativeAndroidApp()) return;

  const slots = [...timetable]
    .sort((a, b) => {
      if (a.dayOfWeek !== b.dayOfWeek) return a.dayOfWeek - b.dayOfWeek;
      return (a.startTime || '').localeCompare(b.startTime || '');
    })
    .map((slot) => ({
      dayOfWeek: Number(slot.dayOfWeek),
      slotType: slot.slotType || 'class',
      subject: slot.subject || '',
      startTime: slot.startTime || '08:30',
      endTime: slot.endTime || '09:30',
      room: slot.room || '',
      color: slot.color || profile.brandColor || DEFAULT_BRAND_COLOR
    }));

  const payload = JSON.stringify({
    updatedAt: Date.now(),
    theme: profile.theme === 'dark' ? 'dark' : 'light',
    brandColor: profile.brandColor || DEFAULT_BRAND_COLOR,
    timeFormat: profile.timeFormat === '12' ? '12' : '24',
    slots
  });

  await VelaWidget.syncTimetable({ payload });
}

export async function clearNativeTimetableWidget(): Promise<void> {
  if (!isNativeAndroidApp()) return;
  await VelaWidget.clearTimetable();
}
