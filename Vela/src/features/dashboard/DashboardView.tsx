import { useEffect, useState } from 'react';
import { GlassButton } from '@/components/liquid-glass';
import { VelaCard } from '@/components/VelaCard';
import { ITEM_TYPE_META, getItemsForDate } from '@/lib/calendar-utils';
import {
  DAY_NAMES_FULL,
  THAI_MONTHS,
  formatDateKey,
  formatTimeDisplay,
  formatYear,
  parseDateKey,
  shiftDateKey
} from '@/lib/thai-calendar';
import type {
  Category,
  Habit,
  ItemType,
  PriorityType,
  TimetableSlot,
  TodoItem,
  UserProfile,
  VelaItem
} from '@/types/vela';

interface DashboardViewProps {
  profile: UserProfile;
  items: VelaItem[];
  categories: Category[];
  habits: Habit[];
  timetable: TimetableSlot[];
  todoItems: TodoItem[];
  onOpenItem: (item: VelaItem) => void;
  onQuickAdd: (dateKey: string, presetType?: ItemType) => void;
  onHideCountdown?: (item: VelaItem) => void;
}

function getPriorityBadge(priority?: PriorityType) {
  if (priority === 'high') {
    return { label: 'มาก', cls: 'bg-red-500 text-white' };
  }
  if (priority === 'low') {
    return { label: 'น้อย', cls: 'bg-emerald-500 text-white' };
  }
  return { label: 'ปานกลาง', cls: 'bg-amber-400 text-neutral-900' };
}

function calcLiveCountdown(item: VelaItem, nowMs: number) {
  const [y, m, d] = (item.startDate || '').split('-').map(Number);
  if (!y || !m || !d) {
    return { years: 0, months: 0, days: 0, hours: 0, minutes: 0, seconds: 0, isPast: false };
  }
  const [hh, mm] =
    !item.allDay && item.startTime ? item.startTime.split(':').map(Number) : [0, 0];
  const target = new Date(y, m - 1, d, hh || 0, mm || 0, 0, 0);
  const now = new Date(nowMs);
  const isPast = now.getTime() >= target.getTime();

  const from = isPast ? target : now;
  const to = isPast ? now : target;

  let cursor = new Date(from.getTime());
  let years = 0;
  while (true) {
    const next = new Date(
      cursor.getFullYear() + 1,
      cursor.getMonth(),
      cursor.getDate(),
      cursor.getHours(),
      cursor.getMinutes(),
      cursor.getSeconds()
    );
    if (next.getTime() <= to.getTime()) {
      years += 1;
      cursor = next;
    } else {
      break;
    }
  }

  let months = 0;
  while (true) {
    const next = new Date(
      cursor.getFullYear(),
      cursor.getMonth() + 1,
      cursor.getDate(),
      cursor.getHours(),
      cursor.getMinutes(),
      cursor.getSeconds()
    );
    if (next.getTime() <= to.getTime()) {
      months += 1;
      cursor = next;
    } else {
      break;
    }
  }

  const remSec = Math.max(0, Math.floor((to.getTime() - cursor.getTime()) / 1000));
  const days = Math.floor(remSec / 86400);
  const hours = Math.floor((remSec % 86400) / 3600);
  const minutes = Math.floor((remSec % 3600) / 60);
  const seconds = remSec % 60;

  return { years, months, days, hours, minutes, seconds, isPast };
}

