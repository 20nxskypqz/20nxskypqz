import {
  GlassBadge,
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassCard
} from '@/components/liquid-glass';
import { Checkbox } from '@/components/liquid-glass/controls/Checkbox';
import { GlassSearch, type GlassSearchLayer } from '@/components/liquid-glass/glass-search';
import { GlassSelect } from '@/components/liquid-glass/glass-select';
import {
  ITEM_TYPE_META,
  getCalendarHeaderTitle,
  getItemsForDate,
  getWeekStartDate,
  occursOnDate,
  sanitizeUrl
} from '@/lib/calendar-utils';
import { DEFAULT_BRAND_COLOR } from '@/lib/config';
import {
  DAY_NAMES_FULL,
  DAY_NAMES_SHORT,
  THAI_MONTHS,
  formatDateKey,
  formatTimeDisplay,
  formatYear,
  getLunarInfo,
  getThaiHoliday,
  parseDateKey
} from '@/lib/thai-calendar';
import type { Category, ItemType, UserProfile, VelaItem, ViewType } from '@/types/vela';

interface CalendarSectionProps {
  view: Extract<ViewType, 'agenda' | 'day' | 'week' | 'month' | 'year'>;
  profile: UserProfile;
  currentMonth: Date;
  selectedDate: string;
  searchQuery: string;
  filterCategory: string;
  items: VelaItem[];
  categories: Category[];
  onChangeSearch: (q: string) => void;
  onChangeFilterCategory: (catId: string) => void;
  onPrevPeriod: () => void;
  onToday: () => void;
  onNextPeriod: () => void;
  onSelectDate: (key: string) => void;
  onJumpMonth: (year: number, month: number) => void;
  onJumpDate: (key: string) => void;
  onOpenItem: (item: VelaItem) => void;
  onQuickAdd: (dateKey?: string, presetType?: ItemType) => void;
  onToggleTask: (item: VelaItem) => void;
  onMoveItem: (itemId: string, targetDateKey: string) => void;
}

