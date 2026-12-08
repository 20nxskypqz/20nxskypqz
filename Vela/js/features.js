import { THAI_MONTHS, formatDateKey } from './thai-calendar.js';
import {
  el,
  ITEM_TYPE_META,
  DAY_NAMES_SHORT,
  DAY_NAMES_FULL,
  parseDateKey,
  shiftDateKey,
  formatYear,
  formatTimeDisplay,
  getItemsForDate,
  getWeekStartDate
} from './calendar-views.js';

export function getCountdownBreakdown(item) {
  const now = new Date();
  const [y, m, d] = item.startDate.split('-').map(Number);
  const [hh, mm] = (!item.allDay && item.startTime ? item.startTime : '00:00').split(':').map(Number);
  const target = new Date(y, m - 1, d, hh, mm, 0);
  const isPast = target <= now;
  const from = isPast ? target : now;
  const to = isPast ? now : target;

  let years = to.getFullYear() - from.getFullYear();
  let months = to.getMonth() - from.getMonth();
  let days = to.getDate() - from.getDate();
  let hours = to.getHours() - from.getHours();
  let minutes = to.getMinutes() - from.getMinutes();

  if (minutes < 0) {
    minutes += 60;
    hours -= 1;
  }
  if (hours < 0) {
    hours += 24;
    days -= 1;
  }
  if (days < 0) {
    const prevMonthDays = new Date(to.getFullYear(), to.getMonth(), 0).getDate();
    days += prevMonthDays;
    months -= 1;
  }
  if (months < 0) {
    months += 12;
    years -= 1;
  }

  return { years, months, days, hours, minutes, isPast };
}

