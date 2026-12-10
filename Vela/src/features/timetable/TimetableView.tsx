import { useState, type FormEvent } from 'react';
import { GlassButton } from '@/components/liquid-glass';
import { DAY_NAMES_FULL, formatTimeDisplay } from '@/lib/thai-calendar';
import type { SlotType, TimetableSlot, UserProfile } from '@/types/vela';

interface TimetableViewProps {
  profile: UserProfile;
  timetable: TimetableSlot[];
  onSaveSlot: (slotId: string | null, data: Omit<TimetableSlot, 'id'>) => Promise<void>;
  onDeleteSlot: (slotId: string) => Promise<void>;
}

export function TimetableView({
  profile,
  timetable,
  onSaveSlot,
  onDeleteSlot
}: TimetableViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [slotType, setSlotType] = useState<SlotType>('class');
  const [monFri, setMonFri] = useState(false);
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [subject, setSubject] = useState('');
  const [startTime, setStartTime] = useState('08:30');
  const [endTime, setEndTime] = useState('09:30');
  const [room, setRoom] = useState('');
  const [color, setColor] = useState(profile.brandColor || '#FF6411');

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
      setColor(profile.brandColor || '#FF6411');
    } else if (presetType === 'free') {
      setSubject('คาบว่าง');
      setStartTime('08:30');
      setEndTime('09:30');
      setColor('#737373');
    } else {
      setSubject('');
      setStartTime('08:30');
      setEndTime('09:30');
      setColor(profile.brandColor || '#FF6411');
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
    setColor(slot.color || profile.brandColor || '#FF6411');
    setModalOpen(true);
  };

  const handleTypeChange = (nextType: SlotType) => {
    setSlotType(nextType);
    if (editingId) return;
    if (nextType === 'lunch') {
      setSubject('พักเที่ยง');
      setStartTime('12:00');
      setEndTime('13:00');
      setColor(profile.brandColor || '#FF6411');
    } else if (nextType === 'free') {
      setSubject('คาบว่าง');
      setColor('#737373');
    } else if (subject === 'พักเที่ยง' || subject === 'คาบว่าง') {
      setSubject('');
      setColor(profile.brandColor || '#FF6411');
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
                          backgroundColor: isFree ? '#A3A3A3' : slot.color || profile.brandColor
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
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white/90 dark:bg-neutral-900/90 backdrop-blur-2xl border border-white/70 dark:border-white/15 p-5 shadow-2xl">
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
              <div>
                <label className="block text-xs text-neutral-500 mb-1">ประเภทคาบ</label>
                <select
                  value={slotType}
                  onChange={(e) => handleTypeChange(e.target.value as SlotType)}
                  className="w-full h-10 px-3 rounded-xl border border-neutral-300 dark:border-white/15 bg-white dark:bg-neutral-900 text-sm"
                >
                  <option value="class">คาบเรียน</option>
                  <option value="lunch">พักเที่ยง</option>
                  <option value="free">คาบว่าง</option>
                </select>
              </div>

              {!editingId && (
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={monFri}
                    onChange={(e) => setMonFri(e.target.checked)}
                    className="accent-brand w-4 h-4"
                  />
                  <span>เพิ่มพร้อมกันวันจันทร์ - ศุกร์</span>
                </label>
              )}

              {(editingId || !monFri) && (
                <div>
                  <label className="block text-xs text-neutral-500 mb-1">วัน</label>
                  <select
                    value={dayOfWeek}
                    onChange={(e) => setDayOfWeek(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl border border-neutral-300 dark:border-white/15 bg-white dark:bg-neutral-900 text-sm"
                  >
                    <option value={1}>วันจันทร์</option>
                    <option value={2}>วันอังคาร</option>
                    <option value={3}>วันพุธ</option>
                    <option value={4}>วันพฤหัสบดี</option>
                    <option value={5}>วันศุกร์</option>
                    <option value={6}>วันเสาร์</option>
                    <option value={0}>วันอาทิตย์</option>
                  </select>
                </div>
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

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-neutral-500 mb-1">เวลาเริ่ม</label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-neutral-300 dark:border-white/15 bg-white/70 dark:bg-white/5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-500 mb-1">เวลาจบ</label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-neutral-300 dark:border-white/15 bg-white/70 dark:bg-white/5 text-sm"
                  />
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