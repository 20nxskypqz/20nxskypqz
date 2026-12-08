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
  getItemsForDate
} from './calendar-views.js';

function calcHabitStreak(logs) {
  if (!logs) return 0;
  let streak = 0;
  let cursor = formatDateKey(new Date());
  if (!logs[cursor]) cursor = shiftDateKey(cursor, -1);
  while (logs[cursor]) {
    streak++;
    cursor = shiftDateKey(cursor, -1);
  }
  return streak;
}

export function renderDashboardView(container, state, handlers) {
  container.replaceChildren();
  const today = new Date();
  const todayKey = formatDateKey(today);
  const todayItems = getItemsForDate(state.items, todayKey);
  const pendingTasks = state.items.filter((i) => i.type === 'task' && !i.completed);
  const countdowns = state.items.filter((i) => i.type === 'countdown');
  const todayClasses = state.timetable.filter((s) => Number(s.dayOfWeek) === today.getDay());
  const habitsDoneToday = state.habits.filter((h) => h.logs && h.logs[todayKey]).length;

  const weekItems = [];
  for (let i = 0; i < 7; i++) {
    const k = shiftDateKey(todayKey, i);
    const list = getItemsForDate(state.items, k);
    for (const item of list) weekItems.push({ dateKey: k, item });
  }

  const header = el('div', 'mb-5');
  header.appendChild(el('h2', 'text-2xl font-bold', `ภาพรวมวันนี้ • ${DAY_NAMES_FULL[today.getDay()]}ที่ ${today.getDate()} ${THAI_MONTHS[today.getMonth()]} ${formatYear(today.getFullYear(), state.profile.yearFormat)}`));
  container.appendChild(header);

  const statsGrid = el('div', 'grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5');
  const stats = [
    { label: 'รายการวันนี้', value: String(todayItems.length), icon: 'today' },
    { label: 'สัปดาห์นี้ (7 วัน)', value: String(weekItems.length), icon: 'date_range' },
    { label: 'งานค้างทั้งหมด', value: String(pendingTasks.length), icon: 'check_box' },
    { label: 'พฤติกรรมวันนี้', value: `${habitsDoneToday}/${state.habits.length}`, icon: 'local_fire_department' }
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
      left.appendChild(el('span', `text-sm truncate thai-text ${item.completed ? 'line-through text-neutral-400' : 'font-medium'}`, item.title));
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
  classCard.appendChild(el('h3', 'font-bold text-base mb-3', 'ตารางเรียน / ตารางประจำวันนี้'));
  if (todayClasses.length === 0) {
    classCard.appendChild(el('p', 'text-sm text-neutral-400 py-4 text-center', 'ไม่มีคาบเรียนในวันนี้'));
  } else {
    const list = el('div', 'space-y-2');
    for (const slot of todayClasses) {
      const row = el('div', 'p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2');
      const left = el('div', 'flex items-center gap-2.5 min-w-0');
      const bar = el('span', 'w-1.5 h-8 rounded-full shrink-0');
      bar.style.backgroundColor = slot.color || state.profile.brandColor || '#FF6411';
      left.appendChild(bar);
      const info = el('div', 'min-w-0');
      info.appendChild(el('div', 'text-sm font-semibold truncate thai-text', slot.subject));
      if (slot.room) info.appendChild(el('div', 'text-xs text-neutral-500 truncate', slot.room));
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
      left.appendChild(el('span', 'text-sm truncate thai-text', entry.item.title));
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
    const todayZero = new Date();
    todayZero.setHours(0, 0, 0, 0);
    const list = el('div', 'space-y-2');
    for (const cd of countdowns) {
      const target = parseDateKey(cd.startDate);
      const diff = Math.round((target - todayZero) / 86400000);
      const badge = diff > 0 ? `อีก ${diff} วัน` : diff === 0 ? 'วันนี้' : `ผ่านมาแล้ว ${Math.abs(diff)} วัน`;
      const row = el('div', 'p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:border-brand cursor-pointer flex items-center justify-between gap-2');
      const left = el('div', 'flex items-center gap-2 min-w-0');
      left.appendChild(el('span', 'material-symbols-outlined text-[18px] text-brand shrink-0', 'hourglass_top'));
      left.appendChild(el('span', 'text-sm font-medium truncate thai-text', cd.title));
      row.appendChild(left);
      row.appendChild(el('span', 'text-xs font-bold text-brand shrink-0', badge));
      row.addEventListener('click', () => handlers.onOpenItem(cd));
      list.appendChild(row);
    }
    cdCard.appendChild(list);
  }
  cols.appendChild(cdCard);

  container.appendChild(cols);
}

export function renderHabitsView(container, state, handlers) {
  container.replaceChildren();
  const top = el('div', 'flex items-center justify-between mb-4');
  top.appendChild(el('h2', 'text-2xl font-bold', 'ติดตามพฤติกรรม (7 วันล่าสุด)'));
  const addBtn = el('button', 'px-4 py-2 rounded-xl bg-brand text-white text-sm font-medium hover:bg-brandSoft transition flex items-center gap-1');
  addBtn.type = 'button';
  addBtn.appendChild(el('span', 'material-symbols-outlined text-[18px]', 'add'));
  addBtn.appendChild(el('span', '', 'เพิ่มพฤติกรรม'));
  addBtn.addEventListener('click', () => handlers.onOpenHabitModal(null));
  top.appendChild(addBtn);
  container.appendChild(top);

  if (state.habits.length === 0) {
    container.appendChild(el('p', 'text-sm text-neutral-400 text-center py-12 border border-dashed border-neutral-300 dark:border-neutral-700 rounded-2xl', 'ยังไม่มีพฤติกรรมที่ติดตาม กดปุ่มด้านบนเพื่อเริ่มสร้าง'));
    return;
  }

  const todayKey = formatDateKey(new Date());
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const k = shiftDateKey(todayKey, -i);
    days.push({ key: k, date: parseDateKey(k) });
  }

  const tableWrap = el('div', 'overflow-x-auto border border-neutral-200 dark:border-neutral-800 rounded-2xl');
  const list = el('div', 'min-w-[540px] divide-y divide-neutral-200 dark:divide-neutral-800');

  const headRow = el('div', 'grid grid-cols-12 items-center p-3 bg-neutral-50 dark:bg-neutral-900 text-xs font-semibold text-neutral-500');
  headRow.appendChild(el('div', 'col-span-4', 'พฤติกรรม'));
  for (const d of days) {
    const hCell = el('div', `col-span-1 text-center ${d.key === todayKey ? 'text-brand font-bold' : ''}`);
    hCell.appendChild(el('div', '', DAY_NAMES_SHORT[d.date.getDay()]));
    hCell.appendChild(el('div', '', String(d.date.getDate())));
    headRow.appendChild(hCell);
  }
  headRow.appendChild(el('div', 'col-span-1 text-center', 'ต่อเนื่อง'));
  list.appendChild(headRow);

  for (const habit of state.habits) {
    const row = el('div', 'grid grid-cols-12 items-center p-3');
    const nameCell = el('div', 'col-span-4 flex items-center gap-2 pr-2 cursor-pointer');
    const dot = el('span', 'w-3 h-3 rounded-full shrink-0');
    dot.style.backgroundColor = habit.color || state.profile.brandColor || '#FF6411';
    nameCell.appendChild(dot);
    nameCell.appendChild(el('span', 'text-sm font-semibold truncate thai-text', habit.name));
    nameCell.addEventListener('click', () => handlers.onOpenHabitModal(habit));
    row.appendChild(nameCell);

    for (const d of days) {
      const done = Boolean(habit.logs && habit.logs[d.key]);
      const cell = el('div', 'col-span-1 flex justify-center');
      const btn = el(
        'button',
        `w-8 h-8 rounded-lg border flex items-center justify-center transition ${
          done ? 'text-white border-transparent' : 'border-neutral-300 dark:border-neutral-700 hover:border-brand'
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

    const streak = calcHabitStreak(habit.logs);
    row.appendChild(el('div', 'col-span-1 text-center text-xs font-bold text-brand', `${streak} วัน`));
    list.appendChild(row);
  }

  tableWrap.appendChild(list);
  container.appendChild(tableWrap);
}

export function renderTimetableView(container, state, handlers) {
  container.replaceChildren();
  const top = el('div', 'flex items-center justify-between mb-4');
  top.appendChild(el('h2', 'text-2xl font-bold', 'ตารางเรียน / ตารางประจำสัปดาห์'));
  const addBtn = el('button', 'px-4 py-2 rounded-xl bg-brand text-white text-sm font-medium hover:bg-brandSoft transition flex items-center gap-1');
  addBtn.type = 'button';
  addBtn.appendChild(el('span', 'material-symbols-outlined text-[18px]', 'add'));
  addBtn.appendChild(el('span', '', 'เพิ่มคาบ / ตาราง'));
  addBtn.addEventListener('click', () => handlers.onOpenTimetableModal(null));
  top.appendChild(addBtn);
  container.appendChild(top);

  const order = state.profile.weekStart === 1 ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6];
  const grid = el('div', 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3');

  for (const dayIdx of order) {
    const slots = state.timetable.filter((s) => Number(s.dayOfWeek) === dayIdx);
    const card = el('div', 'p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 flex flex-col gap-2');
    const head = el('div', 'flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800');
    head.appendChild(el('h3', `font-bold text-sm ${dayIdx === 0 ? 'text-brand' : ''}`, DAY_NAMES_FULL[dayIdx]));
    const quick = el('button', 'text-xs text-neutral-400 hover:text-brand', '+ เพิ่ม');
    quick.type = 'button';
    quick.addEventListener('click', () => handlers.onOpenTimetableModal({ dayOfWeek: dayIdx, isNew: true }));
    head.appendChild(quick);
    card.appendChild(head);

    if (slots.length === 0) {
      card.appendChild(el('p', 'text-xs text-neutral-400 py-4 text-center', 'ว่าง'));
    } else {
      for (const slot of slots) {
        const box = el('div', 'p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:border-brand cursor-pointer transition flex items-start gap-2');
        const bar = el('span', 'w-1.5 h-10 rounded-full shrink-0');
        bar.style.backgroundColor = slot.color || state.profile.brandColor || '#FF6411';
        box.appendChild(bar);
        const body = el('div', 'min-w-0 flex-1');
        body.appendChild(el('div', 'text-sm font-semibold truncate thai-text', slot.subject));
        body.appendChild(
          el(
            'div',
            'text-xs text-neutral-500',
            `${formatTimeDisplay(slot.startTime, state.profile.timeFormat)} - ${formatTimeDisplay(slot.endTime, state.profile.timeFormat)}`
          )
        );
        if (slot.room) body.appendChild(el('div', 'text-xs text-neutral-400 truncate', slot.room));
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
  if (offset >= 1440 && offset % 1440 === 0) return `จะเริ่มในอีก ${offset / 1440} วัน`;
  if (offset >= 60 && offset % 60 === 0) return `จะเริ่มในอีก ${offset / 60} ชั่วโมง`;
  return `จะเริ่มในอีก ${offset} นาที`;
}

export function checkUpcomingNotifications(state) {
  if (!state.profile || !state.profile.notificationsEnabled) return;
  if (!('Notification' in window) || Notification.permission !== 'granted') return;

  const now = new Date();
  const todayKey = formatDateKey(now);
  const tomorrowKey = shiftDateKey(todayKey, 1);
  const candidates = [
    ...getItemsForDate(state.items, todayKey).map((item) => ({ item, dateKey: todayKey })),
    ...getItemsForDate(state.items, tomorrowKey).map((item) => ({ item, dateKey: tomorrowKey }))
  ];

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
