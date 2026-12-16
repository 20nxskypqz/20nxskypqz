import type { ItemType, VelaItem } from '@/types/vela';
import {
  DAY_NAMES_FULL,
  THAI_MONTHS,
  formatDateKey,
  formatYear,
  parseDateKey
} from './thai-calendar';

export const ITEM_TYPE_META: Record<ItemType, { label: string; icon: string }> = {
  event: { label: 'กิจกรรม', icon: 'event' },
  task: { label: 'สิ่งที่ต้องทำ', icon: 'check_circle' },
  note: { label: 'โน้ต', icon: 'sticky_note_2' },
  countdown: { label: 'นับถอยหลัง', icon: 'hourglass_top' }
};

export function sanitizeUrl(raw: string): string {
  if (!raw) return '';
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : '';
  } catch {
    return '';
  }
}

export function applyBrandColorToDom(hex: string) {
  const valid = /^#[0-9A-Fa-f]{6}$/.test(hex) ? hex : '#FF6411';
  const clean = valid.slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const sr = Math.min(255, Math.round(r + (255 - r) * 0.14));
  const sg = Math.min(255, Math.round(g + (255 - g) * 0.14));
  const sb = Math.min(255, Math.round(b + (255 - b) * 0.14));

  document.documentElement.style.setProperty('--brand-rgb', `${r} ${g} ${b}`);
  document.documentElement.style.setProperty('--brand-soft-rgb', `${sr} ${sg} ${sb}`);

  const meta = document.getElementById('themeColorMeta') as HTMLMetaElement | null;
  if (meta) meta.content = valid;
  localStorage.setItem('vela_brand_color', valid);
}

export function occursOnDate(item: VelaItem, dateKey: string): boolean {
  if (!item.startDate || dateKey < item.startDate) return false;
  const rec = item.recurrence || 'none';
  if (rec === 'none') {
    const end = item.endDate && item.endDate >= item.startDate ? item.endDate : item.startDate;
    return dateKey >= item.startDate && dateKey <= end;
  }
  if (rec === 'daily') return true;
  const start = parseDateKey(item.startDate);
  const target = parseDateKey(dateKey);
  if (rec === 'weekly') return start.getDay() === target.getDay();
  if (rec === 'monthly') return start.getDate() === target.getDate();
  if (rec === 'yearly') {
    return start.getMonth() === target.getMonth() && start.getDate() === target.getDate();
  }
  return false;
}

export function getItemsForDate(items: VelaItem[], dateKey: string): VelaItem[] {
  return items
    .filter((i) => occursOnDate(i, dateKey))
    .sort((a, b) => {
      if (a.allDay && !b.allDay) return -1;
      if (!a.allDay && b.allDay) return 1;
      return (a.startTime || '').localeCompare(b.startTime || '');
    });
}

export function getWeekStartDate(dateObj: Date, weekStart: 0 | 1): Date {
  const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
  const diff = (d.getDay() - weekStart + 7) % 7;
  d.setDate(d.getDate() - diff);
  return d;
}

export function getCalendarHeaderTitle(
  view: string,
  currentMonth: Date,
  selectedDate: string,
  weekStart: 0 | 1,
  yearFormat: 'be' | 'ad'
): string {
  const focus = parseDateKey(selectedDate);
  if (view === 'month') {
    return `${THAI_MONTHS[currentMonth.getMonth()]} ${formatYear(currentMonth.getFullYear(), yearFormat)}`;
  }
  if (view === 'week') {
    const start = getWeekStartDate(focus, weekStart);
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    if (start.getMonth() === end.getMonth()) {
      return `${start.getDate()} - ${end.getDate()} ${THAI_MONTHS[end.getMonth()]} ${formatYear(end.getFullYear(), yearFormat)}`;
    }
    return `${start.getDate()} ${THAI_MONTHS[start.getMonth()]} - ${end.getDate()} ${THAI_MONTHS[end.getMonth()]} ${formatYear(end.getFullYear(), yearFormat)}`;
  }
  if (view === 'day') {
    return `${DAY_NAMES_FULL[focus.getDay()]}ที่ ${focus.getDate()} ${THAI_MONTHS[focus.getMonth()]} ${formatYear(focus.getFullYear(), yearFormat)}`;
  }
  if (view === 'year') {
    return `ปี ${formatYear(currentMonth.getFullYear(), yearFormat)}`;
  }
  return 'รายการทั้งหมด';
}

export function getCountdownBreakdown(item: VelaItem) {
  const now = new Date();
  const [y, m, d] = item.startDate.split('-').map(Number);
  const [hh, mm] = (!item.allDay && item.startTime ? item.startTime : '00:00')
    .split(':')
    .map(Number);
  const target = new Date(y, m - 1, d, hh, mm, 0);
  const isPast = target <= now;
  const from = isPast ? target : now;
  const to = isPast ? now : target;

  let years = to.getFullYear() - from.getFullYear();
  let months = to.getMonth() - from.getMonth();
  let days = to.getDate() - from.getDate();
  let hours = to.getHours() - from.getHours();
  let minutes = to.getMinutes() - from.getMinutes();

  if (minutes < 0) {
    minutes += 60;
    hours -= 1;
  }
  if (hours < 0) {
    hours += 24;
    days -= 1;
  }
  if (days < 0) {
    const prevMonthDays = new Date(to.getFullYear(), to.getMonth(), 0).getDate();
    days += prevMonthDays;
    months -= 1;
  }
  if (months < 0) {
    months += 12;
    years -= 1;
  }

  return { years, months, days, hours, minutes, isPast };
}

export function formatDurationClock(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatDurationThai(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) return `${h} ชม. ${m} นาที`;
  if (m > 0) return `${m} นาที ${s} วิ`;
  return `${s} วินาที`;
}

export function formatReminderLabel(minutes: number): string {
  if (minutes === 0) return 'เมื่อถึงเวลา';
  if (minutes >= 10080 && minutes % 10080 === 0) return `${minutes / 10080} สัปดาห์`;
  if (minutes >= 1440 && minutes % 1440 === 0) return `${minutes / 1440} วัน`;
  if (minutes >= 60 && minutes % 60 === 0) return `${minutes / 60} ชั่วโมง`;
  return `${minutes} นาที`;
}

export function getTodayKey(): string {
  return formatDateKey(new Date());
}
