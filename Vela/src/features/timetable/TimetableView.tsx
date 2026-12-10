import { useState, type FormEvent } from 'react';
import { GlassButton } from '@/components/liquid-glass';
import { Checkbox } from '@/components/liquid-glass/controls/Checkbox';
import { GlassDateReel } from '@/components/liquid-glass/glass-date-reel';
import { GlassSelect } from '@/components/liquid-glass/glass-select';
import { DEFAULT_BRAND_COLOR } from '@/lib/config';
import { DAY_NAMES_FULL, formatTimeDisplay } from '@/lib/thai-calendar';
import type { SlotType, TimetableSlot, UserProfile } from '@/types/vela';

interface TimetableViewProps {
  profile: UserProfile;
  timetable: TimetableSlot[];
  onSaveSlot: (slotId: string | null, data: Omit<TimetableSlot, 'id'>) => Promise<void>;
  onDeleteSlot: (slotId: string) => Promise<void>;
}

const SLOT_TYPE_OPTIONS = [
  { value: 'class', label: 'คาบเรียน' },
  { value: 'lunch', label: 'พักเที่ยง' },
  { value: 'free', label: 'คาบว่าง' }
];

const DAY_OPTIONS = [
  { value: '1', label: 'วันจันทร์' },
  { value: '2', label: 'วันอังคาร' },
  { value: '3', label: 'วันพุธ' },
  { value: '4', label: 'วันพฤหัสบดี' },
  { value: '5', label: 'วันศุกร์' },
  { value: '6', label: 'วันเสาร์' },
  { value: '0', label: 'วันอาทิตย์' }
];

