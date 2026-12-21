import { useEffect, useState, type FormEvent } from 'react';
import { GlassButton, GlassSlideToConfirm, GlassTabs } from '@/components/liquid-glass';
import { Checkbox } from '@/components/liquid-glass/controls/Checkbox';
import { GlassDateReel } from '@/components/liquid-glass/glass-date-reel';
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogFooter,
  GlassDialogTitle
} from '@/components/liquid-glass/glass-dialog';
import { GlassInput } from '@/components/liquid-glass/glass-input';
import { GlassSelect } from '@/components/liquid-glass/glass-select';
import { toast } from '@/components/liquid-glass/glass-toast';
import { REMINDER_PRESETS } from '@/lib/config';
import { ITEM_TYPE_META, formatReminderLabel, sanitizeUrl } from '@/lib/calendar-utils';
import type { Category, ItemType, PriorityType, RecurrenceType, VelaItem } from '@/types/vela';

interface ItemModalProps {
  open: boolean;
  existing: VelaItem | null;
  presetType: ItemType;
  selectedDate: string;
  categories: Category[];
  defaultReminders: number[];
  timeFormat: '24' | '12';
  brandColor: string;
  onClose: () => void;
  onSave: (itemId: string | null, data: Partial<Omit<VelaItem, 'id'>>) => Promise<void>;
  onDelete: (itemId: string) => Promise<void>;
  onCreateCategory: () => void;
}

const MODAL_TYPES: Array<Exclude<ItemType, 'task'>> = ['event', 'note', 'countdown'];

const RECURRENCE_OPTIONS = [
  { value: 'none', label: 'ไม่ซ้ำ' },
  { value: 'daily', label: 'ทุกวัน' },
  { value: 'weekly', label: 'ทุกสัปดาห์' },
  { value: 'monthly', label: 'ทุกเดือน' },
  { value: 'yearly', label: 'ทุกปี' }
];

const PRIORITY_OPTIONS = [
  {
    value: 'low',
    label: (
      <span className="inline-flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
        <span>น้อย</span>
      </span>
    )
  },
  {
    value: 'medium',
    label: (
      <span className="inline-flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
        <span>ปานกลาง</span>
      </span>
    )
  },
  {
    value: 'high',
    label: (
      <span className="inline-flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-full bg-red-500 shrink-0" />
        <span>มาก</span>
      </span>
    )
  }
];

function normalizePriority(p?: PriorityType): 'low' | 'medium' | 'high' {
  if (p === 'low' || p === 'high' || p === 'medium') return p;
  return 'medium';
}