export function renderDashboardView(container, state, handlers) {
  container.replaceChildren();
  const today = new Date();
  const todayKey = formatDateKey(today);
  const todayItems = getItemsForDate(state.items, todayKey);
  const pendingTasks = state.items.filter((i) => i.type === 'task' && !i.completed).length +
    state.todoItems.filter((t) => !t.completed).length;
  const countdowns = state.items.filter((i) => i.type === 'countdown');
  const todayClasses = state.timetable.filter((s) => Number(s.dayOfWeek) === today.getDay());
  const todayHabits = state.habits.filter((h) => !Array.isArray(h.targetDays) || h.targetDays.length === 0 || h.targetDays.includes(today.getDay()));
  const habitsDoneToday = todayHabits.filter((h) => h.logs && h.logs[todayKey]).length;

  const weekItems = [];
  for (let i = 0; i < 7; i++) {
    const k = shiftDateKey(todayKey, i);
    const list = getItemsForDate(state.items, k);
    for (const item of list) weekItems.push({ dateKey: k, item });
  }

  const header = el('div', 'mb-5');
  header.appendChild(el('h2', 'text-2xl font-bold thai-text', `ภาพรวมวันนี้ • ${DAY_NAMES_FULL[today.getDay()]}ที่ ${today.getDate()} ${THAI_MONTHS[today.getMonth()]} ${formatYear(today.getFullYear(), state.profile.yearFormat)}`));
  container.appendChild(header);

  const statsGrid = el('div', 'grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5');
  const stats = [
    { label: 'รายการวันนี้', value: String(todayItems.length), icon: 'today' },
    { label: 'สัปดาห์นี้ (7 วัน)', value: String(weekItems.length), icon: 'date_range' },
    { label: 'งานค้างทั้งหมด', value: String(pendingTasks), icon: 'check_box' },
    { label: 'พฤติกรรมวันนี้', value: `${habitsDoneToday}/${todayHabits.length}`, icon: 'local_fire_department' }
  ];
  for (const st of stats) {
    const card = el('div', 'p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 flex items-center justify-between');
    const txt = el('div');
    txt.appendChild(el('div', 'text-xs text-neutral-500', st.label));
    txt.appendChild(el('div', 'text-2xl font-bold mt-0.5', st.value));
    card.appendChild(txt);
    card.appendChild(el('span', 'material-symbols-outlined text-2xl text-brand', st.icon));
    statsGrid.appendChild(card);
  }
  container.appendChild(statsGrid);

  const cols = el('div', 'grid grid-cols-1 lg:grid-cols-2 gap-5');

  const todayCard = el('div', 'p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800');
  const todayHead = el('div', 'flex items-center justify-between mb-3');
  todayHead.appendChild(el('h3', 'font-bold text-base', 'กิจกรรมและงานวันนี้'));
  const addTodayBtn = el('button', 'text-xs text-brand font-semibold hover:underline', '+ เพิ่มรายการ');
  addTodayBtn.type = 'button';
  addTodayBtn.addEventListener('click', () => handlers.onQuickAdd(todayKey));
  todayHead.appendChild(addTodayBtn);
  todayCard.appendChild(todayHead);

  if (todayItems.length === 0) {
    todayCard.appendChild(el('p', 'text-sm text-neutral-400 py-4 text-center', 'วันนี้ยังไม่มีรายการ'));
  } else {
    const list = el('div', 'space-y-2');
    for (const item of todayItems) {
      const cat = handlers.getCategory(item.categoryId);
      const typeMeta = ITEM_TYPE_META[item.type] || ITEM_TYPE_META.event;
      const row = el('div', 'p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:border-brand cursor-pointer flex items-center justify-between gap-2');
      const left = el('div', 'flex items-center gap-2 min-w-0');
      const badge = el('span', 'w-6 h-6 rounded-md flex items-center justify-center text-white shrink-0');
      badge.style.backgroundColor = cat.color || state.profile.brandColor || '#FF6411';
      badge.appendChild(el('span', 'material-symbols-outlined text-[14px]', typeMeta.icon));
      left.appendChild(badge);
      left.appendChild(el('span', `text-sm thai-truncate min-w-0 flex-1 ${item.completed ? 'line-through text-neutral-400' : 'font-medium'}`, item.title));
      row.appendChild(left);
      const timeTxt = !item.allDay && item.startTime ? formatTimeDisplay(item.startTime, state.profile.timeFormat) : 'ตลอดวัน';
      row.appendChild(el('span', 'text-xs text-neutral-400 shrink-0', timeTxt));
      row.addEventListener('click', () => handlers.onOpenItem(item));
      list.appendChild(row);
    }
    todayCard.appendChild(list);
  }
  cols.appendChild(todayCard);

  const classCard = el('div', 'p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800');
  classCard.appendChild(el('h3', 'font-bold text-base mb-3', 'ตารางเรียนวันนี้'));
  if (todayClasses.length === 0) {
    classCard.appendChild(el('p', 'text-sm text-neutral-400 py-4 text-center', 'ไม่มีคาบเรียนในวันนี้'));
  } else {
    const list = el('div', 'space-y-2');
    for (const slot of todayClasses) {
      const isSpecial = slot.slotType === 'lunch' || slot.slotType === 'free';
      const row = el(
        'div',
        `p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
          isSpecial
            ? 'border-dashed border-neutral-300 dark:border-neutral-700 bg-neutral-50/70 dark:bg-neutral-900/50'
            : 'border-neutral-200 dark:border-neutral-800'
        }`
      );
      const left = el('div', 'flex items-center gap-2.5 min-w-0');
      const bar = el('span', 'w-1.5 h-8 rounded-full shrink-0');
      bar.style.backgroundColor = slot.slotType === 'free' ? '#A3A3A3' : (slot.color || state.profile.brandColor || '#FF6411');
      left.appendChild(bar);
      const info = el('div', 'min-w-0');
      info.appendChild(el('div', 'text-sm font-semibold thai-truncate', slot.subject));
      if (slot.room) info.appendChild(el('div', 'text-xs text-neutral-500 thai-truncate', slot.room));
      left.appendChild(info);
      row.appendChild(left);
      row.appendChild(
        el(
          'span',
          'text-xs font-medium text-neutral-500 shrink-0',
          `${formatTimeDisplay(slot.startTime, state.profile.timeFormat)} - ${formatTimeDisplay(slot.endTime, state.profile.timeFormat)}`
        )
      );
      list.appendChild(row);
    }
    classCard.appendChild(list);
  }
  cols.appendChild(classCard);

  const weekCard = el('div', 'p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800');
  weekCard.appendChild(el('h3', 'font-bold text-base mb-3', 'แผนในอีก 7 วันข้างหน้า'));
  if (weekItems.length === 0) {
    weekCard.appendChild(el('p', 'text-sm text-neutral-400 py-4 text-center', 'สัปดาห์นี้ยังว่างอยู่'));
  } else {
    const list = el('div', 'space-y-2 max-h-64 overflow-y-auto');
    for (const entry of weekItems.slice(0, 12)) {
      const d = parseDateKey(entry.dateKey);
      const typeMeta = ITEM_TYPE_META[entry.item.type] || ITEM_TYPE_META.event;
      const row = el('div', 'p-2 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:border-brand cursor-pointer flex items-center justify-between gap-2');
      const left = el('div', 'flex items-center gap-1.5 min-w-0');
      left.appendChild(el('span', 'material-symbols-outlined text-[15px] text-brand shrink-0', typeMeta.icon));
      left.appendChild(el('span', 'text-sm thai-truncate min-w-0 flex-1', entry.item.title));
      row.appendChild(left);
      row.appendChild(el('span', 'text-xs text-neutral-500 shrink-0', `${d.getDate()} ${THAI_MONTHS[d.getMonth()]}`));
      row.addEventListener('click', () => handlers.onOpenItem(entry.item));
      list.appendChild(row);
    }
    weekCard.appendChild(list);
  }
  cols.appendChild(weekCard);

  const cdCard = el('div', 'p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800');
  const cdHead = el('div', 'flex items-center justify-between mb-3');
  cdHead.appendChild(el('h3', 'font-bold text-base', 'นับถอยหลังวันสำคัญ'));
  const addCdBtn = el('button', 'text-xs text-brand font-semibold hover:underline', '+ เพิ่มนับถอยหลัง');
  addCdBtn.type = 'button';
  addCdBtn.addEventListener('click', () => handlers.onQuickAdd(todayKey, 'countdown'));
  cdHead.appendChild(addCdBtn);
  cdCard.appendChild(cdHead);

  if (countdowns.length === 0) {
    cdCard.appendChild(el('p', 'text-sm text-neutral-400 py-4 text-center', 'ยังไม่มีรายการนับถอยหลัง'));
  } else {
    const list = el('div', 'space-y-3');
    for (const cd of countdowns) {
      const bd = getCountdownBreakdown(cd);
      const box = el('div', 'p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:border-brand cursor-pointer transition');
      const topRow = el('div', 'flex items-center justify-between gap-2 mb-2');
      const left = el('div', 'flex items-center gap-2 min-w-0');
      left.appendChild(el('span', 'material-symbols-outlined text-[18px] text-brand shrink-0', 'hourglass_top'));
      left.appendChild(el('span', 'text-sm font-bold thai-truncate', cd.title));
      topRow.appendChild(left);
      topRow.appendChild(el('span', 'text-[11px] text-neutral-400 shrink-0', bd.isPast ? 'ผ่านมาแล้ว' : 'เหลือเวลา'));
      box.appendChild(topRow);

      const unitsGrid = el('div', 'grid grid-cols-4 gap-1.5 text-center');
      const units = [
        { val: bd.years, label: 'ปี' },
        { val: bd.months, label: 'เดือน' },
        { val: bd.days, label: 'วัน' },
        { val: bd.hours, label: 'ชั่วโมง' }
      ];
      for (const u of units) {
        const cell = el('div', 'py-1.5 px-1 rounded-lg bg-neutral-50 dark:bg-neutral-900 border border-neutral-200/70 dark:border-neutral-800');
        cell.appendChild(el('div', 'text-base font-bold text-brand leading-tight', String(u.val)));
        cell.appendChild(el('div', 'text-[10px] text-neutral-500', u.label));
        unitsGrid.appendChild(cell);
      }
      box.appendChild(unitsGrid);
      box.addEventListener('click', () => handlers.onOpenItem(cd));
      list.appendChild(box);
    }
    cdCard.appendChild(list);
  }
  cols.appendChild(cdCard);

  container.appendChild(cols);
}