export function TimetableView({
  profile,
  timetable,
  onSaveSlot,
  onDeleteSlot
}: TimetableViewProps) {
  const brandColor = profile.brandColor || DEFAULT_BRAND_COLOR;
  const hourCycle: 12 | 24 = profile.timeFormat === '12' ? 12 : 24;

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [slotType, setSlotType] = useState<SlotType>('class');
  const [monFri, setMonFri] = useState(false);
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [subject, setSubject] = useState('');
  const [startTime, setStartTime] = useState('08:30');
  const [endTime, setEndTime] = useState('09:30');
  const [room, setRoom] = useState('');
  const [color, setColor] = useState(brandColor);

  const openNew = (presetType: SlotType, presetDay = 1, isMonFri = false) => {
    setEditingId(null);
    setSlotType(presetType);
    setMonFri(isMonFri);
    setDayOfWeek(presetDay);
    setRoom('');
    if (presetType === 'lunch') {
      setSubject('พักเที่ยง');
      setStartTime('12:00');
      setEndTime('13:00');
      setColor(brandColor);
    } else if (presetType === 'free') {
      setSubject('คาบว่าง');
      setStartTime('08:30');
      setEndTime('09:30');
      setColor('#737373');
    } else {
      setSubject('');
      setStartTime('08:30');
      setEndTime('09:30');
      setColor(brandColor);
    }
    setModalOpen(true);
  };

  const openEdit = (slot: TimetableSlot) => {
    setEditingId(slot.id);
    setSlotType(slot.slotType || 'class');
    setMonFri(false);
    setDayOfWeek(Number(slot.dayOfWeek));
    setSubject(slot.subject || '');
    setStartTime(slot.startTime || '08:30');
    setEndTime(slot.endTime || '09:30');
    setRoom(slot.room || '');
    setColor(slot.color || brandColor);
    setModalOpen(true);
  };

  const handleTypeChange = (nextType: SlotType) => {
    setSlotType(nextType);
    if (editingId) return;
    if (nextType === 'lunch') {
      setSubject('พักเที่ยง');
      setStartTime('12:00');
      setEndTime('13:00');
      setColor(brandColor);
    } else if (nextType === 'free') {
      setSubject('คาบว่าง');
      setColor('#737373');
    } else if (subject === 'พักเที่ยง' || subject === 'คาบว่าง') {
      setSubject('');
      setColor(brandColor);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const base = {
      slotType,
      subject: subject.trim(),
      startTime,
      endTime,
      room: room.trim(),
      color
    };
    if (!editingId && monFri) {
      for (const d of [1, 2, 3, 4, 5]) {
        await onSaveSlot(null, { ...base, dayOfWeek: d });
      }
    } else {
      await onSaveSlot(editingId, { ...base, dayOfWeek });
    }
    setModalOpen(false);
  };

  const order = profile.weekStart === 1 ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h2 className="text-2xl font-bold">ตารางเรียน</h2>
        <div className="flex flex-wrap items-center gap-2">
          <GlassButton size="sm" onClick={() => openNew('lunch', 1, true)}>
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px] text-brand">restaurant</span>
              <span>พักเที่ยง (จ.-ศ.)</span>
            </span>
          </GlassButton>
          <GlassButton size="sm" onClick={() => openNew('free', 1, false)}>
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px] text-neutral-500">
                event_available
              </span>
              <span>คาบว่าง</span>
            </span>
          </GlassButton>
          <GlassButton
            size="sm"
            material="tinted"
            className="bg-brand text-white"
            onClick={() => openNew('class', 1, false)}
          >
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">add</span>
              <span>เพิ่มคาบเรียน</span>
            </span>
          </GlassButton>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {order.map((dayIdx) => {
          const slots = timetable.filter((s) => Number(s.dayOfWeek) === dayIdx);
          return (
            <div
              key={dayIdx}
              className="p-3.5 rounded-2xl border border-neutral-200/80 dark:border-white/10 bg-white/60 dark:bg-neutral-900/50 flex flex-col gap-2 min-w-0"
            >
              <div className="flex items-center justify-between pb-2 border-b border-neutral-200/80 dark:border-white/10">
                <h3 className={`font-bold text-sm ${dayIdx === 0 ? 'text-brand' : ''}`}>
                  {DAY_NAMES_FULL[dayIdx]}
                </h3>
                <button
                  type="button"
                  onClick={() => openNew('class', dayIdx, false)}
                  className="text-xs text-neutral-400 hover:text-brand"
                >
                  + เพิ่ม
                </button>
              </div>

              {slots.length === 0 ? (
                <p className="text-xs text-neutral-400 py-4 text-center">ว่าง</p>
              ) : (
                slots.map((slot) => {
                  const isLunch = slot.slotType === 'lunch';
                  const isFree = slot.slotType === 'free';
                  return (
                    <div
                      key={slot.id}
                      onClick={() => openEdit(slot)}
                      className={`p-2.5 rounded-xl border hover:border-brand cursor-pointer transition flex items-start gap-2.5 min-w-0 ${
                        isLunch || isFree
                          ? 'border-dashed border-neutral-300 dark:border-neutral-700 bg-neutral-100/60 dark:bg-white/5'
                          : 'border-neutral-200/80 dark:border-white/10'
                      }`}
                    >
                      <span
                        className="w-1.5 self-stretch rounded-full shrink-0"
                        style={{
                          backgroundColor: isFree ? '#A3A3A3' : slot.color || brandColor
                        }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1 min-w-0">
                          {isLunch && (
                            <span className="material-symbols-outlined text-[15px] text-brand shrink-0">
                              restaurant
                            </span>
                          )}
                          {isFree && (
                            <span className="material-symbols-outlined text-[15px] text-neutral-400 shrink-0">
                              event_available
                            </span>
                          )}
                          <div className="text-sm font-semibold thai-truncate min-w-0 flex-1">
                            {slot.subject}
                          </div>
                        </div>
                        <div className="text-xs text-neutral-500">
                          {formatTimeDisplay(slot.startTime, profile.timeFormat)} -{' '}
                          {formatTimeDisplay(slot.endTime, profile.timeFormat)}
                        </div>
                        {slot.room && (
                          <div className="text-xs text-neutral-400 thai-truncate">{slot.room}</div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          );
        })}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-md rounded-3xl bg-white/90 dark:bg-neutral-900/90 backdrop-blur-2xl border border-white/70 dark:border-white/15 p-5 my-auto shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">{editingId ? 'แก้ไขคาบเรียน' : 'เพิ่มคาบเรียน'}</h3>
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
              <GlassSelect
                label="ประเภทคาบ"
                className="w-full"
                value={slotType}
                onValueChange={(v) => v && handleTypeChange(v as SlotType)}
                options={SLOT_TYPE_OPTIONS}
              />

              {!editingId && (
                <div className="pt-1">
                  <Checkbox
                    label="เพิ่มพร้อมกันวันจันทร์ - ศุกร์"
                    size="sm"
                    color={brandColor}
                    checked={monFri}
                    onChange={setMonFri}
                  />
                </div>
              )}

              {(editingId || !monFri) && (
                <GlassSelect
                  label="วัน"
                  className="w-full"
                  value={String(dayOfWeek)}
                  onValueChange={(v) => v && setDayOfWeek(Number(v))}
                  options={DAY_OPTIONS}
                />
              )}

              <div>
                <label className="block text-xs text-neutral-500 mb-1">ชื่อวิชา / ชื่อคาบ</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-white/15 bg-white/70 dark:bg-white/5 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-2.5 rounded-2xl border border-neutral-200/80 dark:border-white/10 bg-white/60 dark:bg-white/5">
                  <label className="block text-xs font-semibold text-neutral-500 mb-1.5 text-center">
                    เวลาเริ่ม
                  </label>
                  <div className="flex justify-center">
                    <GlassDateReel
                      key={`slot_start_${editingId || 'new'}`}
                      aria-label="เวลาเริ่ม"
                      mode="time"
                      hourCycle={hourCycle}
                      minuteStep={5}
                      value={startTime}
                      onValueChange={(v) => v && setStartTime(v.slice(0, 5))}
                    />
                  </div>
                </div>
                <div className="p-2.5 rounded-2xl border border-neutral-200/80 dark:border-white/10 bg-white/60 dark:bg-white/5">
                  <label className="block text-xs font-semibold text-neutral-500 mb-1.5 text-center">
                    เวลาจบ
                  </label>
                  <div className="flex justify-center">
                    <GlassDateReel
                      key={`slot_end_${editingId || 'new'}`}
                      aria-label="เวลาจบ"
                      mode="time"
                      hourCycle={hourCycle}
                      minuteStep={5}
                      value={endTime}
                      onValueChange={(v) => v && setEndTime(v.slice(0, 5))}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-xs text-neutral-500 mb-1">ห้องเรียน / สถานที่</label>
                  <input
                    type="text"
                    value={room}
                    onChange={(e) => setRoom(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-white/15 bg-white/70 dark:bg-white/5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-500 mb-1">สี</label>
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-full h-10 rounded-xl border border-neutral-300 dark:border-white/15 bg-transparent p-1 cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                {editingId ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await onDeleteSlot(editingId);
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
