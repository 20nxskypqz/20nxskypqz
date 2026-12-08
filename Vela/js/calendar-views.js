import { THAI_MONTHS, formatDateKey, getThaiHoliday, getLunarInfo } from './thai-calendar.js';

export const DAY_NAMES_SHORT = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
export const DAY_NAMES_FULL = ['วันอาทิตย์', 'วันจันทร์', 'วันอังคาร', 'วันพุธ', 'วันพฤหัสบดี', 'วันศุกร์', 'วันเสาร์'];

export const ITEM_TYPE_META = {
  event: { label: 'กิจกรรม', icon: 'event' },
  task: { label: 'สิ่งที่ต้องทำ', icon: 'check_circle' },
  note: { label: 'โน้ต', icon: 'sticky_note_2' },
  countdown: { label: 'นับถอยหลัง', icon: 'hourglass_top' }
};

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

export function createWanPhraIcon(label, sizeClass = 'w-4 h-4') {
  const img = el('img', `${sizeClass} object-contain shrink-0`);
  img.src = 'assets/wanphra.svg';
  img.alt = 'วันพระ';
  img.title = label ? `วันพระ (${label})` : 'วันพระ';
  return img;
}

export function parseDateKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function shiftDateKey(key, diffDays) {
  const dt = parseDateKey(key);
  dt.setDate(dt.getDate() + diffDays);
  return formatDateKey(dt);
}

export function formatYear(year, yearFormat) {
  return yearFormat === 'ad' ? String(year) : String(year + 543);
}

