import { useState, type FormEvent } from 'react';
import {
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem
} from '@/components/liquid-glass';
import { getWeekStartDate } from '@/lib/calendar-utils';
import {
  DAY_NAMES_SHORT,
  THAI_MONTHS,
  formatDateKey,
  formatYear,
  parseDateKey,
  shiftDateKey
} from '@/lib/thai-calendar';
import type { Habit, UserProfile } from '@/types/vela';

interface HabitsViewProps {
  profile: UserProfile;
  habits: Habit[];
  weekOffset: number;
  onShiftWeek: (delta: number) => void;
  onSaveHabit: (habitId: string | null, data: Partial<Omit<Habit, 'id'>>) => Promise<void>;
  onDeleteHabit: (habitId: string) => Promise<void>;
  onToggleLog: (habit: Habit, dateKey: string) => Promise<void>;
}

export function HabitsView({
  profile,
  habits,
  weekOffset,
  onShiftWeek,
  onSaveHabit,
  onDeleteHabit,
  onToggleLog
}: HabitsViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState(profile.brandColor || '#FF6411');
  const [targetDays, setTargetDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);

  const todayKey = formatDateKey(new Date());
  const baseDate = shiftDateKey(todayKey, weekOffset * 7);
  const weekStartDate = getWeekStartDate(parseDateKey(baseDate), profile.weekStart);

  const days = Array.from({ length: 7 }).map((_, i) => {
    const dt = new Date(
      weekStartDate.getFullYear(),
      weekStartDate.getMonth(),
      weekStartDate.getDate() + i
    );
    return { key: formatDateKey(dt), date: dt };
  });

  const firstD = days[0].date;
  const lastD = days[6].date;
  const rangeText =
    firstD.getMonth() === lastD.getMonth()
      ? `${firstD.getDate()} - ${lastD.getDate()} ${THAI_MONTHS[lastD.getMonth()]} ${formatYear(lastD.getFullYear(), profile.yearFormat)}`
      : `${firstD.getDate()} ${THAI_MONTHS[firstD.getMonth()]} - ${lastD.getDate()} ${THAI_MONTHS[lastD.getMonth()]} ${formatYear(lastD.getFullYear(), profile.yearFormat)}`;

  const openModal = (existing: Habit | null) => {
    if (existing) {
      setEditingId(existing.id);
      setName(existing.name || '');
      setColor(existing.color || profile.brandColor || '#FF6411');
      setTargetDays(
        Array.isArray(existing.targetDays) && existing.targetDays.length > 0
          ? [...existing.targetDays]
          : [0, 1, 2, 3, 4, 5, 6]
      );
    } else {
      setEditingId(null);
      setName('');
      setColor(profile.brandColor || '#FF6411');
      setTargetDays([0, 1, 2, 3, 4, 5, 6]);
    }
    setModalOpen(true);
  };

  const toggleDay = (idx: number) => {
    setTargetDays((prev) => {
      if (prev.includes(idx)) {
        return prev.length > 1 ? prev.filter((d) => d !== idx) : prev;
      }
      return [...prev, idx].sort((a, b) => a - b);
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const payload: Partial<Omit<Habit, 'id'>> = {
      name: name.trim(),
      color,
      targetDays
    };
    if (!editingId) {
      payload.logs = {};
      payload.createdAt = Date.now();
    }
    await onSaveHabit(editingId, payload);
    setModalOpen(false);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-2xl font-bold">พฤติกรรม</h2>
          <p className="text-xs text-neutral-500 mt-0.5">{rangeText}</p>
        </div>

        <div className="flex items-center gap-2">
          <GlassButtonGroup aria-label="เปลี่ยนสัปดาห์">
            <GlassButtonGroupItem aria-label="สัปดาห์ก่อนหน้า" onClick={() => onShiftWeek(-1)}>
              <span className="material-symbols-outlined text-[19px]">chevron_left</span>
            </GlassButtonGroupItem>
            <GlassButtonGroupItem onClick={() => onShiftWeek(0)}>สัปดาห์นี้</GlassButtonGroupItem>
            <GlassButtonGroupItem aria-label="สัปดาห์ถัดไป" onClick={() => onShiftWeek(1)}>
              <span className="material-symbols-outlined text-[19px]">chevron_right</span>
            </GlassButtonGroupItem>
          </GlassButtonGroup>

          <GlassButton
            material="tinted"
            className="bg-brand text-white"
            onClick={() => openModal(null)}
          >
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[18px]">add</span>
              <span>เพิ่มพฤติกรรม</span>
            </span>
          </GlassButton>
        </div>
      </div>

      {habits.length === 0 ? (
        <p className="text-sm text-neutral-400 text-center py-12 border border-dashed border-neutral-300 dark:border-neutral-700 rounded-2xl">
          ยังไม่มีพฤติกรรมที่ติดตาม กดปุ่มด้านบนเพื่อเริ่มสร้าง
        </p>
      ) : (
        <div className="overflow-x-auto border border-neutral-200/80 dark:border-white/10 rounded-2xl bg-white/60 dark:bg-neutral-900/50">
          <div className="min-w-[560px] divide-y divide-neutral-200/80 dark:divide-white/10">
            <div className="grid grid-cols-12 items-center p-3 bg-neutral-100/70 dark:bg-white/5 text-xs font-semibold text-neutral-500">
              <div className="col-span-4">พฤติกรรม</div>
              {days.map((d) => (
                <div
                  key={d.key}
                  className={`col-span-1 text-center ${d.key === todayKey ? 'text-brand font-bold' : ''}`}
                >
                  <div>{DAY_NAMES_SHORT[d.date.getDay()]}</div>
                  <div>{d.date.getDate()}</div>
                </div>
              ))}
              <div className="col-span-1 text-center">สะสม</div>
            </div>

            {habits.map((habit) => {
              const tDays =
                Array.isArray(habit.targetDays) && habit.targetDays.length > 0
                  ? habit.targetDays
                  : [0, 1, 2, 3, 4, 5, 6];
              const totalDone = habit.logs ? Object.values(habit.logs).filter(Boolean).length : 0;

              return (
                <div key={habit.id} className="grid grid-cols-12 items-center p-3">
                  <div
                    onClick={() => openModal(habit)}
                    className="col-span-4 pr-2 cursor-pointer min-w-0"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: habit.color || profile.brandColor }}
                      />
                      <span className="text-sm font-semibold thai-truncate min-w-0 flex-1">
                        {habit.name}
                      </span>
                    </div>
                    <div className="text-[11px] text-neutral-400 pl-5">
                      {tDays.length === 7 ? 'ทุกวัน' : tDays.map((i) => DAY_NAMES_SHORT[i]).join(' ')}
                    </div>
                  </div>

                  {days.map((d) => {
                    const scheduled = tDays.includes(d.date.getDay());
                    const done = Boolean(habit.logs && habit.logs[d.key]);
                    return (
                      <div key={d.key} className="col-span-1 flex justify-center">
                        <button
                          type="button"
                          onClick={() => onToggleLog(habit, d.key)}
                          style={done ? { backgroundColor: habit.color || profile.brandColor } : undefined}
                          className={`w-8 h-8 rounded-lg border flex items-center justify-center transition ${
                            done
                              ? 'text-white border-transparent'
                              : scheduled
                                ? 'border-neutral-300 dark:border-neutral-600 hover:border-brand'
                                : 'border-dashed border-neutral-200 dark:border-neutral-800 opacity-35 hover:opacity-80'
                          }`}
                        >
                          {done && <span className="material-symbols-outlined text-[18px]">check</span>}
                        </button>
                      </div>
                    );
                  })}

                  <div className="col-span-1 text-center text-xs font-bold text-brand">
                    {totalDone} วัน
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white/90 dark:bg-neutral-900/90 backdrop-blur-2xl border border-white/70 dark:border-white/15 p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">
                {editingId ? 'แก้ไขพฤติกรรม' : 'เพิ่มพฤติกรรม'}
              </h3>
              <GlassButton
                size="sm"
                className="w-8 !px-0"
                aria-label="ปิด"
                onClick={() => setModalOpen(false)}
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </GlassButton>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs text-neutral-500 mb-1">ชื่อพฤติกรรม</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="เช่น อ่านหนังสือ 30 นาที"
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-white/15 bg-white/70 dark:bg-white/5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-500 mb-1.5">วันที่ต้องการทำ</label>
                <div className="grid grid-cols-7 gap-1">
                  {DAY_NAMES_SHORT.map((lbl, idx) => {
                    const active = targetDays.includes(idx);
                    return (
                      <button
                        key={lbl}
                        type="button"
                        onClick={() => toggleDay(idx)}
                        className={`py-1.5 rounded-lg text-xs border transition ${
                          active
                            ? 'bg-brand text-white border-brand font-semibold'
                            : 'border-neutral-300 dark:border-white/15'
                        }`}
                      >
                        {lbl}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="block text-xs text-neutral-500 mb-1">สีประจำรายการ</label>
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-full h-10 rounded-xl border border-neutral-300 dark:border-white/15 bg-transparent p-1 cursor-pointer"
                />
              </div>
              <div className="flex items-center justify-between pt-2">
                {editingId ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await onDeleteHabit(editingId);
                      setModalOpen(false);
                    }}
                    className="px-4 h-10 rounded-full text-sm text-brand border border-brand/40"
                  >
                    ลบ
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex gap-2">
                  <GlassButton type="button" onClick={() => setModalOpen(false)}>
                    ยกเลิก
                  </GlassButton>
                  <GlassButton type="submit" material="tinted" className="bg-brand text-white">
                    บันทึก
                  </GlassButton>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}