export function renderHabitsView(container, state, handlers) {
  container.replaceChildren();
  const todayKey = formatDateKey(new Date());
  const baseDate = shiftDateKey(todayKey, (state.habitWeekOffset || 0) * 7);
  const weekStartDate = getWeekStartDate(parseDateKey(baseDate), state.profile.weekStart || 0);
  const days = [];
  for (let i = 0; i < 7; i++) {
    const dt = new Date(weekStartDate.getFullYear(), weekStartDate.getMonth(), weekStartDate.getDate() + i);
    days.push({ key: formatDateKey(dt), date: dt });
  }

  const top = el('div', 'flex flex-wrap items-center justify-between gap-3 mb-4');
  const titleWrap = el('div');
  titleWrap.appendChild(el('h2', 'text-2xl font-bold', 'พฤติกรรม'));
  const firstD = days[0].date;
  const lastD = days[6].date;
  const rangeText = firstD.getMonth() === lastD.getMonth()
    ? `${firstD.getDate()} - ${lastD.getDate()} ${THAI_MONTHS[lastD.getMonth()]} ${formatYear(lastD.getFullYear(), state.profile.yearFormat)}`
    : `${firstD.getDate()} ${THAI_MONTHS[firstD.getMonth()]} - ${lastD.getDate()} ${THAI_MONTHS[lastD.getMonth()]} ${formatYear(lastD.getFullYear(), state.profile.yearFormat)}`;
  titleWrap.appendChild(el('p', 'text-xs text-neutral-500 mt-0.5', rangeText));
  top.appendChild(titleWrap);

  const controls = el('div', 'flex items-center gap-2');
  const prevBtn = el('button', 'p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:border-brand flex items-center');
  prevBtn.type = 'button';
  prevBtn.appendChild(el('span', 'material-symbols-outlined text-[19px]', 'chevron_left'));
  prevBtn.addEventListener('click', () => handlers.onShiftHabitWeek(-1));

  const thisWeekBtn = el('button', 'px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:border-brand text-xs font-medium', 'สัปดาห์นี้');
  thisWeekBtn.type = 'button';
  thisWeekBtn.addEventListener('click', () => handlers.onShiftHabitWeek(0));

  const nextBtn = el('button', 'p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:border-brand flex items-center');
  nextBtn.type = 'button';
  nextBtn.appendChild(el('span', 'material-symbols-outlined text-[19px]', 'chevron_right'));
  nextBtn.addEventListener('click', () => handlers.onShiftHabitWeek(1));

  const addBtn = el('button', 'px-3.5 py-1.5 rounded-xl bg-brand text-white text-sm font-medium hover:bg-brandSoft transition flex items-center gap-1');
  addBtn.type = 'button';
  addBtn.appendChild(el('span', 'material-symbols-outlined text-[18px]', 'add'));
  addBtn.appendChild(el('span', '', 'เพิ่มพฤติกรรม'));
  addBtn.addEventListener('click', () => handlers.onOpenHabitModal(null));

  controls.append(prevBtn, thisWeekBtn, nextBtn, addBtn);
  top.appendChild(controls);
  container.appendChild(top);

  if (state.habits.length === 0) {
    container.appendChild(el('p', 'text-sm text-neutral-400 text-center py-12 border border-dashed border-neutral-300 dark:border-neutral-700 rounded-2xl', 'ยังไม่มีพฤติกรรมที่ติดตาม กดปุ่มด้านบนเพื่อเริ่มสร้าง'));
    return;
  }

  const tableWrap = el('div', 'overflow-x-auto border border-neutral-200 dark:border-neutral-800 rounded-2xl');
  const list = el('div', 'min-w-[560px] divide-y divide-neutral-200 dark:divide-neutral-800');

  const headRow = el('div', 'grid grid-cols-12 items-center p-3 bg-neutral-50 dark:bg-neutral-900 text-xs font-semibold text-neutral-500');
  headRow.appendChild(el('div', 'col-span-4', 'พฤติกรรม'));
  for (const d of days) {
    const hCell = el('div', `col-span-1 text-center ${d.key === todayKey ? 'text-brand font-bold' : ''}`);
    hCell.appendChild(el('div', '', DAY_NAMES_SHORT[d.date.getDay()]));
    hCell.appendChild(el('div', '', String(d.date.getDate())));
    headRow.appendChild(hCell);
  }
  headRow.appendChild(el('div', 'col-span-1 text-center', 'สะสม'));
  list.appendChild(headRow);

  for (const habit of state.habits) {
    const targetDays = Array.isArray(habit.targetDays) && habit.targetDays.length > 0 ? habit.targetDays : [0, 1, 2, 3, 4, 5, 6];
    const row = el('div', 'grid grid-cols-12 items-center p-3');
    const nameCell = el('div', 'col-span-4 pr-2 cursor-pointer min-w-0');
    const nameLine = el('div', 'flex items-center gap-2 min-w-0');
    const dot = el('span', 'w-3 h-3 rounded-full shrink-0');
    dot.style.backgroundColor = habit.color || state.profile.brandColor || '#FF6411';
    nameLine.appendChild(dot);
    nameLine.appendChild(el('span', 'text-sm font-semibold thai-truncate min-w-0 flex-1', habit.name));
    nameCell.appendChild(nameLine);
    const daysSummary = targetDays.length === 7 ? 'ทุกวัน' : targetDays.map((idx) => DAY_NAMES_SHORT[idx]).join(' ');
    nameCell.appendChild(el('div', 'text-[11px] text-neutral-400 pl-5', daysSummary));
    nameCell.addEventListener('click', () => handlers.onOpenHabitModal(habit));
    row.appendChild(nameCell);

    for (const d of days) {
      const scheduled = targetDays.includes(d.date.getDay());
      const done = Boolean(habit.logs && habit.logs[d.key]);
      const cell = el('div', 'col-span-1 flex justify-center');
      const btn = el(
        'button',
        `w-8 h-8 rounded-lg border flex items-center justify-center transition ${
          done
            ? 'text-white border-transparent'
            : scheduled
              ? 'border-neutral-300 dark:border-neutral-600 hover:border-brand'
              : 'border-dashed border-neutral-200 dark:border-neutral-800 opacity-35 hover:opacity-80'
        }`
      );
      btn.type = 'button';
      if (done) {
        btn.style.backgroundColor = habit.color || state.profile.brandColor || '#FF6411';
        btn.appendChild(el('span', 'material-symbols-outlined text-[18px]', 'check'));
      }
      btn.addEventListener('click', () => handlers.onToggleHabitLog(habit, d.key));
      cell.appendChild(btn);
      row.appendChild(cell);
    }

    const totalDone = habit.logs ? Object.values(habit.logs).filter(Boolean).length : 0;
    row.appendChild(el('div', 'col-span-1 text-center text-xs font-bold text-brand', `${totalDone} วัน`));
    list.appendChild(row);
  }

  tableWrap.appendChild(list);
  container.appendChild(tableWrap);
}