export function CalendarSection({
  view,
  profile,
  currentMonth,
  selectedDate,
  searchQuery,
  filterCategory,
  items,
  categories,
  onChangeSearch,
  onChangeFilterCategory,
  onPrevPeriod,
  onToday,
  onNextPeriod,
  onSelectDate,
  onJumpMonth,
  onJumpDate,
  onOpenItem,
  onQuickAdd,
  onToggleTask,
  onMoveItem
}: CalendarSectionProps) {
  const todayKey = formatDateKey(new Date());
  const q = searchQuery.trim().toLowerCase();
  const brandColor = profile.brandColor || DEFAULT_BRAND_COLOR;

  const filteredItems = items.filter((item) => {
    if (filterCategory === 'none' && item.categoryId) return false;
    if (filterCategory !== 'all' && filterCategory !== 'none' && item.categoryId !== filterCategory) {
      return false;
    }
    if (!q) return true;
    return (
      (item.title || '').toLowerCase().includes(q) ||
      (item.details || '').toLowerCase().includes(q) ||
      (item.location || '').toLowerCase().includes(q)
    );
  });

  const getCategory = (id: string) => {
    if (!id) return { name: '', color: brandColor };
    return (
      categories.find((c) => c.id === id) || {
        name: '',
        color: brandColor
      }
    );
  };

  const periodTitle = getCalendarHeaderTitle(
    view,
    currentMonth,
    selectedDate,
    profile.weekStart,
    profile.yearFormat
  );

  const selectedDateObj = parseDateKey(selectedDate);
  const selectedHoliday = profile.showHolidays ? getThaiHoliday(selectedDateObj) : null;
  const selectedLunar = profile.showLunar ? getLunarInfo(selectedDateObj) : null;
  const dayPanelItems = getItemsForDate(filteredItems, selectedDate);
  const countdowns = items.filter((i) => i.type === 'countdown');

  const categoryFilterOptions = [
    { value: 'all', label: 'ทุกหมวดหมู่' },
    { value: 'none', label: 'ไม่มีหมวดหมู่' },
    ...categories.map((cat) => ({ value: cat.id, label: cat.name }))
  ];

  const searchLayers: GlassSearchLayer[] = [
    {
      value: 'event',
      label: 'กิจกรรม',
      icon: <span className="material-symbols-outlined text-[18px]">event</span>,
      items: items
        .filter((i) => i.type === 'event' || i.type === 'task')
        .map((i) => ({
          value: i.id,
          label: i.title,
          description: i.startDate,
          keywords: [i.location || '', i.details || '']
        }))
    },
    {
      value: 'note',
      label: 'โน้ต',
      icon: <span className="material-symbols-outlined text-[18px]">sticky_note_2</span>,
      items: items
        .filter((i) => i.type === 'note')
        .map((i) => ({
          value: i.id,
          label: i.title,
          description: i.startDate,
          keywords: [i.details || '']
        }))
    },
    {
      value: 'countdown',
      label: 'นับถอยหลัง',
      icon: <span className="material-symbols-outlined text-[18px]">hourglass_top</span>,
      items: items
        .filter((i) => i.type === 'countdown')
        .map((i) => ({
          value: i.id,
          label: i.title,
          description: i.startDate
        }))
    }
  ];

  const renderMonth = () => {
    const weekStart = profile.weekStart || 0;
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = (new Date(year, month, 1).getDay() - weekStart + 7) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();
    const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;

    const cells: Array<{ date: Date; inMonth: boolean }> = [];
    for (let i = 0; i < totalCells; i++) {
      if (i < firstDay) {
        cells.push({
          date: new Date(year, month - 1, prevMonthDays - firstDay + i + 1),
          inMonth: false
        });
      } else if (i >= firstDay + daysInMonth) {
        cells.push({
          date: new Date(year, month + 1, i - firstDay - daysInMonth + 1),
          inMonth: false
        });
      } else {
        cells.push({ date: new Date(year, month, i - firstDay + 1), inMonth: true });
      }
    }

    return (
      <div>
        <div className="grid grid-cols-7 text-center text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-2">
          {Array.from({ length: 7 }).map((_, i) => {
            const idx = (weekStart + i) % 7;
            return (
              <div key={idx} className={idx === 0 ? 'text-brand' : ''}>
                {DAY_NAMES_SHORT[idx]}
              </div>
            );
          })}
        </div>
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {cells.map(({ date, inMonth }) => {
            const key = formatDateKey(date);
            const holiday = profile.showHolidays ? getThaiHoliday(date) : null;
            const lunar = profile.showLunar ? getLunarInfo(date) : { isWanPhra: false, label: '' };
            const dayItems = getItemsForDate(filteredItems, key);
            const isSelected = key === selectedDate;
            const isToday = key === todayKey;

            return (
              <div
                key={key}
                onClick={() => onSelectDate(key)}
                onDoubleClick={() => {
                  onSelectDate(key);
                  onQuickAdd(key, 'event');
                }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const id = e.dataTransfer.getData('text/plain');
                  if (id) onMoveItem(id, key);
                }}
                className={`min-h-[88px] sm:min-h-[112px] p-1.5 rounded-xl border transition flex flex-col gap-1 cursor-pointer min-w-0 bg-white/70 dark:bg-neutral-900/60 ${
                  isSelected
                    ? 'border-brand ring-1 ring-brand bg-brand/5 dark:bg-brand/10'
                    : 'border-neutral-200/80 dark:border-white/10 hover:border-brand/60'
                } ${inMonth ? '' : 'opacity-35'}`}
              >
                <div className="flex items-center justify-between w-full">
                  <span
                    className={`text-xs sm:text-sm font-semibold w-6 h-6 flex items-center justify-center rounded-full ${
                      isToday ? 'bg-brand text-white' : date.getDay() === 0 ? 'text-brand' : ''
                    }`}
                  >
                    {date.getDate()}
                  </span>
                  {lunar.isWanPhra && (
                    <img
                      src="./assets/wanphra.svg"
                      alt="วันพระ"
                      title={`วันพระ (${lunar.label})`}
                      className="w-4 h-4 object-contain shrink-0"
                    />
                  )}
                </div>

                {holiday && (
                  <div className="text-[10px] text-brand thai-truncate w-full">{holiday}</div>
                )}

                <div className="flex flex-col gap-1 w-full min-w-0">
                  {dayItems.slice(0, 3).map((item) => {
                    const cat = getCategory(item.categoryId);
                    const meta = ITEM_TYPE_META[item.type] || ITEM_TYPE_META.event;
                    return (
                      <div
                        key={item.id}
                        draggable
                        onDragStart={(e) => {
                          e.stopPropagation();
                          e.dataTransfer.setData('text/plain', item.id);
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectDate(key);
                          onOpenItem(item);
                        }}
                        style={{ backgroundColor: cat.color }}
                        className={`text-[11px] px-1.5 rounded text-white cursor-grab flex items-center gap-1 min-w-0 ${
                          item.completed ? 'line-through opacity-50' : ''
                        }`}
                      >
                        <span className="material-symbols-outlined text-[12px] shrink-0">
                          {meta.icon}
                        </span>
                        <span className="thai-truncate min-w-0 flex-1">{item.title}</span>
                      </div>
                    );
                  })}
                  {dayItems.length > 3 && (
                    <div className="text-[10px] text-neutral-400">+{dayItems.length - 3}</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderWeek = () => {
    const start = getWeekStartDate(selectedDateObj, profile.weekStart);
    return (
      <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
        {Array.from({ length: 7 }).map((_, i) => {
          const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
          const key = formatDateKey(d);
          const dayItems = getItemsForDate(filteredItems, key);
          const holiday = profile.showHolidays ? getThaiHoliday(d) : null;
          const lunar = profile.showLunar ? getLunarInfo(d) : { isWanPhra: false, label: '' };
          const isToday = key === todayKey;
          const isSelected = key === selectedDate;

          return (
            <div
              key={key}
              onClick={() => onSelectDate(key)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData('text/plain');
                if (id) onMoveItem(id, key);
              }}
              className={`rounded-xl border p-2.5 min-h-[140px] sm:min-h-[340px] flex flex-col gap-2 cursor-pointer transition min-w-0 bg-white/70 dark:bg-neutral-900/60 ${
                isSelected
                  ? 'border-brand bg-brand/5 dark:bg-brand/10'
                  : 'border-neutral-200/80 dark:border-white/10'
              }`}
            >
              <div className="flex items-center justify-between pb-1.5 border-b border-neutral-200/80 dark:border-white/10">
                <div className="flex items-center gap-1">
                  <span
                    className={`text-xs font-semibold ${
                      d.getDay() === 0 ? 'text-brand' : 'text-neutral-500'
                    }`}
                  >
                    {DAY_NAMES_SHORT[d.getDay()]}
                  </span>
                  {lunar.isWanPhra && (
                    <img src="./assets/wanphra.svg" alt="วันพระ" className="w-3.5 h-3.5 object-contain" />
                  )}
                </div>
                <span
                  className={`text-sm font-bold w-7 h-7 rounded-full flex items-center justify-center ${
                    isToday ? 'bg-brand text-white' : ''
                  }`}
                >
                  {d.getDate()}
                </span>
              </div>

              {holiday && (
                <div className="text-[11px] text-brand font-medium thai-truncate">{holiday}</div>
              )}

              <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                {dayItems.map((item) => {
                  const cat = getCategory(item.categoryId);
                  const meta = ITEM_TYPE_META[item.type] || ITEM_TYPE_META.event;
                  return (
                    <div
                      key={item.id}
                      draggable
                      onDragStart={(e) => {
                        e.stopPropagation();
                        e.dataTransfer.setData('text/plain', item.id);
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectDate(key);
                        onOpenItem(item);
                      }}
                      style={{ backgroundColor: cat.color }}
                      className={`px-1.5 py-1 rounded-lg text-xs text-white cursor-grab min-w-0 ${
                        item.completed ? 'line-through opacity-50' : ''
                      }`}
                    >
                      {!item.allDay && item.startTime && (
                        <div className="text-[10px] opacity-85">
                          {formatTimeDisplay(item.startTime, profile.timeFormat)}
                        </div>
                      )}
                      <div className="flex items-center gap-1 min-w-0">
                        <span className="material-symbols-outlined text-[13px] shrink-0">
                          {meta.icon}
                        </span>
                        <span className="font-medium thai-truncate min-w-0 flex-1">{item.title}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderDay = () => {
    const allDayItems = dayPanelItems.filter((i) => i.allDay || !i.startTime);
    const timedItems = dayPanelItems.filter((i) => !i.allDay && i.startTime);

    return (
      <div>
        <div className="p-4 rounded-2xl border border-neutral-200/80 dark:border-white/10 mb-3 bg-white/70 dark:bg-neutral-900/60">
          <div className="font-bold text-lg">
            {DAY_NAMES_FULL[selectedDateObj.getDay()]}ที่ {selectedDateObj.getDate()}{' '}
            {THAI_MONTHS[selectedDateObj.getMonth()]}{' '}
            {formatYear(selectedDateObj.getFullYear(), profile.yearFormat)}
          </div>
          {(selectedLunar || selectedHoliday) && (
            <div className="flex items-center gap-1.5 text-xs text-brand mt-0.5 flex-wrap">
              {selectedLunar?.isWanPhra && (
                <img src="./assets/wanphra.svg" alt="วันพระ" className="w-4 h-4 object-contain" />
              )}
              <span>
                {[
                  selectedLunar?.label,
                  selectedLunar?.isWanPhra ? 'วันพระ' : null,
                  selectedHoliday
                ]
                  .filter(Boolean)
                  .join(' • ')}
              </span>
            </div>
          )}
        </div>

        {allDayItems.length > 0 && (
          <div className="mb-3 p-3 rounded-xl bg-neutral-100/70 dark:bg-white/5 border border-neutral-200/80 dark:border-white/10">
            <div className="text-xs font-semibold text-neutral-500 mb-2">ตลอดวัน</div>
            <div className="flex flex-wrap gap-1.5">
              {allDayItems.map((item) => {
                const cat = getCategory(item.categoryId);
                const meta = ITEM_TYPE_META[item.type] || ITEM_TYPE_META.event;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onOpenItem(item)}
                    style={{ backgroundColor: cat.color }}
                    className={`px-2.5 py-1 rounded-lg text-xs text-white font-medium flex items-center gap-1 ${
                      item.completed ? 'line-through opacity-50' : ''
                    }`}
                  >
                    <span className="material-symbols-outlined text-[14px]">{meta.icon}</span>
                    <span className="thai-text">{item.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="space-y-1">
          {Array.from({ length: 25 }).map((_, h) => {
            const isEnd = h === 24;
            const hourStr = isEnd ? '00' : String(h).padStart(2, '0');
            const slotItems = isEnd
              ? []
              : timedItems.filter((i) => i.startTime.startsWith(`${hourStr}:`));
            return (
              <div
                key={h}
                className="flex gap-3 items-start py-1.5 border-t border-neutral-200/60 dark:border-white/10"
              >
                <div className="w-16 text-xs text-neutral-400 shrink-0 pt-0.5">
                  {formatTimeDisplay(`${hourStr}:00`, profile.timeFormat)}
                </div>
                <div className={`flex-1 space-y-1 ${isEnd ? 'min-h-[8px]' : 'min-h-[24px]'}`}>
                  {slotItems.map((item) => {
                    const cat = getCategory(item.categoryId);
                    const meta = ITEM_TYPE_META[item.type] || ITEM_TYPE_META.event;
                    return (
                      <div
                        key={item.id}
                        onClick={() => onOpenItem(item)}
                        style={{ backgroundColor: cat.color }}
                        className="p-2 rounded-lg text-xs text-white cursor-pointer flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="material-symbols-outlined text-[15px] shrink-0">
                            {meta.icon}
                          </span>
                          <span className="font-semibold thai-truncate min-w-0 flex-1">
                            {item.title}
                          </span>
                        </div>
                        <span className="opacity-85 shrink-0">
                          {item.endTime
                            ? `${formatTimeDisplay(item.startTime, profile.timeFormat)} - ${formatTimeDisplay(item.endTime, profile.timeFormat)}`
                            : formatTimeDisplay(item.startTime, profile.timeFormat)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderYear = () => {
    const year = currentMonth.getFullYear();
    const weekStart = profile.weekStart || 0;

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {Array.from({ length: 12 }).map((_, m) => {
          const firstDay = (new Date(year, m, 1).getDay() - weekStart + 7) % 7;
          const daysInMonth = new Date(year, m + 1, 0).getDate();
          return (
            <div
              key={m}
              className="p-3 rounded-2xl border border-neutral-200/80 dark:border-white/10 bg-white/70 dark:bg-neutral-900/60"
            >
              <button
                type="button"
                onClick={() => onJumpMonth(year, m)}
                className="text-sm font-bold mb-2 hover:text-brand transition block text-left"
              >
                {THAI_MONTHS[m]}
              </button>
              <div className="grid grid-cols-7 text-center text-[10px] text-neutral-400 mb-1">
                {Array.from({ length: 7 }).map((__, i) => (
                  <div key={i}>{DAY_NAMES_SHORT[(weekStart + i) % 7]}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-0.5 text-center text-[11px]">
                {Array.from({ length: firstDay }).map((__, b) => (
                  <div key={`b_${b}`} />
                ))}
                {Array.from({ length: daysInMonth }).map((__, idx) => {
                  const d = idx + 1;
                  const key = formatDateKey(new Date(year, m, d));
                  const hasItems = filteredItems.some((it) => occursOnDate(it, key));
                  const isToday = key === todayKey;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onJumpDate(key)}
                      className={`py-1 rounded-md relative transition hover:bg-brand/15 ${
                        isToday ? 'bg-brand text-white font-bold' : ''
                      }`}
                    >
                      {d}
                      {hasItems && !isToday && (
                        <span className="w-1 h-1 rounded-full bg-brand absolute bottom-0.5 left-1/2 -translate-x-1/2" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderAgenda = () => {
    const sorted = [...filteredItems].sort((a, b) =>
      (a.startDate || '').localeCompare(b.startDate || '')
    );
    if (sorted.length === 0) {
      return (
        <div className="flex min-h-[280px] w-full flex-col items-center justify-center text-center">
          <span className="material-symbols-outlined text-4xl text-neutral-300 dark:text-neutral-600 mb-2">
            event_busy
          </span>
          <p className="text-sm text-neutral-400">ไม่พบรายการที่ตรงกับเงื่อนไข</p>
        </div>
      );
    }
    const grouped = new Map<string, VelaItem[]>();
    for (const item of sorted) {
      const k = item.startDate || 'ไม่ระบุวัน';
      const arr = grouped.get(k) || [];
      arr.push(item);
      grouped.set(k, arr);
    }

    return (
      <div className="space-y-4">
        {[...grouped.entries()].map(([dateKey, list]) => {
          const d = parseDateKey(dateKey);
          return (
            <div key={dateKey}>
              <h3 className="text-xs font-bold text-neutral-500 dark:text-neutral-400 mb-2 pb-1 border-b border-neutral-200/80 dark:border-white/10">
                {DAY_NAMES_FULL[d.getDay()]}ที่ {d.getDate()} {THAI_MONTHS[d.getMonth()]}{' '}
                {formatYear(d.getFullYear(), profile.yearFormat)}
              </h3>
              <div className="space-y-2">
                {list.map((item) => {
                  const cat = getCategory(item.categoryId);
                  const meta = ITEM_TYPE_META[item.type] || ITEM_TYPE_META.event;
                  return (
                    <div
                      key={item.id}
                      onClick={() => onOpenItem(item)}
                      className="relative p-3 rounded-xl border border-neutral-200/80 dark:border-white/10 hover:border-brand transition flex items-center justify-between gap-3 cursor-pointer bg-white/70 dark:bg-neutral-900/60"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: cat.color }}
                        >
                          <span className="material-symbols-outlined text-[16px]">{meta.icon}</span>
                        </span>
                        <div className="min-w-0">
                          <div
                            className={`text-sm font-semibold thai-truncate ${
                              item.completed ? 'line-through text-neutral-400' : ''
                            }`}
                          >
                            {item.title}
                          </div>
                          <div className="text-xs text-neutral-500">
                            {[
                              meta.label,
                              cat.name || null,
                              !item.allDay && item.startTime
                                ? formatTimeDisplay(item.startTime, profile.timeFormat)
                                : null,
                              item.recurrence && item.recurrence !== 'none' ? 'เกิดซ้ำ' : null
                            ]
                              .filter(Boolean)
                              .join(' • ')}
                          </div>
                        </div>
                      </div>
                      {item.priority === 'high' && (
                        <GlassBadge className="w-14 bg-brand text-white shrink-0" dotColor="#ffffff">
                          ด่วน
                        </GlassBadge>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <GlassButtonGroup aria-label="เปลี่ยนช่วงเวลา" size="lg">
            <GlassButtonGroupItem aria-label="ก่อนหน้า" onClick={onPrevPeriod}>
              <span className="material-symbols-outlined text-[20px]">chevron_left</span>
            </GlassButtonGroupItem>
            <GlassButtonGroupItem onClick={onToday}>วันนี้</GlassButtonGroupItem>
            <GlassButtonGroupItem aria-label="ถัดไป" onClick={onNextPeriod}>
              <span className="material-symbols-outlined text-[20px]">chevron_right</span>
            </GlassButtonGroupItem>
          </GlassButtonGroup>
          <h2 className="text-lg sm:text-xl font-bold">{periodTitle}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="flex-1 sm:flex-none">
            <GlassSearch
              label="ค้นหารายการ"
              placeholder="ค้นหารายการ..."
              empty="ไม่พบรายการที่ค้นหา"
              layers={searchLayers}
              limit={6}
              className="w-full sm:w-64"
              onQueryChange={onChangeSearch}
              onAction={(hit) => {
                const found = items.find((i) => i.id === hit.value);
                if (found) onOpenItem(found);
              }}
            />
          </div>
          <GlassSelect
            label={<span className="sr-only">หมวดหมู่</span>}
            className="w-44"
            placeholder="ทุกหมวดหมู่"
            value={filterCategory}
            onValueChange={(v) => onChangeFilterCategory(v || 'all')}
            options={categoryFilterOptions}
          />
          <GlassButton
            size="lg"
            material="tinted"
            className="bg-brand text-white"
            onClick={() => onQuickAdd(selectedDate, 'event')}
          >
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[18px]">add</span>
              <span>เพิ่ม</span>
            </span>
          </GlassButton>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <GlassCard className="lg:col-span-8 p-3 sm:p-4 rounded-3xl">
          {view === 'month' && renderMonth()}
          {view === 'week' && renderWeek()}
          {view === 'day' && renderDay()}
          {view === 'year' && renderYear()}
          {view === 'agenda' && renderAgenda()}
        </GlassCard>

        <GlassCard className="lg:col-span-4 p-4 rounded-3xl flex flex-col gap-4 h-fit">
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-neutral-200/80 dark:border-white/10">
            <div>
              <h3 className="text-lg font-bold">
                {selectedDateObj.getDate()} {THAI_MONTHS[selectedDateObj.getMonth()]}{' '}
                {formatYear(selectedDateObj.getFullYear(), profile.yearFormat)}
              </h3>
              {(selectedLunar || selectedHoliday) && (
                <div className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 flex-wrap">
                  {selectedLunar?.isWanPhra && (
                    <img src="./assets/wanphra.svg" alt="วันพระ" className="w-4 h-4 object-contain" />
                  )}
                  <span>
                    {[
                      selectedLunar?.label,
                      selectedLunar?.isWanPhra ? 'วันพระ' : null,
                      selectedHoliday
                    ]
                      .filter(Boolean)
                      .join(' • ')}
                  </span>
                </div>
              )}
            </div>
            <GlassButton
              size="sm"
              material="tinted"
              className="bg-brand text-white"
              onClick={() => onQuickAdd(selectedDate, 'event')}
            >
              + เพิ่ม
            </GlassButton>
          </div>

          {countdowns.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                  นับถอยหลังวันสำคัญ
                </h4>
                <GlassButton size="sm" onClick={() => onQuickAdd(selectedDate, 'countdown')}>
                  + เพิ่ม
                </GlassButton>
              </div>
              <div className="space-y-2">
                {countdowns.map((cd) => {
                  const todayZero = new Date();
                  todayZero.setHours(0, 0, 0, 0);
                  const diff = Math.round(
                    (parseDateKey(cd.startDate).getTime() - todayZero.getTime()) / 86400000
                  );
                  const badge =
                    diff > 0
                      ? `อีก ${diff} วัน`
                      : diff === 0
                        ? 'วันนี้'
                        : `ผ่านมาแล้ว ${Math.abs(diff)} วัน`;
                  return (
                    <div
                      key={cd.id}
                      onClick={() => onOpenItem(cd)}
                      className="p-2.5 rounded-xl border border-neutral-200/80 dark:border-white/10 flex items-center justify-between cursor-pointer hover:border-brand transition"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="material-symbols-outlined text-[16px] text-brand shrink-0">
                          hourglass_top
                        </span>
                        <span className="text-sm font-medium thai-truncate">{cd.title}</span>
                      </div>
                      <span className="text-xs font-semibold text-brand shrink-0 ml-2">{badge}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">
              รายการวันนี้
            </h4>
            {dayPanelItems.length === 0 ? (
              <p className="text-sm text-neutral-400 py-6 text-center">ยังไม่มีรายการในวันนี้</p>
            ) : (
              <div className="space-y-2">
                {dayPanelItems.map((item) => {
                  const cat = getCategory(item.categoryId);
                  const meta = ITEM_TYPE_META[item.type] || ITEM_TYPE_META.event;
                  const safeHref = sanitizeUrl(item.link);
                  return (
                    <div
                      key={item.id}
                      className="relative p-3 rounded-xl border border-neutral-200/80 dark:border-white/10 hover:border-brand transition flex items-start gap-2.5"
                    >
                      {item.type === 'task' ? (
                        <div className="pt-0.5 shrink-0">
                          <Checkbox
                            label=""
                            size="sm"
                            color={brandColor}
                            checked={Boolean(item.completed)}
                            onChange={() => onToggleTask(item)}
                          />
                        </div>
                      ) : (
                        <span
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0 mt-0.5"
                          style={{ backgroundColor: cat.color }}
                        >
                          <span className="material-symbols-outlined text-[16px]">{meta.icon}</span>
                        </span>
                      )}

                      <div onClick={() => onOpenItem(item)} className="flex-1 min-w-0 cursor-pointer">
                        <div className="flex items-center gap-1.5">
                          <p
                            className={`text-sm font-semibold thai-truncate ${
                              item.completed ? 'line-through text-neutral-400' : ''
                            }`}
                          >
                            {item.title}
                          </p>
                          {item.priority === 'high' && (
                            <GlassBadge
                              className="w-14 bg-brand text-white shrink-0"
                              dotColor="#ffffff"
                            >
                              ด่วน
                            </GlassBadge>
                          )}
                        </div>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                          {[
                            meta.label,
                            cat.name || null,
                            item.type !== 'note'
                              ? !item.allDay && item.startTime
                                ? item.endTime
                                  ? `${formatTimeDisplay(item.startTime, profile.timeFormat)} - ${formatTimeDisplay(item.endTime, profile.timeFormat)}`
                                  : formatTimeDisplay(item.startTime, profile.timeFormat)
                                : 'ตลอดวัน'
                              : null,
                            item.recurrence && item.recurrence !== 'none' ? 'เกิดซ้ำ' : null
                          ]
                            .filter(Boolean)
                            .join(' • ')}
                        </p>
                        {item.location && (
                          <p className="text-xs text-neutral-500 mt-1 thai-truncate">
                            สถานที่ : {item.location}
                          </p>
                        )}
                        {safeHref && (
                          <a
                            href={safeHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="text-xs text-brand underline mt-1 inline-block truncate max-w-full"
                          >
                            {safeHref}
                          </a>
                        )}
                        {item.details && (
                          <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-1 whitespace-pre-wrap">
                            {item.details}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
