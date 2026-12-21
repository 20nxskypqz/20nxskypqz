import { VelaCard } from "@/components/VelaCard";
import { useEffect, useState, type FormEvent } from 'react';
import {
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassSlideToConfirm
} from '@/components/liquid-glass';
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogFooter,
  GlassDialogTitle
} from '@/components/liquid-glass/glass-dialog';
import { GlassInput } from '@/components/liquid-glass/glass-input';
import { toast } from '@/components/liquid-glass/glass-toast';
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
  onModalOpenChange?: (open: boolean) => void;
}

export function HabitsView({
  profile,
  habits,
  weekOffset,
  onShiftWeek,
  onSaveHabit,
  onDeleteHabit,
  onToggleLog,
  onModalOpenChange
}: HabitsViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState(profile.brandColor || '#FF6411');
  const [targetDays, setTargetDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);

  useEffect(() => {
    onModalOpenChange?.(modalOpen);
    return () => onModalOpenChange?.(false);
  }, [modalOpen, onModalOpenChange]);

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
    toast.success(editingId ? 'อัปเดตพฤติกรรมแล้ว' : 'เพิ่มพฤติกรรมแล้ว');
    setModalOpen(false);
  };

  return (
    <>
      <div className={modalOpen ? "hidden" : ""}>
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
          <VelaCard className="p-12 text-center text-sm text-neutral-400">
            ยังไม่มีพฤติกรรมที่ติดตาม กดปุ่มด้านบนเพื่อเริ่มสร้าง
          </VelaCard>
        ) : (
          <VelaCard className="overflow-x-auto p-0">
            <div className="min-w-[560px] divide-y divide-neutral-200/80 dark:divide-white/10">
              <div className="grid grid-cols-12 items-center p-3 bg-neutral-100/50 dark:bg-white/5 text-xs font-semibold text-neutral-500">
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
          </VelaCard>
        )}
      </div>

      <GlassDialog open={modalOpen} onOpenChange={setModalOpen}>
        <GlassDialogContent className="w-[min(26rem,calc(100%-1.5rem))] max-h-[90dvh]">
          <GlassDialogTitle className="shrink-0">
            {editingId ? 'แก้ไขพฤติกรรม' : 'เพิ่มพฤติกรรม'}
          </GlassDialogTitle>

          <form onSubmit={handleSubmit} className="flex min-h-0 flex-auto flex-col gap-4">
            <div className="min-h-0 flex-auto max-h-[calc(90dvh-11rem)] overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y px-3 py-1 -mx-3 space-y-4">
              <div>
                <label className="block text-xs text-neutral-500 mb-1.5">ชื่อพฤติกรรม</label>
                <GlassInput
                  type="text"
                  required
                  value={name}
                  onValueChange={setName}
                  placeholder="เช่น อ่านหนังสือ 30 นาที"
                  clearLabel="ล้างชื่อพฤติกรรม"
                  className="w-full"
                />
              </div>

              <div>
                <label className="block text-xs text-neutral-500 mb-1.5">วันที่ต้องการทำ</label>
                <div className="grid grid-cols-7 gap-1">
                  {DAY_NAMES_SHORT.map((lbl, idx) => {
                    const active = targetDays.includes(idx);
                    return (
                      <GlassButton
                        key={lbl}
                        type="button"
                        size="sm"
                        material={active ? 'tinted' : 'clear'}
                        className={`!px-0 justify-center ${active ? 'bg-brand text-white' : ''}`}
                        onClick={() => toggleDay(idx)}
                      >
                        {lbl}
                      </GlassButton>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs text-neutral-500 mb-1.5">สีประจำรายการ</label>
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-full h-10 rounded-full border border-neutral-300 dark:border-white/15 bg-transparent p-1 cursor-pointer"
                />
              </div>

              {editingId && (
                <div className="pt-2 border-t border-neutral-200/70 dark:border-white/10">
                  <GlassSlideToConfirm
                    size="sm"
                    fillClassName="bg-red-500 text-white"
                    pendingLabel="กำลังลบ..."
                    successLabel="ลบแล้ว"
                    onConfirm={async () => {
                      await onDeleteHabit(editingId);
                      toast.success('ลบพฤติกรรมแล้ว');
                      setModalOpen(false);
                    }}
                  >
                    เลื่อนเพื่อลบพฤติกรรมนี้
                  </GlassSlideToConfirm>
                </div>
              )}
            </div>

            <GlassDialogFooter className="shrink-0">
              <GlassDialogClose>ยกเลิก</GlassDialogClose>
              <GlassButton type="submit" size="lg" material="tinted" className="bg-brand text-white">
                บันทึก
              </GlassButton>
            </GlassDialogFooter>
          </form>
        </GlassDialogContent>
      </GlassDialog>
    </>
  );
}