export function renderTimetableView(container, state, handlers) {
  container.replaceChildren();
  const top = el('div', 'flex flex-wrap items-center justify-between gap-2 mb-4');
  top.appendChild(el('h2', 'text-2xl font-bold', 'ตารางเรียน'));

  const btns = el('div', 'flex flex-wrap items-center gap-2');
  const lunchBtn = el('button', 'px-3 py-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 hover:border-brand text-xs sm:text-sm font-medium flex items-center gap-1');
  lunchBtn.type = 'button';
  lunchBtn.appendChild(el('span', 'material-symbols-outlined text-[17px] text-brand', 'restaurant'));
  lunchBtn.appendChild(el('span', '', 'พักเที่ยง (จ.-ศ.)'));
  lunchBtn.addEventListener('click', () => handlers.onOpenTimetableModal({ isNew: true, slotType: 'lunch', monFri: true }));

  const freeBtn = el('button', 'px-3 py-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 hover:border-brand text-xs sm:text-sm font-medium flex items-center gap-1');
  freeBtn.type = 'button';
  freeBtn.appendChild(el('span', 'material-symbols-outlined text-[17px] text-neutral-500', 'event_available'));
  freeBtn.appendChild(el('span', '', 'คาบว่าง'));
  freeBtn.addEventListener('click', () => handlers.onOpenTimetableModal({ isNew: true, slotType: 'free' }));

  const addBtn = el('button', 'px-3.5 py-1.5 rounded-xl bg-brand text-white text-xs sm:text-sm font-medium hover:bg-brandSoft transition flex items-center gap-1');
  addBtn.type = 'button';
  addBtn.appendChild(el('span', 'material-symbols-outlined text-[18px]', 'add'));
  addBtn.appendChild(el('span', '', 'เพิ่มคาบเรียน'));
  addBtn.addEventListener('click', () => handlers.onOpenTimetableModal({ isNew: true, slotType: 'class' }));

  btns.append(lunchBtn, freeBtn, addBtn);
  top.appendChild(btns);
  container.appendChild(top);

  const order = state.profile.weekStart === 1 ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6];
  const grid = el('div', 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3');

  for (const dayIdx of order) {
    const slots = state.timetable.filter((s) => Number(s.dayOfWeek) === dayIdx);
    const card = el('div', 'p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 flex flex-col gap-2 min-w-0');
    const head = el('div', 'flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800');
    head.appendChild(el('h3', `font-bold text-sm ${dayIdx === 0 ? 'text-brand' : ''}`, DAY_NAMES_FULL[dayIdx]));
    const quick = el('button', 'text-xs text-neutral-400 hover:text-brand', '+ เพิ่ม');
    quick.type = 'button';
    quick.addEventListener('click', () => handlers.onOpenTimetableModal({ dayOfWeek: dayIdx, isNew: true, slotType: 'class' }));
    head.appendChild(quick);
    card.appendChild(head);

    if (slots.length === 0) {
      card.appendChild(el('p', 'text-xs text-neutral-400 py-4 text-center', 'ว่าง'));
    } else {
      for (const slot of slots) {
        const isLunch = slot.slotType === 'lunch';
        const isFree = slot.slotType === 'free';
        const box = el(
          'div',
          `p-2.5 rounded-xl border hover:border-brand cursor-pointer transition flex items-start gap-2.5 min-w-0 ${
            isLunch || isFree
              ? 'border-dashed border-neutral-300 dark:border-neutral-700 bg-neutral-50/70 dark:bg-neutral-900/50'
              : 'border-neutral-200 dark:border-neutral-800'
          }`
        );
        const bar = el('span', 'w-1.5 self-stretch rounded-full shrink-0');
        bar.style.backgroundColor = isFree ? '#A3A3A3' : (slot.color || state.profile.brandColor || '#FF6411');
        box.appendChild(bar);
        const body = el('div', 'min-w-0 flex-1');
        const subjRow = el('div', 'flex items-center gap-1 min-w-0');
        if (isLunch) subjRow.appendChild(el('span', 'material-symbols-outlined text-[15px] text-brand shrink-0', 'restaurant'));
        if (isFree) subjRow.appendChild(el('span', 'material-symbols-outlined text-[15px] text-neutral-400 shrink-0', 'event_available'));
        subjRow.appendChild(el('div', 'text-sm font-semibold thai-truncate min-w-0 flex-1', slot.subject));
        body.appendChild(subjRow);
        body.appendChild(
          el(
            'div',
            'text-xs text-neutral-500',
            `${formatTimeDisplay(slot.startTime, state.profile.timeFormat)} - ${formatTimeDisplay(slot.endTime, state.profile.timeFormat)}`
          )
        );
        if (slot.room) body.appendChild(el('div', 'text-xs text-neutral-400 thai-truncate', slot.room));
        box.appendChild(body);
        box.addEventListener('click', () => handlers.onOpenTimetableModal(slot));
        card.appendChild(box);
      }
    }
    grid.appendChild(card);
  }
  container.appendChild(grid);
}

