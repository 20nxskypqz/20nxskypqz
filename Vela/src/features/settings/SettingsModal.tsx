import { useEffect, useState, type FormEvent } from 'react';
import { GlassButton, GlassTabs } from '@/components/liquid-glass';
import { Switch } from '@/components/liquid-glass/controls/Switch';
import { GlassSelect } from '@/components/liquid-glass/glass-select';
import { DEFAULT_BRAND_COLOR, REMINDER_PRESETS } from '@/lib/config';
import { applyBrandColorToDom, formatReminderLabel } from '@/lib/calendar-utils';
import type { Category, UserProfile, ViewType } from '@/types/vela';

interface SettingsModalProps {
  open: boolean;
  profile: UserProfile;
  categories: Category[];
  onClose: () => void;
  onSaveProfile: (next: Partial<UserProfile>) => Promise<void>;
  onCreateCategory: () => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
  onLogout: () => Promise<void>;
}

const START_VIEW_OPTIONS = [
  { value: 'dashboard', label: 'แดชบอร์ด' },
  { value: 'agenda', label: 'รายการ' },
  { value: 'day', label: 'รายวัน' },
  { value: 'week', label: 'รายสัปดาห์' },
  { value: 'month', label: 'รายเดือน' },
  { value: 'year', label: 'รายปี' },
  { value: 'todo', label: 'To-do' },
  { value: 'habits', label: 'พฤติกรรม' },
  { value: 'timer', label: 'จับเวลา' },
  { value: 'timetable', label: 'ตารางเรียน' }
];

