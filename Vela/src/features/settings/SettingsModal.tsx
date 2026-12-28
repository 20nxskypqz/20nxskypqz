import { useEffect, useState, type FormEvent } from 'react';
import { GlassButton, GlassSlideToConfirm, GlassTabs } from '@/components/liquid-glass';
import { Switch } from '@/components/liquid-glass/controls/Switch';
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
import { DEFAULT_BRAND_COLOR, REMINDER_PRESETS } from '@/lib/config';
import { applyBrandColorToDom, formatReminderLabel } from '@/lib/calendar-utils';
import {
  generateScriptableCode,
  getAndroidDeepLinkUrl,
  getKwgtFormulaExample,
  getWidgetRestUrl
} from '@/lib/home-widget';
import type { Category, UserProfile, ViewType, WidgetSize } from '@/types/vela';

interface SettingsModalProps {
  open: boolean;
  profile: UserProfile;
  categories: Category[];
  timetableCount: number;
  onClose: () => void;
  onSaveProfile: (next: Partial<UserProfile>) => Promise<void>;
  onCreateCategory: () => void;
  onDeleteCategory: (id: string) => Promise<void>;
  onToggleHomeWidget: (enabled: boolean) => Promise<void>;
  onChangeHomeWidgetSize: (size: WidgetSize) => Promise<void>;
  onSyncHomeWidget: () => Promise<void>;
  onResetHomeWidgetToken: () => Promise<void>;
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

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export function SettingsModal({
  open,
  profile,
  categories,
  timetableCount,
  onClose,
  onSaveProfile,
  onCreateCategory,
  onDeleteCategory,
  onToggleHomeWidget,
  onChangeHomeWidgetSize,
  onSyncHomeWidget,
  onResetHomeWidgetToken,
  onLogout
}: SettingsModalProps) {
  const [theme, setTheme] = useState<'light' | 'dark'>(profile.theme);
  const [brandColor, setBrandColor] = useState(profile.brandColor);
  const [startView, setStartView] = useState<ViewType>(profile.startView);
  const [weekStart, setWeekStart] = useState<0 | 1>(profile.weekStart);
  const [timeFormat, setTimeFormat] = useState<'24' | '12'>(profile.timeFormat);
  const [yearFormat, setYearFormat] = useState<'be' | 'ad'>(profile.yearFormat);
  const [showHolidays, setShowHolidays] = useState(profile.showHolidays);
  const [showWanPhra, setShowWanPhra] = useState(profile.showWanPhra ?? profile.showLunar ?? true);
  const [showLunar, setShowLunar] = useState(profile.showLunar);
  const [notificationsEnabled, setNotificationsEnabled] = useState(profile.notificationsEnabled);
  const [defaultReminders, setDefaultReminders] = useState<number[]>(profile.defaultReminders);
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customMin, setCustomMin] = useState('');
  const [widgetBusy, setWidgetBusy] = useState(false);
  const [showWidgetGuide, setShowWidgetGuide] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTheme(profile.theme || 'light');
    setBrandColor(profile.brandColor || DEFAULT_BRAND_COLOR);
    setStartView(profile.startView || 'month');
    setWeekStart(profile.weekStart || 0);
    setTimeFormat(profile.timeFormat || '24');
    setYearFormat(profile.yearFormat || 'be');
    setShowHolidays(Boolean(profile.showHolidays));
    setShowWanPhra(Boolean(profile.showWanPhra ?? profile.showLunar ?? true));
    setShowLunar(Boolean(profile.showLunar));
    setNotificationsEnabled(Boolean(profile.notificationsEnabled));
    setDefaultReminders(
      Array.isArray(profile.defaultReminders) ? [...profile.defaultReminders] : [15]
    );
    setShowCustomInput(false);
    setCustomMin('');
  }, [open, profile]);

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

  const reminderDropdownOptions = [
    ...REMINDER_PRESETS.filter((p) => !defaultReminders.includes(p.minutes)).map((p) => ({
      value: String(p.minutes),
      label: p.label
    })),
    { value: '__custom__', label: '+ กำหนดเวลาเอง (นาที)...' }
  ];

  const removeReminder = (min: number) => {
    setDefaultReminders((prev) => prev.filter((v) => v !== min));
  };

  const addCustomReminder = () => {
    const val = parseInt(customMin, 10);
    if (!Number.isFinite(val) || val < 1) return;
    if (!defaultReminders.includes(val)) {
      setDefaultReminders((prev) => [...prev, val].sort((a, b) => a - b));
    }
    setCustomMin('');
    setShowCustomInput(false);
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
      showWanPhra,
      showLunar,
      notificationsEnabled: finalNotif,
      defaultReminders
    });
    toast.success('บันทึกการตั้งค่าแล้ว');
    onClose();
  };

  const isDefaultBrand = brandColor.toLowerCase() === DEFAULT_BRAND_COLOR.toLowerCase();

  return (
    <GlassDialog open={open} onOpenChange={(next) => !next && handleCancel()}>
      <GlassDialogContent className="w-[min(32rem,calc(100%-1.5rem))] max-h-[90dvh]">
        <GlassDialogTitle className="shrink-0">ตั้งค่า Vela</GlassDialogTitle>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-auto flex-col gap-4 text-sm">
          <div className="min-h-0 flex-auto max-h-[calc(90dvh-11rem)] overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y px-3 py-1 -mx-3 space-y-4">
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
                <GlassButton
                  type="button"
                  size="sm"
                  material={isDefaultBrand ? 'tinted' : 'clear'}
                  className={isDefaultBrand ? 'bg-brand text-white' : ''}
                  onClick={() => previewBrand(DEFAULT_BRAND_COLOR)}
                >
                  <span className="flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded-full bg-[#FF6411] border border-white/60" />
                    <span>สีหลักของแอป</span>
                  </span>
                </GlassButton>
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

            <div className="flex flex-col gap-3.5 pt-2 pl-1">
              <div className="min-h-[32px] flex items-center">
                <Switch
                  label="แสดงวันหยุดราชการไทย"
                  checked={showHolidays}
                  onChange={setShowHolidays}
                  color={brandColor}
                  size="sm"
                />
              </div>
              <div className="min-h-[32px] flex items-center">
                <Switch
                  label="แสดงวันพระ"
                  checked={showWanPhra}
                  onChange={setShowWanPhra}
                  color={brandColor}
                  size="sm"
                />
              </div>
              <div className="min-h-[32px] flex items-center">
                <Switch
                  label="แสดงวันข้างขึ้นข้างแรม"
                  checked={showLunar}
                  onChange={setShowLunar}
                  color={brandColor}
                  size="sm"
                />
              </div>
              <div className="min-h-[32px] flex items-center">
                <Switch
                  label="เปิดการแจ้งเตือนกิจกรรม"
                  checked={notificationsEnabled}
                  onChange={setNotificationsEnabled}
                  color={brandColor}
                  size="sm"
                />
              </div>
            </div>

            <div className="space-y-2">
              <GlassSelect
                label="เวลาแจ้งเตือนเริ่มต้น"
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
                  if (Number.isFinite(num) && !defaultReminders.includes(num)) {
                    setDefaultReminders((prev) => [...prev, num].sort((a, b) => a - b));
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

              {defaultReminders.length === 0 ? (
                <p className="text-xs text-neutral-400">ยังไม่ได้ตั้งเวลาแจ้งเตือนเริ่มต้น</p>
              ) : (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {defaultReminders.map((min) => (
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

            <div className="pt-2 border-t border-neutral-200/80 dark:border-white/10">
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs text-neutral-500">หมวดหมู่ของคุณ</label>
                <GlassButton type="button" size="sm" onClick={onCreateCategory}>
                  + เพิ่มหมวดหมู่
                </GlassButton>
              </div>
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {categories.length === 0 ? (
                  <p className="text-xs text-neutral-400 text-center py-2">ยังไม่มีหมวดหมู่</p>
                ) : (
                  categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between px-2.5 py-1.5 rounded-xl border border-neutral-200/80 dark:border-white/10"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: cat.color || DEFAULT_BRAND_COLOR }}
                        />
                        <span className="text-xs font-medium thai-text">{cat.name}</span>
                      </div>
                      <GlassButton
                        type="button"
                        size="sm"
                        onClick={async () => {
                          await onDeleteCategory(cat.id);
                          toast.success('ลบหมวดหมู่แล้ว');
                        }}
                      >
                        ลบ
                      </GlassButton>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="pt-2 border-t border-neutral-200/80 dark:border-white/10 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px] text-brand">widgets</span>
                  <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-200">
                    วิดเจ็ตหน้าจอโฮม (ตารางเรียน)
                  </span>
                </div>
                <span className="text-[11px] text-neutral-400">
                  {timetableCount} คาบในระบบ
                </span>
              </div>

              <div className="min-h-[32px] flex items-center pl-1">
                <Switch
                  label="เปิดใช้วิดเจ็ตตารางเรียนบนหน้าจอโฮม"
                  checked={Boolean(profile.homeWidgetEnabled)}
                  onChange={async (next) => {
                    if (widgetBusy) return;
                    setWidgetBusy(true);
                    try {
                      await onToggleHomeWidget(next);
                      toast.success(
                        next ? 'เปิดใช้วิดเจ็ตและซิงก์ตารางเรียนแล้ว' : 'ปิดใช้วิดเจ็ตและลบลิงก์แชร์แล้ว'
                      );
                    } catch {
                      toast.error('ไม่สามารถอัปเดตสถานะวิดเจ็ตได้ กรุณาตรวจสอบ Firestore Rules');
                    } finally {
                      setWidgetBusy(false);
                    }
                  }}
                  color={brandColor}
                  size="sm"
                />
              </div>

              {profile.homeWidgetEnabled && profile.homeWidgetToken && (
                <div className="space-y-3 rounded-xl border border-neutral-200/80 dark:border-white/10 p-3 bg-neutral-50/70 dark:bg-white/[0.03]">
                  <div>
                    <label className="block text-xs text-neutral-500 mb-1.5">
                      ขนาดวิดเจ็ตเริ่มต้น (ปรับได้ 3 ขนาดบนหน้าจอโฮม)
                    </label>
                    <GlassTabs
                      aria-label="ขนาดวิดเจ็ตเริ่มต้น"
                      value={profile.homeWidgetSize || 'medium'}
                      onValueChange={async (v) => {
                        if (v !== 'small' && v !== 'medium' && v !== 'large') return;
                        if (widgetBusy) return;
                        setWidgetBusy(true);
                        try {
                          await onChangeHomeWidgetSize(v);
                          toast.success('บันทึกขนาดวิดเจ็ตแล้ว');
                        } catch {
                          toast.error('ไม่สามารถอัปเดตขนาดวิดเจ็ตได้');
                        } finally {
                          setWidgetBusy(false);
                        }
                      }}
                      options={[
                        { value: 'small', label: 'เล็ก' },
                        { value: 'medium', label: 'กลาง' },
                        { value: 'large', label: 'ใหญ่' }
                      ]}
                    />
                    <p className="text-[11px] text-neutral-400 mt-1.5 leading-relaxed">
                      เล็ก: คาบปัจจุบันและคาบถัดไป • กลาง: ตารางเรียนวันนี้ • ใหญ่: ตารางเรียนวันนี้และพรุ่งนี้
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <GlassButton
                      type="button"
                      size="sm"
                      material="tinted"
                      className="bg-brand text-white"
                      disabled={widgetBusy}
                      onClick={async () => {
                        const code = generateScriptableCode(
                          profile.homeWidgetToken!,
                          profile.homeWidgetSize || 'medium'
                        );
                        const ok = await copyText(code);
                        if (ok) {
                          toast.success('คัดลอกสคริปต์ Scriptable แล้ว', {
                            description: 'วางลงในแอป Scriptable บน iPhone หรือ iPad ได้เลย'
                          });
                        } else {
                          toast.error('ไม่สามารถคัดลอกได้ กรุณาลองอีกครั้ง');
                        }
                      }}
                    >
                      <span className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-[15px]">content_copy</span>
                        <span>สคริปต์ iPhone / iPad</span>
                      </span>
                    </GlassButton>

                    <GlassButton
                      type="button"
                      size="sm"
                      disabled={widgetBusy}
                      onClick={() => {
                        window.location.href = getAndroidDeepLinkUrl(profile.homeWidgetToken!);
                      }}
                    >
                      <span className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-[15px]">android</span>
                        <span>เปิดในแอป Android</span>
                      </span>
                    </GlassButton>

                    <GlassButton
                      type="button"
                      size="sm"
                      disabled={widgetBusy}
                      onClick={async () => {
                        const url = getWidgetRestUrl(profile.homeWidgetToken!);
                        const ok = await copyText(url);
                        if (ok) {
                          toast.success('คัดลอกลิงก์ JSON สำหรับ Android แล้ว');
                        } else {
                          toast.error('ไม่สามารถคัดลอกได้ กรุณาลองอีกครั้ง');
                        }
                      }}
                    >
                      <span className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-[15px]">link</span>
                        <span>ลิงก์ JSON</span>
                      </span>
                    </GlassButton>

                    <GlassButton
                      type="button"
                      size="sm"
                      disabled={widgetBusy}
                      onClick={async () => {
                        setWidgetBusy(true);
                        try {
                          await onSyncHomeWidget();
                          toast.success('ซิงก์ตารางเรียนไปยังวิดเจ็ตแล้ว');
                        } catch {
                          toast.error('ซิงก์วิดเจ็ตไม่สำเร็จ กรุณาตรวจสอบ Firestore Rules');
                        } finally {
                          setWidgetBusy(false);
                        }
                      }}
                    >
                      <span className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-[15px]">sync</span>
                        <span>ซิงก์ตอนนี้</span>
                      </span>
                    </GlassButton>

                    <GlassButton
                      type="button"
                      size="sm"
                      disabled={widgetBusy}
                      onClick={async () => {
                        setWidgetBusy(true);
                        try {
                          await onResetHomeWidgetToken();
                          toast.info('สร้างลิงก์วิดเจ็ตใหม่แล้ว', {
                            description: 'กรุณาคัดลอกสคริปต์หรือเชื่อมแอป Android ใหม่อีกครั้ง'
                          });
                        } catch {
                          toast.error('รีเซ็ตลิงก์วิดเจ็ตไม่สำเร็จ');
                        } finally {
                          setWidgetBusy(false);
                        }
                      }}
                    >
                      <span className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-[15px]">refresh</span>
                        <span>รีเซ็ตลิงก์</span>
                      </span>
                    </GlassButton>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => setShowWidgetGuide((prev) => !prev)}
                      className="text-xs text-brand font-medium flex items-center gap-1 hover:opacity-80 transition"
                    >
                      <span className="material-symbols-outlined text-[15px]">
                        {showWidgetGuide ? 'expand_less' : 'help'}
                      </span>
                      <span>{showWidgetGuide ? 'ซ่อนวิธีติดตั้งบนมือถือ' : 'ดูวิธีติดตั้งบน iPhone / iPad / Android'}</span>
                    </button>

                    {showWidgetGuide && (
                      <div className="mt-2 space-y-2 text-[11px] text-neutral-600 dark:text-neutral-300 leading-relaxed">
                        <div className="p-2 rounded-lg bg-white/70 dark:bg-black/20 border border-neutral-200/70 dark:border-white/10">
                          <div className="font-semibold text-neutral-800 dark:text-neutral-100 mb-1">
                            iPhone / iPad (ผ่านแอป Scriptable ฟรี)
                          </div>
                          <ol className="list-decimal pl-4 space-y-0.5">
                            <li>ติดตั้งแอป “Scriptable” จาก App Store</li>
                            <li>กดปุ่ม “สคริปต์ iPhone / iPad” ด้านบนเพื่อคัดลอกโค้ด</li>
                            <li>เปิด Scriptable กด “+” แล้ววางโค้ด และตั้งชื่อว่า “Vela ตารางเรียน”</li>
                            <li>กลับหน้าจอโฮม กดค้างเพื่อเพิ่มวิดเจ็ต “Scriptable” เลือกขนาด เล็ก / กลาง / ใหญ่ แล้วเลือกสคริปต์นี้</li>
                          </ol>
                        </div>

                        <div className="p-2 rounded-lg bg-white/70 dark:bg-black/20 border border-neutral-200/70 dark:border-white/10 space-y-1">
                          <div className="font-semibold text-neutral-800 dark:text-neutral-100">
                            Android (ผ่านแอป Vela Android .apk)
                          </div>
                          <ol className="list-decimal pl-4 space-y-0.5">
                            <li>ติดตั้งไฟล์ Vela Android (.apk) ลงเครื่อง</li>
                            <li>กดปุ่ม “เปิดในแอป Android” ด้านบนเพื่อเชื่อมและซิงก์ตารางเรียนอัตโนมัติในคลิกเดียว</li>
                            <li>กลับหน้าจอโฮม กดค้างเพื่อเพิ่มวิดเจ็ต “Vela ตารางเรียน” แล้วลากปรับขนาด เล็ก / กลาง / ใหญ่ ได้อิสระ</li>
                          </ol>
                          <div className="pt-1">
                            <GlassButton
                              type="button"
                              size="sm"
                              onClick={async () => {
                                const ok = await copyText(
                                  getKwgtFormulaExample(profile.homeWidgetToken!)
                                );
                                if (ok) toast.success('คัดลอกตัวอย่างสูตร KWGT แล้ว');
                              }}
                            >
                              คัดลอกตัวอย่างสูตร KWGT
                            </GlassButton>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-neutral-200/80 dark:border-white/10">
              <GlassSlideToConfirm
                size="sm"
                fillClassName="bg-red-500 text-white"
                pendingLabel="กำลังออกจากระบบ..."
                successLabel="ออกจากระบบแล้ว"
                onConfirm={async () => {
                  onClose();
                  await onLogout();
                  toast.info('ออกจากระบบเรียบร้อย');
                }}
              >
                เลื่อนเพื่อออกจากระบบ
              </GlassSlideToConfirm>
            </div>
          </div>

          <GlassDialogFooter className="shrink-0">
            <GlassDialogClose>ปิด</GlassDialogClose>
            <GlassButton type="submit" size="lg" material="tinted" className="bg-brand text-white">
              บันทึก
            </GlassButton>
          </GlassDialogFooter>
        </form>
      </GlassDialogContent>
    </GlassDialog>
  );
}