const notifiedKeys = new Set();

function formatReminderBody(offset) {
  if (offset === 0) return 'ถึงเวลาเริ่มแล้ว';
  if (offset >= 10080 && offset % 10080 === 0) return `จะเริ่มในอีก ${offset / 10080} สัปดาห์`;
  if (offset >= 1440 && offset % 1440 === 0) return `จะเริ่มในอีก ${offset / 1440} วัน`;
  if (offset >= 60 && offset % 60 === 0) return `จะเริ่มในอีก ${offset / 60} ชั่วโมง`;
  return `จะเริ่มในอีก ${offset} นาที`;
}

export function checkUpcomingNotifications(state) {
  if (!state.profile || !state.profile.notificationsEnabled) return;
  if (!('Notification' in window) || Notification.permission !== 'granted') return;

  const now = new Date();
  const todayKey = formatDateKey(now);
  const candidates = [];
  for (let offsetDays = 0; offsetDays <= 7; offsetDays++) {
    const dk = shiftDateKey(todayKey, offsetDays);
    for (const item of getItemsForDate(state.items, dk)) {
      candidates.push({ item, dateKey: dk });
    }
  }

  for (const { item, dateKey } of candidates) {
    if (item.completed || item.type === 'note') continue;
    const reminders = Array.isArray(item.reminders) && item.reminders.length
      ? item.reminders
      : (state.profile.defaultReminders || [15]);

    const [y, m, d] = dateKey.split('-').map(Number);
    const [hh, mm] = (!item.allDay && item.startTime ? item.startTime : '09:00').split(':').map(Number);
    const eventTime = new Date(y, m - 1, d, hh, mm, 0).getTime();
    const diffMin = Math.round((eventTime - now.getTime()) / 60000);

    for (const offset of reminders) {
      const tag = `${item.id}_${dateKey}_${offset}`;
      if (diffMin <= offset && diffMin >= offset - 1 && !notifiedKeys.has(tag)) {
        notifiedKeys.add(tag);
        new Notification(`Vela : ${item.title}`, {
          body: formatReminderBody(offset),
          icon: 'assets/icon.svg'
        });
      }
    }
  }
}