export function SettingsModal({
  open,
  profile,
  categories,
  onClose,
  onSaveProfile,
  onCreateCategory,
  onDeleteCategory,
  onLogout
}: SettingsModalProps) {
  const [theme, setTheme] = useState<'light' | 'dark'>(profile.theme);
  const [brandColor, setBrandColor] = useState(profile.brandColor);
  const [startView, setStartView] = useState<ViewType>(profile.startView);
  const [weekStart, setWeekStart] = useState<0 | 1>(profile.weekStart);
  const [timeFormat, setTimeFormat] = useState<'24' | '12'>(profile.timeFormat);
  const [yearFormat, setYearFormat] = useState<'be' | 'ad'>(profile.yearFormat);
  const [showHolidays, setShowHolidays] = useState(profile.showHolidays);
  const [showLunar, setShowLunar] = useState(profile.showLunar);
  const [notificationsEnabled, setNotificationsEnabled] = useState(profile.notificationsEnabled);
  const [defaultReminders, setDefaultReminders] = useState<number[]>(profile.defaultReminders);
  const [customMin, setCustomMin] = useState('');

  useEffect(() => {
    if (!open) return;
    setTheme(profile.theme || 'light');
    setBrandColor(profile.brandColor || DEFAULT_BRAND_COLOR);
    setStartView(profile.startView || 'month');
    setWeekStart(profile.weekStart || 0);
    setTimeFormat(profile.timeFormat || '24');
    setYearFormat(profile.yearFormat || 'be');
    setShowHolidays(Boolean(profile.showHolidays));
    setShowLunar(Boolean(profile.showLunar));
    setNotificationsEnabled(Boolean(profile.notificationsEnabled));
    setDefaultReminders(
      Array.isArray(profile.defaultReminders) ? [...profile.defaultReminders] : [15]
    );
    setCustomMin('');
  }, [open, profile]);

  if (!open) return null;

  const previewTheme = (next: 'light' | 'dark') => {
    setTheme(next);
    document.documentElement.classList.toggle('dark', next === 'dark');
  };

  const previewBrand = (hex: string) => {
    setBrandColor(hex);
    applyBrandColorToDom(hex);
  };

  const handleCancel = () => {
    document.documentElement.classList.toggle('dark', profile.theme === 'dark');
    applyBrandColorToDom(profile.brandColor || DEFAULT_BRAND_COLOR);
    onClose();
  };

  const presetMinutes = REMINDER_PRESETS.map((p) => p.minutes as number);
  const allReminderOptions = [
    ...presetMinutes,
    ...defaultReminders.filter((m) => !presetMinutes.includes(m)).sort((a, b) => a - b)
  ];

  const toggleReminder = (min: number) => {
    setDefaultReminders((prev) =>
      prev.includes(min) ? prev.filter((v) => v !== min) : [...prev, min].sort((a, b) => a - b)
    );
  };

  const addCustomReminder = () => {
    const val = parseInt(customMin, 10);
    if (!Number.isFinite(val) || val < 1) return;
    if (!defaultReminders.includes(val)) {
      setDefaultReminders((prev) => [...prev, val].sort((a, b) => a - b));
    }
    setCustomMin('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    let finalNotif = notificationsEnabled;
    if (finalNotif && 'Notification' in window && Notification.permission !== 'granted') {
      const perm = await Notification.requestPermission();
      finalNotif = perm === 'granted';
    }
    await onSaveProfile({
      theme,
      brandColor,
      startView,
      weekStart,
      timeFormat,
      yearFormat,
      showHolidays,
      showLunar,
      notificationsEnabled: finalNotif,
      defaultReminders
    });
    onClose();
  };

  const isDefaultBrand = brandColor.toLowerCase() === DEFAULT_BRAND_COLOR.toLowerCase();

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-md rounded-3xl bg-white/90 dark:bg-neutral-900/90 backdrop-blur-2xl border border-white/70 dark:border-white/15 p-5 my-auto shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold">ตั้งค่า Vela</h3>
          <GlassButton size="sm" className="w-8 !px-0" aria-label="ปิด" onClick={handleCancel}>
            <span className="material-symbols-outlined text-[18px]">close</span>
          </GlassButton>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div>
            <label className="block text-xs text-neutral-500 mb-2">โหมดการแสดงผล</label>
            <GlassTabs
              aria-label="โหมดการแสดงผล"
              value={theme}
              onValueChange={(v) => {
                if (v === 'light' || v === 'dark') previewTheme(v);
              }}
              options={[
                {
                  value: 'light',
                  label: 'โหมดสว่าง',
                  icon: <span className="material-symbols-outlined text-[18px]">light_mode</span>
                },
                {
                  value: 'dark',
                  label: 'โหมดมืด',
                  icon: <span className="material-symbols-outlined text-[18px]">dark_mode</span>
                }
              ]}
            />
          </div>

          <div>
            <label className="block text-xs text-neutral-500 mb-1.5">สีธีมหลักของแอป</label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => previewBrand(DEFAULT_BRAND_COLOR)}
                className={`px-3.5 py-1.5 rounded-full text-xs flex items-center gap-2 ${
                  isDefaultBrand
                    ? 'border-2 border-brand font-semibold'
                    : 'border border-neutral-300 dark:border-white/15 font-medium'
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-[#FF6411]" />
                <span>สีหลักของแอป</span>
              </button>
              <label className="px-3.5 py-1.5 rounded-full border border-neutral-300 dark:border-white/15 text-xs font-medium flex items-center gap-2 cursor-pointer hover:border-brand">
                <input
                  type="color"
                  value={brandColor}
                  onChange={(e) => previewBrand(e.target.value)}
                  className="w-5 h-5 rounded border-0 bg-transparent p-0 cursor-pointer"
                />
                <span>เลือกสีเพิ่ม</span>
              </label>
            </div>
          </div>

          <GlassSelect
            label="หน้าแรกเมื่อเปิดแอป"
            className="w-full"
            value={startView}
            onValueChange={(v) => v && setStartView(v as ViewType)}
            options={START_VIEW_OPTIONS}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <GlassSelect
              label="เริ่มสัปดาห์"
              className="w-full"
              value={String(weekStart)}
              onValueChange={(v) => v && setWeekStart(Number(v) as 0 | 1)}
              options={[
                { value: '0', label: 'วันอาทิตย์' },
                { value: '1', label: 'วันจันทร์' }
              ]}
            />
            <GlassSelect
              label="เวลา"
              className="w-full"
              value={timeFormat}
              onValueChange={(v) => v && setTimeFormat(v as '24' | '12')}
              options={[
                { value: '24', label: '24 ชม.' },
                { value: '12', label: '12 ชม.' }
              ]}
            />
            <GlassSelect
              label="รูปแบบปี"
              className="w-full"
              value={yearFormat}
              onValueChange={(v) => v && setYearFormat(v as 'be' | 'ad')}
              options={[
                { value: 'be', label: 'พ.ศ.' },
                { value: 'ad', label: 'ค.ศ.' }
              ]}
            />
          </div>

          <div className="space-y-3 pt-1">
            <Switch
              label="แสดงวันหยุดราชการไทย"
              checked={showHolidays}
              onChange={setShowHolidays}
              color={brandColor}
              size="sm"
            />
            <Switch
              label="แสดงวันพระและข้างขึ้นข้างแรม"
              checked={showLunar}
              onChange={setShowLunar}
              color={brandColor}
              size="sm"
            />
            <Switch
              label="เปิดการแจ้งเตือนกิจกรรม"
              checked={notificationsEnabled}
              onChange={setNotificationsEnabled}
              color={brandColor}
              size="sm"
            />
          </div>

          <div>
            <label className="block text-xs text-neutral-500 mb-1.5">
              เวลาแจ้งเตือนเริ่มต้น (เลือกได้หลายเวลา)
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {allReminderOptions.map((min) => {
                const active = defaultReminders.includes(min);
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

          <div className="pt-2 border-t border-neutral-200/80 dark:border-white/10">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs text-neutral-500">หมวดหมู่ของคุณ</label>
              <button
                type="button"
                onClick={onCreateCategory}
                className="text-xs text-brand font-semibold hover:underline"
              >
                + เพิ่มหมวดหมู่
              </button>
            </div>
            <div className="space-y-1.5 max-h-32 overflow-y-auto">
              {categories.length === 0 ? (
                <p className="text-xs text-neutral-400 text-center py-2">ยังไม่มีหมวดหมู่</p>
              ) : (
                categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-lg border border-neutral-200/80 dark:border-white/10"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: cat.color || DEFAULT_BRAND_COLOR }}
                      />
                      <span className="text-xs font-medium thai-text">{cat.name}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteCategory(cat.id)}
                      className="text-xs text-brand hover:underline"
                    >
                      ลบ
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-3 border-t border-neutral-200/80 dark:border-white/10">
            <button
              type="button"
              onClick={async () => {
                onClose();
                await onLogout();
              }}
              className="px-3.5 h-10 rounded-full border border-red-300 dark:border-red-900 text-red-500 hover:bg-red-500 hover:text-white transition text-xs font-semibold flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">logout</span>
              <span>ออกจากระบบ</span>
            </button>
            <div className="flex gap-2">
              <GlassButton type="button" onClick={handleCancel}>
                ปิด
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