export function DashboardView({
  profile,
  items,
  categories,
  habits,
  timetable,
  todoItems,
  onOpenItem,
  onQuickAdd,
  onHideCountdown
}: DashboardViewProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const countdowns = items.filter((i) => i.type === 'countdown' && !i.completed);

  useEffect(() => {
    if (countdowns.length === 0) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [countdowns.length]);

  const today = new Date();
  const todayKey = formatDateKey(today);
  const todayItems = getItemsForDate(items, todayKey);
  const pendingTasks =
    items.filter((i) => i.type === 'task' && !i.completed).length +
    todoItems.filter((t) => !t.completed).length;
  const todayClasses = timetable.filter((s) => Number(s.dayOfWeek) === today.getDay());
  const todayHabits = habits.filter(
    (h) =>
      !Array.isArray(h.targetDays) ||
      h.targetDays.length === 0 ||
      h.targetDays.includes(today.getDay())
  );
  const habitsDoneToday = todayHabits.filter((h) => h.logs && h.logs[todayKey]).length;

  const weekItems: Array<{ dateKey: string; item: VelaItem }> = [];
  for (let i = 0; i < 7; i++) {
    const k = shiftDateKey(todayKey, i);
    for (const item of getItemsForDate(items, k)) {
      weekItems.push({ dateKey: k, item });
    }
  }

  const getCategoryColor = (id: string) =>
    categories.find((c) => c.id === id)?.color || profile.brandColor || '#FF6411';

  const stats = [
    { label: 'รายการวันนี้', value: String(todayItems.length), icon: 'today' },
    { label: 'สัปดาห์นี้ (7 วัน)', value: String(weekItems.length), icon: 'date_range' },
    { label: 'งานค้างทั้งหมด', value: String(pendingTasks), icon: 'check_box' },
    { label: 'พฤติกรรมวันนี้', value: `${habitsDoneToday}/${todayHabits.length}`, icon: 'local_fire_department' }
  ];

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold thai-text">
          ภาพรวมวันนี้ • {DAY_NAMES_FULL[today.getDay()]}ที่ {today.getDate()}{' '}
          {THAI_MONTHS[today.getMonth()]} {formatYear(today.getFullYear(), profile.yearFormat)}
        </h2>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((st) => (
          <VelaCard key={st.label} className="p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400">{st.label}</div>
              <div className="text-2xl font-bold mt-0.5">{st.value}</div>
            </div>
            <span className="material-symbols-outlined text-2xl text-brand">{st.icon}</span>
          </VelaCard>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <VelaCard className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-base">กิจกรรมและงานวันนี้</h3>
            <GlassButton size="sm" onClick={() => onQuickAdd(todayKey, 'event')}>
              + เพิ่มรายการ
            </GlassButton>
          </div>
          {todayItems.length === 0 ? (
            <p className="text-sm text-neutral-400 py-5 text-center">วันนี้ยังไม่มีรายการ</p>
          ) : (
            <div className="space-y-2">
              {todayItems.map((item) => {
                const meta = ITEM_TYPE_META[item.type] || ITEM_TYPE_META.event;
                const pBadge = item.type !== 'note' ? getPriorityBadge(item.priority) : null;
                return (
                  <div
                    key={item.id}
                    onClick={() => onOpenItem(item)}
                    className="relative p-2.5 rounded-xl border border-neutral-200/80 dark:border-white/10 hover:border-brand cursor-pointer flex items-center justify-between gap-2 transition"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-6 h-6 rounded-md flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: getCategoryColor(item.categoryId) }}
                      >
                        <span className="material-symbols-outlined text-[14px]">{meta.icon}</span>
                      </span>
                      <span
                        className={`text-sm thai-truncate min-w-0 flex-1 ${
                          item.completed ? 'line-through text-neutral-400' : 'font-medium'
                        }`}
                      >
                        {item.title}
                      </span>
                      {pBadge && (
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold shrink-0 ${pBadge.cls}`}
                        >
                          {pBadge.label}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-neutral-400 shrink-0">
                      {!item.allDay && item.startTime
                        ? formatTimeDisplay(item.startTime, profile.timeFormat)
                        : 'ตลอดวัน'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </VelaCard>

        <VelaCard className="p-4">
          <h3 className="font-bold text-base mb-3">ตารางเรียนวันนี้</h3>
          {todayClasses.length === 0 ? (
            <p className="text-sm text-neutral-400 py-5 text-center">ไม่มีคาบเรียนในวันนี้</p>
          ) : (
            <div className="space-y-2">
              {todayClasses.map((slot) => {
                const isSpecial = slot.slotType === 'lunch' || slot.slotType === 'free';
                return (
                  <div
                    key={slot.id}
                    className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                      isSpecial
                        ? 'border-dashed border-neutral-300 dark:border-neutral-700 bg-neutral-50/70 dark:bg-neutral-900/50'
                        : 'border-neutral-200/80 dark:border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-1.5 h-8 rounded-full shrink-0"
                        style={{
                          backgroundColor:
                            slot.slotType === 'free' ? '#A3A3A3' : slot.color || profile.brandColor
                        }}
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold thai-truncate">{slot.subject}</div>
                        {slot.room && (
                          <div className="text-xs text-neutral-500 thai-truncate">{slot.room}</div>
                        )}
                      </div>
                    </div>
                    <span className="text-xs font-medium text-neutral-500 shrink-0">
                      {formatTimeDisplay(slot.startTime, profile.timeFormat)} -{' '}
                      {formatTimeDisplay(slot.endTime, profile.timeFormat)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </VelaCard>

        <VelaCard className="p-4">
          <h3 className="font-bold text-base mb-3">แผนในอีก 7 วันข้างหน้า</h3>
          {weekItems.length === 0 ? (
            <p className="text-sm text-neutral-400 py-5 text-center">สัปดาห์นี้ยังว่างอยู่</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {weekItems.slice(0, 12).map(({ dateKey, item }, idx) => {
                const d = parseDateKey(dateKey);
                const meta = ITEM_TYPE_META[item.type] || ITEM_TYPE_META.event;
                return (
                  <div
                    key={`${item.id}_${dateKey}_${idx}`}
                    onClick={() => onOpenItem(item)}
                    className="p-2 rounded-xl border border-neutral-200/80 dark:border-white/10 hover:border-brand cursor-pointer flex items-center justify-between gap-2 transition"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="material-symbols-outlined text-[15px] text-brand shrink-0">
                        {meta.icon}
                      </span>
                      <span className="text-sm thai-truncate min-w-0 flex-1">{item.title}</span>
                    </div>
                    <span className="text-xs text-neutral-500 shrink-0">
                      {d.getDate()} {THAI_MONTHS[d.getMonth()]}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </VelaCard>

        <VelaCard className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-base">นับถอยหลังวันสำคัญ</h3>
            <GlassButton size="sm" onClick={() => onQuickAdd(todayKey, 'countdown')}>
              + เพิ่มนับถอยหลัง
            </GlassButton>
          </div>
          {countdowns.length === 0 ? (
            <p className="text-sm text-neutral-400 py-5 text-center">ยังไม่มีรายการนับถอยหลัง</p>
          ) : (
            <div className="space-y-3">
              {countdowns.map((cd) => {
                const bd = calcLiveCountdown(cd, nowMs);
                const units: Array<{ val: string; label: string }> = [];
                if (bd.years > 0) units.push({ val: String(bd.years), label: 'ปี' });
                if (bd.years > 0 || bd.months > 0) {
                  units.push({ val: String(bd.months), label: 'เดือน' });
                }
                if (bd.years > 0 || bd.months > 0 || bd.days > 0) {
                  units.push({ val: String(bd.days), label: 'วัน' });
                }
                units.push(
                  { val: String(bd.hours).padStart(2, '0'), label: 'ชั่วโมง' },
                  { val: String(bd.minutes).padStart(2, '0'), label: 'นาที' },
                  { val: String(bd.seconds).padStart(2, '0'), label: 'วินาที' }
                );

                const gridCols =
                  units.length === 3
                    ? 'grid-cols-3'
                    : units.length === 4
                      ? 'grid-cols-4'
                      : units.length === 5
                        ? 'grid-cols-5'
                        : 'grid-cols-3 sm:grid-cols-6';

                return (
                  <div
                    key={cd.id}
                    onClick={() => onOpenItem(cd)}
                    className="p-3 rounded-xl border border-neutral-200/80 dark:border-white/10 hover:border-brand cursor-pointer transition"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="material-symbols-outlined text-[18px] text-brand shrink-0">
                          hourglass_top
                        </span>
                        <span className="text-sm font-bold thai-truncate">{cd.title}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] text-neutral-400">
                          {bd.isPast ? 'ผ่านมาแล้ว' : 'เหลือเวลา'}
                        </span>
                        {bd.isPast && (
                          <button
                            type="button"
                            title="ซ่อนรายการนับถอยหลัง"
                            onClick={(e) => {
                              e.stopPropagation();
                              onHideCountdown?.(cd);
                            }}
                            className="text-neutral-400 hover:text-brand flex items-center transition"
                          >
                            <span className="material-symbols-outlined text-[16px]">
                              visibility_off
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                    <div className={`grid ${gridCols} gap-1.5 text-center`}>
                      {units.map((u) => (
                        <div
                          key={u.label}
                          className="py-1.5 px-1 rounded-lg bg-neutral-100/80 dark:bg-white/5 border border-neutral-200/70 dark:border-white/10"
                        >
                          <div className="text-base font-bold text-brand leading-tight tabular-nums">
                            {u.val}
                          </div>
                          <div className="text-[10px] text-neutral-500">{u.label}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </VelaCard>
      </div>
    </div>
  );
}