export function ItemModal({
  open,
  existing,
  presetType,
  selectedDate,
  categories,
  defaultReminders,
  timeFormat,
  brandColor,
  onClose,
  onSave,
  onDelete,
  onCreateCategory
}: ItemModalProps) {
  const [type, setType] = useState<Exclude<ItemType, 'task'>>('event');
  const [title, setTitle] = useState('');
  const [allDay, setAllDay] = useState(true);
  const [recurrence, setRecurrence] = useState<RecurrenceType>('none');
  const [startDate, setStartDate] = useState(selectedDate);
  const [startTime, setStartTime] = useState('09:00');
  const [endDate, setEndDate] = useState(selectedDate);
  const [endTime, setEndTime] = useState('10:00');
  const [categoryId, setCategoryId] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [location, setLocation] = useState('');
  const [link, setLink] = useState('');
  const [reminders, setReminders] = useState<number[]>([15]);
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customMin, setCustomMin] = useState('');
  const [details, setDetails] = useState('');

  useEffect(() => {
    if (!open) return;
    if (existing) {
      const normalizedType = existing.type === 'task' ? 'event' : existing.type || 'event';
      setType(normalizedType);
      setTitle(existing.title || '');
      setAllDay(Boolean(existing.allDay));
      setRecurrence(existing.recurrence || 'none');
      setStartDate(existing.startDate || selectedDate);
      setStartTime(existing.startTime || '09:00');
      setEndDate(existing.endDate || existing.startDate || selectedDate);
      setEndTime(existing.endTime || '10:00');
      setCategoryId(existing.categoryId || '');
      setPriority(normalizePriority(existing.priority));
      setLocation(existing.location || '');
      setLink(existing.link || '');
      setReminders(
        Array.isArray(existing.reminders) ? [...existing.reminders] : [...defaultReminders]
      );
      setDetails(existing.details || '');
    } else {
      const safePreset = presetType === 'task' ? 'event' : presetType;
      setType(safePreset);
      setTitle('');
      setAllDay(true);
      setRecurrence('none');
      setStartDate(selectedDate);
      setStartTime('09:00');
      setEndDate(selectedDate);
      setEndTime('10:00');
      setCategoryId('');
      setPriority('medium');
      setLocation('');
      setLink('');
      setReminders([...defaultReminders]);
      setDetails('');
    }
    setShowCustomInput(false);
    setCustomMin('');
  }, [open, existing, presetType, selectedDate, defaultReminders]);

  const isEvent = type === 'event';
  const isNote = type === 'note';
  const isCountdown = type === 'countdown';
  const hourCycle: 12 | 24 = timeFormat === '12' ? 12 : 24;

  const reminderDropdownOptions = [
    ...REMINDER_PRESETS.filter((p) => !reminders.includes(p.minutes)).map((p) => ({
      value: String(p.minutes),
      label: p.label
    })),
    { value: '__custom__', label: '+ กำหนดเวลาเอง (นาที)...' }
  ];

  const categoryOptions = [
    { value: '__none__', label: 'ไม่มีหมวดหมู่' },
    ...categories.map((cat) => ({ value: cat.id, label: cat.name }))
  ];

  const removeReminder = (min: number) => {
    setReminders((prev) => prev.filter((v) => v !== min));
  };

  const addCustomReminder = () => {
    const val = parseInt(customMin, 10);
    if (!Number.isFinite(val) || val < 1) return;
    if (!reminders.includes(val)) {
      setReminders((prev) => [...prev, val].sort((a, b) => a - b));
    }
    setCustomMin('');
    setShowCustomInput(false);
  };

  const handleStartReelChange = (val: string | null) => {
    if (!val) return;
    if (val.includes('T')) {
      const [d, t] = val.split('T');
      if (d) setStartDate(d);
      if (t) setStartTime(t.slice(0, 5));
    } else {
      setStartDate(val.slice(0, 10));
    }
  };

  const handleEndReelChange = (val: string | null) => {
    if (!val) return;
    if (val.includes('T')) {
      const [d, t] = val.split('T');
      if (d) setEndDate(d);
      if (t) setEndTime(t.slice(0, 5));
    } else {
      setEndDate(val.slice(0, 10));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const finalAllDay = isNote ? true : allDay;
    const payload: Partial<Omit<VelaItem, 'id'>> = {
      type,
      title: title.trim(),
      allDay: finalAllDay,
      recurrence: isNote || isCountdown ? 'none' : recurrence,
      startDate,
      startTime: finalAllDay ? '' : startTime,
      endDate: isEvent ? endDate || startDate : startDate,
      endTime: isEvent && !finalAllDay ? endTime : '',
      categoryId,
      priority: isNote ? 'low' : priority,
      location: isEvent ? location.trim() : '',
      link: sanitizeUrl(link),
      reminders: isNote ? [] : reminders,
      details: details.trim(),
      updatedAt: Date.now()
    };
    if (!existing) {
      payload.completed = false;
      payload.createdAt = Date.now();
    }
    await onSave(existing ? existing.id : null, payload);
    toast.success(existing ? 'อัปเดตรายการแล้ว' : 'เพิ่มรายการแล้ว');
    onClose();
  };

  const titleLabel =
    type === 'note'
      ? 'หัวข้อโน้ต'
      : type === 'countdown'
        ? 'ชื่อวันสำคัญที่นับถอยหลัง'
        : 'ชื่อกิจกรรม';

  const startLabel =
    type === 'note' ? 'วันที่บันทึก' : type === 'countdown' ? 'วันเป้าหมาย' : 'เริ่ม';

  const reelMode: 'date' | 'datetime' = isNote || allDay ? 'date' : 'datetime';
  const startReelVal =
    reelMode === 'datetime' ? `${startDate}T${startTime || '09:00'}` : startDate;
  const endReelVal =
    reelMode === 'datetime' ? `${endDate || startDate}T${endTime || '10:00'}` : endDate || startDate;

  return (
    <GlassDialog open={open} onOpenChange={(next) => !next && onClose()}>
      <GlassDialogContent className="w-[min(34rem,calc(100%-1.5rem))] max-h-[90dvh]">
        <GlassDialogTitle className="shrink-0">
          {existing ? 'แก้ไขรายการ' : 'เพิ่มรายการ'}
        </GlassDialogTitle>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-auto flex-col gap-4">
          <div className="min-h-0 flex-auto max-h-[calc(90dvh-11rem)] overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y px-3 py-1 -mx-3 space-y-4">
            <div className="flex justify-center">
              <GlassTabs
                aria-label="ประเภทรายการ"
                value={type}
                onValueChange={(v) => {
                  if (v === 'event' || v === 'note' || v === 'countdown') setType(v);
                }}
                options={MODAL_TYPES.map((t) => ({
                  value: t,
                  label: ITEM_TYPE_META[t].label,
                  icon: (
                    <span className="material-symbols-outlined text-[16px]">
                      {ITEM_TYPE_META[t].icon}
                    </span>
                  )
                }))}
              />
            </div>

            <div>
              <label className="block text-xs text-neutral-500 mb-1.5">{titleLabel}</label>
              <GlassInput
                type="text"
                required
                value={title}
                onValueChange={setTitle}
                placeholder={titleLabel}
                clearLabel="ล้างข้อความ"
                className="w-full"
              />
            </div>

            {!isNote && (
              <div className="flex flex-wrap items-end justify-between gap-3 pl-1">
                <Checkbox
                  label="ตลอดวัน"
                  size="sm"
                  color={brandColor}
                  checked={allDay}
                  onChange={setAllDay}
                />
                {!isCountdown && (
                  <GlassSelect
                    label="เกิดซ้ำ"
                    className="w-40"
                    value={recurrence}
                    onValueChange={(v) => v && setRecurrence(v as RecurrenceType)}
                    options={RECURRENCE_OPTIONS}
                  />
                )}
              </div>
            )}

            <div className="space-y-3">
              <div className="p-3 rounded-2xl border border-neutral-200/80 dark:border-white/10 bg-white/40 dark:bg-white/5">
                <label className="block text-xs font-semibold text-neutral-500 mb-2">
                  {startLabel}
                </label>
                <div className="flex justify-center">
                  <GlassDateReel
                    key={`start_${reelMode}_${existing?.id || 'new'}`}
                    aria-label={startLabel}
                    mode={reelMode}
                    hourCycle={hourCycle}
                    minuteStep={5}
                    value={startReelVal}
                    onValueChange={handleStartReelChange}
                  />
                </div>
              </div>

              {isEvent && (
                <div className="p-3 rounded-2xl border border-neutral-200/80 dark:border-white/10 bg-white/40 dark:bg-white/5">
                  <label className="block text-xs font-semibold text-neutral-500 mb-2">สิ้นสุด</label>
                  <div className="flex justify-center">
                    <GlassDateReel
                      key={`end_${reelMode}_${existing?.id || 'new'}`}
                      aria-label="สิ้นสุด"
                      mode={reelMode}
                      hourCycle={hourCycle}
                      minuteStep={5}
                      value={endReelVal}
                      onValueChange={handleEndReelChange}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex items-end gap-2">
                <GlassSelect
                  label="หมวดหมู่"
                  className="flex-1 w-full"
                  value={categoryId || '__none__'}
                  onValueChange={(v) => setCategoryId(!v || v === '__none__' ? '' : v)}
                  options={categoryOptions}
                />
                <GlassButton
                  type="button"
                  size="lg"
                  className="w-12 !px-0 shrink-0"
                  aria-label="เพิ่มหมวดหมู่"
                  onClick={onCreateCategory}
                >
                  <span className="material-symbols-outlined text-[20px]">add</span>
                </GlassButton>
              </div>

              {!isNote && (
                <GlassSelect
                  label="ความสำคัญ"
                  className="w-full"
                  value={priority}
                  onValueChange={(v) => {
                    if (v === 'low' || v === 'medium' || v === 'high') setPriority(v);
                  }}
                  options={PRIORITY_OPTIONS}
                />
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {isEvent && (
                <div>
                  <label className="block text-xs text-neutral-500 mb-1.5">สถานที่</label>
                  <GlassInput
                    type="text"
                    value={location}
                    onValueChange={setLocation}
                    placeholder="ระบุสถานที่"
                    clearLabel="ล้างสถานที่"
                    className="w-full"
                    start={<span className="material-symbols-outlined text-[18px]">location_on</span>}
                  />
                </div>
              )}
              <div className={isEvent ? '' : 'sm:col-span-2'}>
                <label className="block text-xs text-neutral-500 mb-1.5">ลิงก์แนบ (https://...)</label>
                <GlassInput
                  type="url"
                  value={link}
                  onValueChange={setLink}
                  placeholder="https://..."
                  clearLabel="ล้างลิงก์"
                  className="w-full"
                  start={<span className="material-symbols-outlined text-[18px]">link</span>}
                />
              </div>
            </div>

            {!isNote && (
              <div className="space-y-2">
                <GlassSelect
                  label="แจ้งเตือนล่วงหน้า"
                  placeholder="เลือกเพิ่มเวลาแจ้งเตือน..."
                  className="w-full"
                  value={null}
                  onValueChange={(v) => {
                    if (!v) return;
                    if (v === '__custom__') {
                      setShowCustomInput(true);
                      return;
                    }
                    const num = Number(v);
                    if (Number.isFinite(num) && !reminders.includes(num)) {
                      setReminders((prev) => [...prev, num].sort((a, b) => a - b));
                    }
                  }}
                  options={reminderDropdownOptions}
                />

                {showCustomInput && (
                  <div className="flex items-center gap-2 pt-1">
                    <GlassInput
                      type="number"
                      size="sm"
                      min={1}
                      max={43200}
                      clearable={false}
                      value={customMin}
                      onValueChange={setCustomMin}
                      placeholder="จำนวนนาที"
                      className="w-36"
                    />
                    <GlassButton
                      type="button"
                      size="sm"
                      material="tinted"
                      className="bg-brand text-white"
                      onClick={addCustomReminder}
                    >
                      เพิ่ม
                    </GlassButton>
                    <GlassButton type="button" size="sm" onClick={() => setShowCustomInput(false)}>
                      ยกเลิก
                    </GlassButton>
                  </div>
                )}

                {reminders.length === 0 ? (
                  <p className="text-xs text-neutral-400">ไม่แจ้งเตือน</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {reminders.map((min) => (
                      <span
                        key={min}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-brand/15 text-brand border border-brand/30"
                      >
                        <span>{formatReminderLabel(min)}</span>
                        <button
                          type="button"
                          aria-label={`ลบแจ้งเตือน ${formatReminderLabel(min)}`}
                          onClick={() => removeReminder(min)}
                          className="hover:opacity-70 flex items-center"
                        >
                          <span className="material-symbols-outlined text-[14px]">close</span>
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs text-neutral-500 mb-1.5">
                {isNote ? 'เนื้อหาโน้ต' : 'รายละเอียดเพิ่มเติม'}
              </label>
              <textarea
                rows={isNote ? 5 : 3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-neutral-300/80 dark:border-white/15 bg-white/60 dark:bg-white/5 text-sm focus:outline-none focus:border-brand"
              />
            </div>

            {existing && (
              <div className="pt-2 border-t border-neutral-200/70 dark:border-white/10">
                <GlassSlideToConfirm
                  size="sm"
                  fillClassName="bg-red-500 text-white"
                  pendingLabel="กำลังลบ..."
                  successLabel="ลบเรียบร้อย"
                  onConfirm={async () => {
                    await onDelete(existing.id);
                    toast.success('ลบรายการแล้ว');
                    onClose();
                  }}
                >
                  เลื่อนเพื่อลบรายการนี้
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
  );
}