export function formatTimeDisplay(timeStr, timeFormat) {
  if (!timeStr) return '';
  if (timeFormat !== '12') return timeStr;
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr} ${suffix}`;
}

export function occursOnDate(item, dateKey) {
  if (!item.startDate || dateKey < item.startDate) return false;
  const rec = item.recurrence || 'none';
  if (rec === 'none') {
    const end = item.endDate && item.endDate >= item.startDate ? item.endDate : item.startDate;
    return dateKey >= item.startDate && dateKey <= end;
  }
  if (rec === 'daily') return true;
  const start = parseDateKey(item.startDate);
  const target = parseDateKey(dateKey);
  if (rec === 'weekly') return start.getDay() === target.getDay();
  if (rec === 'monthly') return start.getDate() === target.getDate();
  if (rec === 'yearly') return start.getMonth() === target.getMonth() && start.getDate() === target.getDate();
  return false;
}

export function getItemsForDate(items, dateKey) {
  return items
    .filter((i) => occursOnDate(i, dateKey))
    .sort((a, b) => {
      if (a.allDay && !b.allDay) return -1;
      if (!a.allDay && b.allDay) return 1;
      return (a.startTime || '').localeCompare(b.startTime || '');
    });
}

export function getWeekStartDate(dateObj, weekStart) {
  const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
  const diff = (d.getDay() - weekStart + 7) % 7;
  d.setDate(d.getDate() - diff);
  return d;
}

export function renderCalendarHeaderTitle(state) {
  const yf = state.profile.yearFormat;
  const focus = parseDateKey(state.selectedDate);
  if (state.view === 'month') {
    return `${THAI_MONTHS[state.currentMonth.getMonth()]} ${formatYear(state.currentMonth.getFullYear(), yf)}`;
  }
  if (state.view === 'week') {
    const start = getWeekStartDate(focus, state.profile.weekStart);
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    if (start.getMonth() === end.getMonth()) {
      return `${start.getDate()} - ${end.getDate()} ${THAI_MONTHS[end.getMonth()]} ${formatYear(end.getFullYear(), yf)}`;
    }
    return `${start.getDate()} ${THAI_MONTHS[start.getMonth()]} - ${end.getDate()} ${THAI_MONTHS[end.getMonth()]} ${formatYear(end.getFullYear(), yf)}`;
  }
  if (state.view === 'day') {
    return `${DAY_NAMES_FULL[focus.getDay()]}ที่ ${focus.getDate()} ${THAI_MONTHS[focus.getMonth()]} ${formatYear(focus.getFullYear(), yf)}`;
  }
  if (state.view === 'year') {
    return `ปี ${formatYear(state.currentMonth.getFullYear(), yf)}`;
  }
  if (state.view === 'agenda') {
    return 'รายการทั้งหมด';
  }
  return '';
}

export function renderMonthView(container, state, filteredItems, handlers) {
  container.replaceChildren();
  const weekStart = state.profile.weekStart || 0;
  const headerRow = el('div', 'grid grid-cols-7 text-center text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-2');
  for (let i = 0; i < 7; i++) {
    const dayIdx = (weekStart + i) % 7;
    headerRow.appendChild(el('div', dayIdx === 0 ? 'text-brand' : '', DAY_NAMES_SHORT[dayIdx]));
  }
  container.appendChild(headerRow);

  const grid = el('div', 'grid grid-cols-7 gap-1 sm:gap-1.5');
  const year = state.currentMonth.getFullYear();
  const month = state.currentMonth.getMonth();
  const firstDay = (new Date(year, month, 1).getDay() - weekStart + 7) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();
  const todayKey = formatDateKey(new Date());
  const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;

  for (let i = 0; i < totalCells; i++) {
    let cellDate;
    let isCurrentMonth = true;
    if (i < firstDay) {
      cellDate = new Date(year, month - 1, prevMonthDays - firstDay + i + 1);
      isCurrentMonth = false;
    } else if (i >= firstDay + daysInMonth) {
      cellDate = new Date(year, month + 1, i - firstDay - daysInMonth + 1);
      isCurrentMonth = false;
    } else {
      cellDate = new Date(year, month, i - firstDay + 1);
    }

    const key = formatDateKey(cellDate);
    const holiday = state.profile.showHolidays ? getThaiHoliday(cellDate) : null;
    const lunar = state.profile.showLunar ? getLunarInfo(cellDate) : { isWanPhra: false, label: '' };
    const dayItems = getItemsForDate(filteredItems, key);
    const isSelected = key === state.selectedDate;
    const isToday = key === todayKey;

    const cell = el(
      'div',
      `calendar-cell text-left p-1.5 rounded-xl border transition flex flex-col gap-1 cursor-pointer min-w-0 ${
        isSelected
          ? 'border-brand ring-1 ring-brand bg-brand/5 dark:bg-brand/10'
          : 'border-neutral-200 dark:border-neutral-800 hover:border-brandSoft'
      } ${isCurrentMonth ? '' : 'opacity-35'}`
    );

    cell.addEventListener('dragover', (e) => {
      e.preventDefault();
      cell.classList.add('ring-2', 'ring-brand');
    });
    cell.addEventListener('dragleave', () => {
      cell.classList.remove('ring-2', 'ring-brand');
    });
    cell.addEventListener('drop', (e) => {
      e.preventDefault();
      cell.classList.remove('ring-2', 'ring-brand');
      const itemId = e.dataTransfer.getData('text/plain');
      if (itemId) handlers.onMoveItem(itemId, key);
    });

    const topRow = el('div', 'flex items-center justify-between w-full');
    const dateNum = el(
      'span',
      `text-xs sm:text-sm font-semibold w-6 h-6 flex items-center justify-center rounded-full ${
        isToday ? 'bg-brand text-white' : cellDate.getDay() === 0 ? 'text-brand' : ''
      }`,
      String(cellDate.getDate())
    );
    topRow.appendChild(dateNum);

    if (lunar.isWanPhra) {
      topRow.appendChild(createWanPhraIcon(lunar.label, 'w-4 h-4'));
    }
    cell.appendChild(topRow);

    if (holiday) {
      cell.appendChild(el('div', 'text-[10px] text-brand thai-truncate w-full', holiday));
    }

    const pills = el('div', 'flex flex-col gap-1 w-full min-w-0');
    for (const item of dayItems.slice(0, 3)) {
      const cat = handlers.getCategory(item.categoryId);
      const meta = ITEM_TYPE_META[item.type] || ITEM_TYPE_META.event;
      const pill = el(
        'div',
        `text-[11px] px-1.5 rounded text-white cursor-grab flex items-center gap-1 min-w-0 ${item.completed ? 'line-through opacity-50' : ''}`
      );
      pill.style.backgroundColor = cat.color || state.profile.brandColor || '#FF6411';
      pill.draggable = true;
      pill.appendChild(el('span', 'material-symbols-outlined text-[12px] shrink-0', meta.icon));
      pill.appendChild(el('span', 'thai-truncate min-w-0 flex-1', item.title));
      pill.addEventListener('dragstart', (e) => {
        e.stopPropagation();
        e.dataTransfer.setData('text/plain', item.id);
      });
      pill.addEventListener('click', (e) => {
        e.stopPropagation();
        handlers.onSelectDate(key);
        handlers.onOpenItem(item);
      });
      pills.appendChild(pill);
    }

    if (dayItems.length > 3) {
      pills.appendChild(el('div', 'text-[10px] text-neutral-400 thai-text', `+${dayItems.length - 3}`));
    }
    cell.appendChild(pills);

    cell.addEventListener('click', () => handlers.onSelectDate(key));
    cell.addEventListener('dblclick', () => {
      handlers.onSelectDate(key);
      handlers.onQuickAdd(key);
    });
    grid.appendChild(cell);
  }
  container.appendChild(grid);
}

export function renderWeekView(container, state, filteredItems, handlers) {
  container.replaceChildren();
  const focus = parseDateKey(state.selectedDate);
  const start = getWeekStartDate(focus, state.profile.weekStart || 0);
  const todayKey = formatDateKey(new Date());
  const grid = el('div', 'grid grid-cols-1 sm:grid-cols-7 gap-2');

  for (let i = 0; i < 7; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const key = formatDateKey(d);
    const dayItems = getItemsForDate(filteredItems, key);
    const holiday = state.profile.showHolidays ? getThaiHoliday(d) : null;
    const lunar = state.profile.showLunar ? getLunarInfo(d) : { isWanPhra: false, label: '' };
    const isToday = key === todayKey;
    const isSelected = key === state.selectedDate;

    const col = el(
      'div',
      `rounded-xl border p-2.5 min-h-[140px] sm:min-h-[340px] flex flex-col gap-2 cursor-pointer transition min-w-0 ${
        isSelected ? 'border-brand bg-brand/5 dark:bg-brand/10' : 'border-neutral-200 dark:border-neutral-800'
      }`
    );

    col.addEventListener('dragover', (e) => {
      e.preventDefault();
      col.classList.add('ring-2', 'ring-brand');
    });
    col.addEventListener('dragleave', () => col.classList.remove('ring-2', 'ring-brand'));
    col.addEventListener('drop', (e) => {
      e.preventDefault();
      col.classList.remove('ring-2', 'ring-brand');
      const itemId = e.dataTransfer.getData('text/plain');
      if (itemId) handlers.onMoveItem(itemId, key);
    });

    const head = el('div', 'flex items-center justify-between pb-1.5 border-b border-neutral-200 dark:border-neutral-800');
    const leftHead = el('div', 'flex items-center gap-1');
    leftHead.appendChild(el('span', `text-xs font-semibold ${d.getDay() === 0 ? 'text-brand' : 'text-neutral-500'}`, DAY_NAMES_SHORT[d.getDay()]));
    if (lunar.isWanPhra) leftHead.appendChild(createWanPhraIcon(lunar.label, 'w-3.5 h-3.5'));
    head.appendChild(leftHead);
    head.appendChild(
      el(
        'span',
        `text-sm font-bold w-7 h-7 rounded-full flex items-center justify-center ${isToday ? 'bg-brand text-white' : ''}`,
        String(d.getDate())
      )
    );
    col.appendChild(head);

    if (holiday) col.appendChild(el('div', 'text-[11px] text-brand font-medium thai-truncate', holiday));

    const list = el('div', 'flex flex-col gap-1.5 flex-1 min-w-0');
    for (const item of dayItems) {
      const cat = handlers.getCategory(item.categoryId);
      const meta = ITEM_TYPE_META[item.type] || ITEM_TYPE_META.event;
      const card = el(
        'div',
        `px-1.5 py-1 rounded-lg text-xs text-white cursor-grab min-w-0 ${item.completed ? 'line-through opacity-50' : ''}`
      );
      card.style.backgroundColor = cat.color || state.profile.brandColor || '#FF6411';
      card.draggable = true;
      card.addEventListener('dragstart', (e) => {
        e.stopPropagation();
        e.dataTransfer.setData('text/plain', item.id);
      });
      if (!item.allDay && item.startTime) {
        card.appendChild(el('div', 'text-[10px] opacity-85', formatTimeDisplay(item.startTime, state.profile.timeFormat)));
      }
      const titleLine = el('div', 'flex items-center gap-1 min-w-0');
      titleLine.appendChild(el('span', 'material-symbols-outlined text-[13px] shrink-0', meta.icon));
      titleLine.appendChild(el('span', 'font-medium thai-truncate min-w-0 flex-1', item.title));
      card.appendChild(titleLine);
      card.addEventListener('click', (e) => {
        e.stopPropagation();
        handlers.onSelectDate(key);
        handlers.onOpenItem(item);
      });
      list.appendChild(card);
    }
    col.appendChild(list);

    col.addEventListener('click', () => handlers.onSelectDate(key));
    grid.appendChild(col);
  }
  container.appendChild(grid);
}

export function renderDayView(container, state, filteredItems, handlers) {
  container.replaceChildren();
  const key = state.selectedDate;
  const d = parseDateKey(key);
  const holiday = state.profile.showHolidays ? getThaiHoliday(d) : null;
  const lunar = state.profile.showLunar ? getLunarInfo(d) : null;
  const dayItems = getItemsForDate(filteredItems, key);

  const banner = el('div', 'p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 mb-3 flex flex-wrap items-center justify-between gap-2');
  const info = el('div');
  info.appendChild(el('div', 'font-bold text-lg', `${DAY_NAMES_FULL[d.getDay()]}ที่ ${d.getDate()} ${THAI_MONTHS[d.getMonth()]} ${formatYear(d.getFullYear(), state.profile.yearFormat)}`));
  const subRow = el('div', 'flex items-center gap-1.5 text-xs text-brand mt-0.5 flex-wrap');
  const subParts = [];
  if (lunar) {
    if (lunar.isWanPhra) subRow.appendChild(createWanPhraIcon(lunar.label, 'w-4 h-4'));
    subParts.push(lunar.label);
    if (lunar.isWanPhra) subParts.push('วันพระ');
  }
  if (holiday) subParts.push(holiday);
  if (subParts.length) {
    subRow.appendChild(el('span', '', subParts.join(' • ')));
    info.appendChild(subRow);
  }
  banner.appendChild(info);
  container.appendChild(banner);

  const allDayItems = dayItems.filter((i) => i.allDay || !i.startTime);
  if (allDayItems.length) {
    const box = el('div', 'mb-3 p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800');
    box.appendChild(el('div', 'text-xs font-semibold text-neutral-500 mb-2', 'ตลอดวัน'));
    const wrap = el('div', 'flex flex-wrap gap-1.5');
    for (const item of allDayItems) {
      const cat = handlers.getCategory(item.categoryId);
      const meta = ITEM_TYPE_META[item.type] || ITEM_TYPE_META.event;
      const chip = el('button', `px-2.5 py-1 rounded-lg text-xs text-white font-medium flex items-center gap-1 ${item.completed ? 'line-through opacity-50' : ''}`);
      chip.type = 'button';
      chip.style.backgroundColor = cat.color || state.profile.brandColor || '#FF6411';
      chip.appendChild(el('span', 'material-symbols-outlined text-[14px]', meta.icon));
      chip.appendChild(el('span', 'thai-text', item.title));
      chip.addEventListener('click', () => handlers.onOpenItem(item));
      wrap.appendChild(chip);
    }
    box.appendChild(wrap);
    container.appendChild(box);
  }

  const timedItems = dayItems.filter((i) => !i.allDay && i.startTime);
  const timeline = el('div', 'space-y-1');
  for (let h = 0; h <= 24; h++) {
    const isEndBoundary = h === 24;
    const hourStr = isEndBoundary ? '00' : String(h).padStart(2, '0');
    const slotItems = isEndBoundary ? [] : timedItems.filter((i) => i.startTime.startsWith(`${hourStr}:`));
    const row = el('div', 'flex gap-3 items-start py-1.5 border-t border-neutral-100 dark:border-neutral-800/80');
    row.appendChild(el('div', 'w-16 text-xs text-neutral-400 shrink-0 pt-0.5', formatTimeDisplay(`${hourStr}:00`, state.profile.timeFormat)));
    const col = el('div', `flex-1 space-y-1 ${isEndBoundary ? 'min-h-[8px]' : 'min-h-[24px]'}`);
    for (const item of slotItems) {
      const cat = handlers.getCategory(item.categoryId);
      const meta = ITEM_TYPE_META[item.type] || ITEM_TYPE_META.event;
      const bar = el('div', 'p-2 rounded-lg text-xs text-white cursor-pointer flex items-center justify-between gap-2');
      bar.style.backgroundColor = cat.color || state.profile.brandColor || '#FF6411';
      const left = el('div', 'flex items-center gap-1.5 min-w-0');
      left.appendChild(el('span', 'material-symbols-outlined text-[15px] shrink-0', meta.icon));
      left.appendChild(el('span', 'font-semibold thai-truncate min-w-0 flex-1', item.title));
      bar.appendChild(left);
      const tRange = item.endTime
        ? `${formatTimeDisplay(item.startTime, state.profile.timeFormat)} - ${formatTimeDisplay(item.endTime, state.profile.timeFormat)}`
        : formatTimeDisplay(item.startTime, state.profile.timeFormat);
      bar.appendChild(el('span', 'opacity-85 shrink-0', tRange));
      bar.addEventListener('click', () => handlers.onOpenItem(item));
      col.appendChild(bar);
    }
    row.appendChild(col);
    timeline.appendChild(row);
  }
  container.appendChild(timeline);
}

export function renderYearView(container, state, filteredItems, handlers) {
  container.replaceChildren();
  const year = state.currentMonth.getFullYear();
  const weekStart = state.profile.weekStart || 0;
  const todayKey = formatDateKey(new Date());
  const grid = el('div', 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4');

  for (let m = 0; m < 12; m++) {
    const card = el('div', 'p-3 rounded-xl border border-neutral-200 dark:border-neutral-800');
    const title = el('button', 'text-sm font-bold mb-2 hover:text-brand transition block text-left', THAI_MONTHS[m]);
    title.type = 'button';
    title.addEventListener('click', () => handlers.onJumpMonth(year, m));
    card.appendChild(title);

    const head = el('div', 'grid grid-cols-7 text-center text-[10px] text-neutral-400 mb-1');
    for (let i = 0; i < 7; i++) {
      head.appendChild(el('div', '', DAY_NAMES_SHORT[(weekStart + i) % 7]));
    }
    card.appendChild(head);

    const daysGrid = el('div', 'grid grid-cols-7 gap-0.5 text-center text-[11px]');
    const firstDay = (new Date(year, m, 1).getDay() - weekStart + 7) % 7;
    const daysInMonth = new Date(year, m + 1, 0).getDate();

    for (let b = 0; b < firstDay; b++) {
      daysGrid.appendChild(el('div', '', ''));
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const key = formatDateKey(new Date(year, m, d));
      const hasItems = filteredItems.some((item) => occursOnDate(item, key));
      const isToday = key === todayKey;
      const btn = el(
        'button',
        `py-1 rounded-md relative transition hover:bg-brand/15 ${isToday ? 'bg-brand text-white font-bold' : ''}`,
        String(d)
      );
      btn.type = 'button';
      if (hasItems && !isToday) {
        const dot = el('span', 'w-1 h-1 rounded-full bg-brand absolute bottom-0.5 left-1/2 -translate-x-1/2');
        btn.appendChild(dot);
      }
      btn.addEventListener('click', () => handlers.onJumpDate(key));
      daysGrid.appendChild(btn);
    }
    card.appendChild(daysGrid);
    grid.appendChild(card);
  }
  container.appendChild(grid);
}

export function renderAgendaView(container, state, filteredItems, handlers) {
  container.replaceChildren();
  const sorted = [...filteredItems].sort((a, b) => (a.startDate || '').localeCompare(b.startDate || ''));
  if (sorted.length === 0) {
    container.appendChild(el('p', 'text-sm text-neutral-400 text-center py-12', 'ไม่พบรายการที่ตรงกับเงื่อนไข'));
    return;
  }

  const grouped = new Map();
  for (const item of sorted) {
    const k = item.startDate || 'ไม่ระบุวัน';
    if (!grouped.has(k)) grouped.set(k, []);
    grouped.get(k).push(item);
  }

  const wrap = el('div', 'space-y-4');
  for (const [dateKey, list] of grouped.entries()) {
    const section = el('div');
    const d = parseDateKey(dateKey);
    const label = `${DAY_NAMES_FULL[d.getDay()]}ที่ ${d.getDate()} ${THAI_MONTHS[d.getMonth()]} ${formatYear(d.getFullYear(), state.profile.yearFormat)}`;
    section.appendChild(el('h3', 'text-xs font-bold text-neutral-500 dark:text-neutral-400 mb-2 pb-1 border-b border-neutral-200 dark:border-neutral-800', label));

    const itemsBox = el('div', 'space-y-2');
    for (const item of list) {
      const cat = handlers.getCategory(item.categoryId);
      const typeMeta = ITEM_TYPE_META[item.type] || ITEM_TYPE_META.event;
      const row = el('div', 'p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:border-brand transition flex items-center justify-between gap-3 cursor-pointer');
      const left = el('div', 'flex items-center gap-2.5 min-w-0');
      const iconBox = el('span', 'w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0');
      iconBox.style.backgroundColor = cat.color || state.profile.brandColor || '#FF6411';
      iconBox.appendChild(el('span', 'material-symbols-outlined text-[16px]', typeMeta.icon));
      left.appendChild(iconBox);
      const textWrap = el('div', 'min-w-0');
      textWrap.appendChild(el('div', `text-sm font-semibold thai-truncate ${item.completed ? 'line-through text-neutral-400' : ''}`, item.title));
      const meta = [typeMeta.label];
      if (cat.name) meta.push(cat.name);
      if (!item.allDay && item.startTime) meta.push(formatTimeDisplay(item.startTime, state.profile.timeFormat));
      if (item.recurrence && item.recurrence !== 'none') meta.push('เกิดซ้ำ');
      textWrap.appendChild(el('div', 'text-xs text-neutral-500', meta.join(' • ')));
      left.appendChild(textWrap);
      row.appendChild(left);

      if (item.priority === 'high') {
        row.appendChild(el('span', 'text-[10px] px-2 py-0.5 rounded bg-brand text-white shrink-0', 'ด่วน'));
      }
      row.addEventListener('click', () => handlers.onOpenItem(item));
      itemsBox.appendChild(row);
    }
    section.appendChild(itemsBox);
    wrap.appendChild(section);
  }
  container.appendChild(wrap);
}
