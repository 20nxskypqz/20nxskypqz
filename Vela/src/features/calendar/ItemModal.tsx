import { useEffect, useState, type FormEvent } from 'react';
import { GlassButton } from '@/components/liquid-glass';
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
  onClose: () => void;
  onSave: (itemId: string | null, data: Partial<Omit<VelaItem, 'id'>>) => Promise<void>;
  onDelete: (itemId: string) => Promise<void>;
  onCreateCategory: () => Promise<void>;
}

const TYPES: ItemType[] = ['event', 'task', 'note', 'countdown'];

export function ItemModal({
  open,
  existing,
  presetType,
  selectedDate,
  categories,
  defaultReminders,
  onClose,
  onSave,
  onDelete,
  onCreateCategory
}: ItemModalProps) {
  const [type, setType] = useState<ItemType>('event');
  const [title, setTitle] = useState('');
  const [allDay, setAllDay] = useState(true);
  const [recurrence, setRecurrence] = useState<RecurrenceType>('none');
  const [startDate, setStartDate] = useState(selectedDate);
  const [startTime, setStartTime] = useState('09:00');
  const [endDate, setEndDate] = useState(selectedDate);
  const [endTime, setEndTime] = useState('10:00');
  const [categoryId, setCategoryId] = useState('');
  const [priority, setPriority] = useState<PriorityType>('normal');
  const [location, setLocation] = useState('');
  const [link, setLink] = useState('');
  const [reminders, setReminders] = useState<number[]>([15]);
  const [customMin, setCustomMin] = useState('');
  const [details, setDetails] = useState('');

  useEffect(() => {
    if (!open) return;
    if (existing) {
      setType(existing.type || 'event');
      setTitle(existing.title || '');
      setAllDay(Boolean(existing.allDay));
      setRecurrence(existing.recurrence || 'none');
      setStartDate(existing.startDate || selectedDate);
      setStartTime(existing.startTime || '09:00');
      setEndDate(existing.endDate || existing.startDate || selectedDate);
      setEndTime(existing.endTime || '10:00');
      setCategoryId(existing.categoryId || '');
      setPriority(existing.priority || 'normal');
      setLocation(existing.location || '');
      setLink(existing.link || '');
      setReminders(Array.isArray(existing.reminders) ? [...existing.reminders] : [...defaultReminders]);
      setDetails(existing.details || '');
    } else {
      setType(presetType);
      setTitle('');
      setAllDay(true);
      setRecurrence('none');
      setStartDate(selectedDate);
      setStartTime('09:00');
      setEndDate(selectedDate);
      setEndTime('10:00');
      setCategoryId('');
      setPriority('normal');
      setLocation('');
      setLink('');
      setReminders([...defaultReminders]);
      setDetails('');
    }
    setCustomMin('');
  }, [open, existing, presetType, selectedDate, defaultReminders]);

  if (!open) return null;

  const isEvent = type === 'event';
  const isNote = type === 'note';
  const isCountdown = type === 'countdown';

  const presetMinutes = REMINDER_PRESETS.map((p) => p.minutes as number);
  const allReminderOptions = [
    ...presetMinutes,
    ...reminders.filter((m) => !presetMinutes.includes(m)).sort((a, b) => a - b)
  ];

  const toggleReminder = (min: number) => {
    setReminders((prev) =>
      prev.includes(min) ? prev.filter((v) => v !== min) : [...prev, min].sort((a, b) => a - b)
    );
  };

  const addCustomReminder = () => {
    const val = parseInt(customMin, 10);
    if (!Number.isFinite(val) || val < 1) return;
    if (!reminders.includes(val)) {
      setReminders((prev) => [...prev, val].sort((a, b) => a - b));
    }
    setCustomMin('');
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
      priority: isNote ? 'normal' : priority,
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
    onClose();
  };

  const titleLabel =
    type === 'task'
      ? 'สิ่งที่ต้องทำ'
      : type === 'note'
        ? 'หัวข้อโน้ต'
        : type === 'countdown'
          ? 'ชื่อวันสำคัญที่นับถอยหลัง'
          : 'ชื่อกิจกรรม';

  const startLabel =
    type === 'task'
      ? 'กำหนดส่ง'
      : type === 'note'
        ? 'วันที่บันทึก'
        : type === 'countdown'
          ? 'วันเป้าหมาย'
          : 'เริ่ม';

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-lg rounded-3xl bg-white/90 dark:bg-neutral-900/90 backdrop-blur-2xl border border-white/70 dark:border-white/15 p-5 my-auto shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold">{existing ? 'แก้ไขรายการ' : 'เพิ่มรายการ'}</h3>
          <GlassButton size="sm" className="w-8 !px-0" aria-label="ปิด" onClick={onClose}>
            <span className="material-symbols-outlined text-[18px]">close</span>
          </GlassButton>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-4 gap-2">
            {TYPES.map((t) => {
              const meta = ITEM_TYPE_META[t];
              const active = type === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`py-2 px-1 rounded-2xl text-xs font-medium border flex flex-col items-center gap-1 transition ${
                    active
                      ? 'bg-brand text-white border-brand'
                      : 'border-neutral-300 dark:border-white/15 hover:border-brand'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">{meta.icon}</span>
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>

          <div>
            <label className="block text-xs text-neutral-500 mb-1">{titleLabel}</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-neutral-300 dark:border-white/15 bg-white/70 dark:bg-white/5 text-sm focus:outline-none focus:border-brand"
            />
          </div>

          {!isNote && (
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={allDay}
                  onChange={(e) => setAllDay(e.target.checked)}
                  className="accent-brand w-4 h-4"
                />
                <span>ตลอดวัน</span>
              </label>
              {!isCountdown && (
                <div className="flex items-center gap-1.5 ml-auto">
                  <label className="text-xs text-neutral-500">เกิดซ้ำ</label>
                  <select
                    value={recurrence}
                    onChange={(e) => setRecurrence(e.target.value as RecurrenceType)}
                    className="h-9 px-2.5 rounded-xl border border-neutral-300 dark:border-white/15 bg-white dark:bg-neutral-900 text-xs"
                  >
                    <option value="none">ไม่ซ้ำ</option>
                    <option value="daily">ทุกวัน</option>
                    <option value="weekly">ทุกสัปดาห์</option>
                    <option value="monthly">ทุกเดือน</option>
                    <option value="yearly">ทุกปี</option>
                  </select>
                </div>
              )}
            </div>
          )}

          <div className={`grid grid-cols-1 gap-3 ${isEvent ? 'sm:grid-cols-2' : ''}`}>
            <div>
              <label className="block text-xs text-neutral-500 mb-1">{startLabel}</label>
              <div className="flex gap-1.5">
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-neutral-300 dark:border-white/15 bg-white/70 dark:bg-white/5 text-sm"
                />
                {!isNote && !allDay && (
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-28 px-2 py-2 rounded-xl border border-neutral-300 dark:border-white/15 bg-white/70 dark:bg-white/5 text-sm"
                  />
                )}
              </div>
            </div>
            {isEvent && (
              <div>
                <label className="block text-xs text-neutral-500 mb-1">สิ้นสุด</label>
                <div className="flex gap-1.5">
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-neutral-300 dark:border-white/15 bg-white/70 dark:bg-white/5 text-sm"
                  />
                  {!allDay && (
                    <input
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-28 px-2 py-2 rounded-xl border border-neutral-300 dark:border-white/15 bg-white/70 dark:bg-white/5 text-sm"
                    />
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-neutral-500 mb-1">หมวดหมู่</label>
              <div className="flex gap-1.5">
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full h-10 px-2.5 rounded-xl border border-neutral-300 dark:border-white/15 bg-white dark:bg-neutral-900 text-sm"
                >
                  <option value="">ไม่มีหมวดหมู่</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={onCreateCategory}
                  className="px-3 rounded-xl border border-neutral-300 dark:border-white/15 text-sm hover:border-brand"
                >
                  +
                </button>
              </div>
            </div>

            {!isNote && (
              <div>
                <label className="block text-xs text-neutral-500 mb-1">ความสำคัญ</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as PriorityType)}
                  className="w-full h-10 px-2.5 rounded-xl border border-neutral-300 dark:border-white/15 bg-white dark:bg-neutral-900 text-sm"
                >
                  <option value="normal">ปกติ</option>
                  <option value="high">ด่วน</option>
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {isEvent && (
              <div>
                <label className="block text-xs text-neutral-500 mb-1">สถานที่</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-white/15 bg-white/70 dark:bg-white/5 text-sm focus:outline-none focus:border-brand"
                />
              </div>
            )}
            <div className={isEvent ? '' : 'sm:col-span-2'}>
              <label className="block text-xs text-neutral-500 mb-1">ลิงก์แนบ (https://...)</label>
              <input
                type="url"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-white/15 bg-white/70 dark:bg-white/5 text-sm focus:outline-none focus:border-brand"
              />
            </div>
          </div>

          {!isNote && (
            <div>
              <label className="block text-xs text-neutral-500 mb-1.5">
                แจ้งเตือนล่วงหน้า (เลือกได้หลายเวลา)
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {allReminderOptions.map((min) => {
                  const active = reminders.includes(min);
                  return (
                    <button
                      key={min}
                      type="button"
                      onClick={() => toggleReminder(min)}
                      className={`px-2.5 py-1 rounded-lg text-xs border transition ${
                        active
                          ? 'bg-brand text-white border-brand font-semibold'
                          : 'border-neutral-300 dark:border-white/15 hover:border-brand'
                      }`}
                    >
                      {formatReminderLabel(min)}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={43200}
                  value={customMin}
                  onChange={(e) => setCustomMin(e.target.value)}
                  placeholder="กำหนดเอง (นาที)"
                  className="w-36 px-2.5 py-1 rounded-xl border border-neutral-300 dark:border-white/15 bg-white/70 dark:bg-white/5 text-xs"
                />
                <button
                  type="button"
                  onClick={addCustomReminder}
                  className="px-3 py-1 rounded-full border border-neutral-300 dark:border-white/15 text-xs hover:border-brand"
                >
                  + เพิ่มเวลา
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs text-neutral-500 mb-1">
              {isNote ? 'เนื้อหาโน้ต' : 'รายละเอียดเพิ่มเติม'}
            </label>
            <textarea
              rows={isNote ? 6 : 3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-white/15 bg-white/70 dark:bg-white/5 text-sm focus:outline-none focus:border-brand"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            {existing ? (
              <button
                type="button"
                onClick={async () => {
                  await onDelete(existing.id);
                  onClose();
                }}
                className="px-4 h-10 rounded-full text-sm text-brand border border-brand/40 hover:bg-brand hover:text-white transition"
              >
                ลบรายการ
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <GlassButton type="button" onClick={onClose}>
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
  );
}
