import { APP_VERSION, BRAND_PRESETS, REMINDER_PRESETS, DEFAULT_PROFILE } from './config.js';
import {
  loginWithGoogle,
  loginWithEmail,
  registerWithEmail,
  logoutUser,
  watchAuth
} from './auth.js';
import {
  getUserProfile,
  updateUserProfile,
  subscribeCategories,
  createCategory,
  removeCategory,
  subscribeItems,
  saveItem,
  removeItem,
  subscribeHabits,
  saveHabit,
  removeHabit,
  subscribeTimetable,
  saveTimetableSlot,
  removeTimetableSlot
} from './store.js';
import { THAI_MONTHS, formatDateKey, getThaiHoliday, getLunarInfo } from './thai-calendar.js';
import {
  el,
  ITEM_TYPE_META,
  createWanPhraIcon,
  parseDateKey,
  shiftDateKey,
  formatYear,
  formatTimeDisplay,
  getItemsForDate,
  renderCalendarHeaderTitle,
  renderMonthView,
  renderWeekView,
  renderDayView,
  renderYearView,
  renderAgendaView
} from './calendar-views.js';
import {
  renderDashboardView,
  renderHabitsView,
  renderTimetableView,
  checkUpcomingNotifications
} from './features.js';

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

const state = {
  user: null,
  profile: { ...DEFAULT_PROFILE },
  authMode: 'login',
  view: 'month',
  currentMonth: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  selectedDate: formatDateKey(new Date()),
  searchQuery: '',
  filterCategory: 'all',
  categories: [],
  items: [],
  habits: [],
  timetable: [],
  selectedType: 'event',
  draftItemReminders: [15],
  draftDefaultReminders: [15],
  draftTheme: 'light',
  draftBrandColor: '#FF6411',
  unsubs: []
};

const dom = {
  themeColorMeta: document.getElementById('themeColorMeta'),
  loginScreen: document.getElementById('loginScreen'),
  loginVersion: document.getElementById('loginVersion'),
  googleLoginBtn: document.getElementById('googleLoginBtn'),
  authTabLogin: document.getElementById('authTabLogin'),
  authTabRegister: document.getElementById('authTabRegister'),
  emailAuthForm: document.getElementById('emailAuthForm'),
  authEmail: document.getElementById('authEmail'),
  authPassword: document.getElementById('authPassword'),
  togglePasswordBtn: document.getElementById('togglePasswordBtn'),
  togglePasswordIcon: document.getElementById('togglePasswordIcon'),
  emailAuthSubmitIcon: document.getElementById('emailAuthSubmitIcon'),
  emailAuthSubmitText: document.getElementById('emailAuthSubmitText'),
  loginError: document.getElementById('loginError'),
  appShell: document.getElementById('appShell'),
  appVersion: document.getElementById('appVersion'),
  syncDot: document.getElementById('syncDot'),
  syncStatus: document.getElementById('syncStatus'),
  settingsBtn: document.getElementById('settingsBtn'),
  logoutBtn: document.getElementById('logoutBtn'),
  navTabs: document.querySelectorAll('.nav-tab'),
  calendarToolbar: document.getElementById('calendarToolbar'),
  prevPeriodBtn: document.getElementById('prevPeriodBtn'),
  todayBtn: document.getElementById('todayBtn'),
  nextPeriodBtn: document.getElementById('nextPeriodBtn'),
  periodTitle: document.getElementById('periodTitle'),
  searchInput: document.getElementById('searchInput'),
  categoryFilter: document.getElementById('categoryFilter'),
  quickAddBtn: document.getElementById('quickAddBtn'),
  calendarLayout: document.getElementById('calendarLayout'),
  calendarViewContainer: document.getElementById('calendarViewContainer'),
  featureLayout: document.getElementById('featureLayout'),
  selectedDateTitle: document.getElementById('selectedDateTitle'),
  selectedDateMeta: document.getElementById('selectedDateMeta'),
  panelAddBtn: document.getElementById('panelAddBtn'),
  countdownSection: document.getElementById('countdownSection'),
  addCountdownQuickBtn: document.getElementById('addCountdownQuickBtn'),
  countdownList: document.getElementById('countdownList'),
  dayItemsList: document.getElementById('dayItemsList'),
  itemModal: document.getElementById('itemModal'),
  modalTitle: document.getElementById('modalTitle'),
  closeModalBtn: document.getElementById('closeModalBtn'),
  cancelModalBtn: document.getElementById('cancelModalBtn'),
  itemForm: document.getElementById('itemForm'),
  itemId: document.getElementById('itemId'),
  itemTitleLabel: document.getElementById('itemTitleLabel'),
  itemTitle: document.getElementById('itemTitle'),
  allDayRecurrenceRow: document.getElementById('allDayRecurrenceRow'),
  allDayWrap: document.getElementById('allDayWrap'),
  recurrenceWrap: document.getElementById('recurrenceWrap'),
  itemAllDay: document.getElementById('itemAllDay'),
  itemRecurrence: document.getElementById('itemRecurrence'),
  dateRow: document.getElementById('dateRow'),
  startDateLabel: document.getElementById('startDateLabel'),
  endDateWrap: document.getElementById('endDateWrap'),
  itemStartDate: document.getElementById('itemStartDate'),
  itemStartTime: document.getElementById('itemStartTime'),
  itemEndDate: document.getElementById('itemEndDate'),
  itemEndTime: document.getElementById('itemEndTime'),
  itemCategory: document.getElementById('itemCategory'),
  addCategoryBtn: document.getElementById('addCategoryBtn'),
  priorityWrap: document.getElementById('priorityWrap'),
  itemPriority: document.getElementById('itemPriority'),
  locationWrap: document.getElementById('locationWrap'),
  itemLocation: document.getElementById('itemLocation'),
  itemLink: document.getElementById('itemLink'),
  itemRemindersSection: document.getElementById('itemRemindersSection'),
  itemReminderChips: document.getElementById('itemReminderChips'),
  customItemReminderInput: document.getElementById('customItemReminderInput'),
  addCustomItemReminderBtn: document.getElementById('addCustomItemReminderBtn'),
  itemDetailsLabel: document.getElementById('itemDetailsLabel'),
  itemDetails: document.getElementById('itemDetails'),
  deleteItemBtn: document.getElementById('deleteItemBtn'),
  typeButtons: document.querySelectorAll('.type-btn'),
  habitModal: document.getElementById('habitModal'),
  habitModalTitle: document.getElementById('habitModalTitle'),
  closeHabitModalBtn: document.getElementById('closeHabitModalBtn'),
  cancelHabitBtn: document.getElementById('cancelHabitBtn'),
  habitForm: document.getElementById('habitForm'),
  habitId: document.getElementById('habitId'),
  habitName: document.getElementById('habitName'),
  habitColor: document.getElementById('habitColor'),
  deleteHabitBtn: document.getElementById('deleteHabitBtn'),
  timetableModal: document.getElementById('timetableModal'),
  timetableModalTitle: document.getElementById('timetableModalTitle'),
  closeTimetableModalBtn: document.getElementById('closeTimetableModalBtn'),
  cancelSlotBtn: document.getElementById('cancelSlotBtn'),
  timetableForm: document.getElementById('timetableForm'),
  slotId: document.getElementById('slotId'),
  slotDay: document.getElementById('slotDay'),
  slotSubject: document.getElementById('slotSubject'),
  slotStartTime: document.getElementById('slotStartTime'),
  slotEndTime: document.getElementById('slotEndTime'),
  slotRoom: document.getElementById('slotRoom'),
  slotColor: document.getElementById('slotColor'),
  deleteSlotBtn: document.getElementById('deleteSlotBtn'),
  settingsModal: document.getElementById('settingsModal'),
  closeSettingsBtn: document.getElementById('closeSettingsBtn'),
  cancelSettingsBtn: document.getElementById('cancelSettingsBtn'),
  settingsForm: document.getElementById('settingsForm'),
  setThemeLight: document.getElementById('setThemeLight'),
  setThemeDark: document.getElementById('setThemeDark'),
  brandPresetList: document.getElementById('brandPresetList'),
  setBrandColor: document.getElementById('setBrandColor'),
  setStartView: document.getElementById('setStartView'),
  setWeekStart: document.getElementById('setWeekStart'),
  setTimeFormat: document.getElementById('setTimeFormat'),
  setYearFormat: document.getElementById('setYearFormat'),
  setShowHolidays: document.getElementById('setShowHolidays'),
  setShowLunar: document.getElementById('setShowLunar'),
  setNotifications: document.getElementById('setNotifications'),
  defaultReminderChips: document.getElementById('defaultReminderChips'),
  customDefaultReminderInput: document.getElementById('customDefaultReminderInput'),
  addCustomDefaultReminderBtn: document.getElementById('addCustomDefaultReminderBtn'),
  settingsAddCategoryBtn: document.getElementById('settingsAddCategoryBtn'),
  settingsCategoryList: document.getElementById('settingsCategoryList')
};

dom.appVersion.textContent = APP_VERSION;
dom.loginVersion.textContent = APP_VERSION;

function sanitizeUrl(raw) {
  if (!raw) return '';
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : '';
  } catch {
    return '';
  }
}

function hexToRgbTriplet(hex) {
  const clean = /^#[0-9A-Fa-f]{6}$/.test(hex) ? hex.slice(1) : 'FF6411';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return { r, g, b };
}

function applyBrandColor(hex) {
  const valid = /^#[0-9A-Fa-f]{6}$/.test(hex) ? hex : '#FF6411';
  const { r, g, b } = hexToRgbTriplet(valid);
  const sr = Math.min(255, Math.round(r + (255 - r) * 0.14));
  const sg = Math.min(255, Math.round(g + (255 - g) * 0.14));
  const sb = Math.min(255, Math.round(b + (255 - b) * 0.14));
  document.documentElement.style.setProperty('--brand-rgb', `${r} ${g} ${b}`);
  document.documentElement.style.setProperty('--brand-soft-rgb', `${sr} ${sg} ${sb}`);
  if (dom.themeColorMeta) dom.themeColorMeta.content = valid;
  localStorage.setItem('vela_brand_color', valid);
}

function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.documentElement.classList.toggle('dark', isDark);
  localStorage.setItem('vela_theme', theme);
}

function updateSettingsThemeButtons() {
  const isDark = state.draftTheme === 'dark';
  dom.setThemeLight.className = !isDark
    ? 'py-2 rounded-xl border flex items-center justify-center gap-1.5 text-sm font-semibold bg-brand text-white border-brand'
    : 'py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 flex items-center justify-center gap-1.5 text-sm font-medium';
  dom.setThemeDark.className = isDark
    ? 'py-2 rounded-xl border flex items-center justify-center gap-1.5 text-sm font-semibold bg-brand text-white border-brand'
    : 'py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 flex items-center justify-center gap-1.5 text-sm font-medium';
}

function renderBrandPresets() {
  dom.brandPresetList.replaceChildren();
  for (const preset of BRAND_PRESETS) {
    const active = state.draftBrandColor.toLowerCase() === preset.hex.toLowerCase();
    const btn = el(
      'button',
      `w-7 h-7 rounded-full border-2 transition ${active ? 'scale-110 border-black dark:border-white' : 'border-transparent'}`
    );
    btn.type = 'button';
    btn.title = preset.name;
    btn.style.backgroundColor = preset.hex;
    btn.addEventListener('click', () => {
      state.draftBrandColor = preset.hex;
      dom.setBrandColor.value = preset.hex;
      applyBrandColor(preset.hex);
      renderBrandPresets();
    });
    dom.brandPresetList.appendChild(btn);
  }
}

function formatReminderChipLabel(minutes) {
  const preset = REMINDER_PRESETS.find((p) => p.minutes === minutes);
  if (preset) return preset.label;
  if (minutes >= 1440 && minutes % 1440 === 0) return `${minutes / 1440} วัน`;
  if (minutes >= 60 && minutes % 60 === 0) return `${minutes / 60} ชม.`;
  return `${minutes} นาที`;
}

function renderReminderChips(container, selectedList, onChange) {
  container.replaceChildren();
  const presetMinutes = REMINDER_PRESETS.map((p) => p.minutes);
  const customMinutes = selectedList.filter((m) => !presetMinutes.includes(m)).sort((a, b) => a - b);
  const allOptions = [...presetMinutes, ...customMinutes];

  for (const min of allOptions) {
    const active = selectedList.includes(min);
    const btn = el(
      'button',
      `px-2.5 py-1 rounded-lg text-xs border transition ${
        active ? 'reminder-chip-active font-semibold' : 'border-neutral-300 dark:border-neutral-700 hover:border-brand'
      }`,
      formatReminderChipLabel(min)
    );
    btn.type = 'button';
    btn.addEventListener('click', () => {
      const next = active ? selectedList.filter((v) => v !== min) : [...selectedList, min];
      onChange(next.sort((a, b) => a - b));
    });
    container.appendChild(btn);
  }
}

function getCategoryById(id) {
  if (!id) return { name: '', color: state.profile.brandColor || '#FF6411' };
  return state.categories.find((c) => c.id === id) || { name: '', color: state.profile.brandColor || '#FF6411' };
}

function getFilteredItems() {
  const q = state.searchQuery.trim().toLowerCase();
  return state.items.filter((item) => {
    if (state.filterCategory === 'none' && item.categoryId) return false;
    if (state.filterCategory !== 'all' && state.filterCategory !== 'none' && item.categoryId !== state.filterCategory) return false;
    if (!q) return true;
    return (
      (item.title || '').toLowerCase().includes(q) ||
      (item.details || '').toLowerCase().includes(q) ||
      (item.location || '').toLowerCase().includes(q)
    );
  });
}

function renderCategorySelects() {
  const currentFormVal = dom.itemCategory.value;
  dom.itemCategory.replaceChildren();
  const noneOpt = el('option', '', 'ไม่มีหมวดหมู่');
  noneOpt.value = '';
  dom.itemCategory.appendChild(noneOpt);
  for (const cat of state.categories) {
    const opt = el('option', '', cat.name);
    opt.value = cat.id;
    dom.itemCategory.appendChild(opt);
  }
  dom.itemCategory.value = currentFormVal || '';

  const currentFilter = dom.categoryFilter.value;
  dom.categoryFilter.replaceChildren();
  const allOpt = el('option', '', 'ทุกหมวดหมู่');
  allOpt.value = 'all';
  dom.categoryFilter.appendChild(allOpt);
  const noCatOpt = el('option', '', 'ไม่มีหมวดหมู่');
  noCatOpt.value = 'none';
  dom.categoryFilter.appendChild(noCatOpt);
  for (const cat of state.categories) {
    const opt = el('option', '', cat.name);
    opt.value = cat.id;
    dom.categoryFilter.appendChild(opt);
  }
  dom.categoryFilter.value = currentFilter || 'all';
}

function updateNavTabs() {
  for (const btn of dom.navTabs) {
    const active = btn.dataset.view === state.view;
    btn.className = active
      ? 'nav-tab px-3 py-1.5 rounded-xl text-sm font-semibold shrink-0 flex items-center gap-1.5 border bg-brand text-white border-brand'
      : 'nav-tab px-3 py-1.5 rounded-xl text-sm font-medium shrink-0 flex items-center gap-1.5 border border-neutral-200 dark:border-neutral-800 hover:border-brand';
  }
}

function renderDayPanel() {
  const d = parseDateKey(state.selectedDate);
  const holiday = state.profile.showHolidays ? getThaiHoliday(d) : null;
  const lunar = state.profile.showLunar ? getLunarInfo(d) : null;

  dom.selectedDateTitle.textContent = `${d.getDate()} ${THAI_MONTHS[d.getMonth()]} ${formatYear(d.getFullYear(), state.profile.yearFormat)}`;
  dom.selectedDateMeta.replaceChildren();
  const metaParts = [];
  if (lunar) {
    if (lunar.isWanPhra) dom.selectedDateMeta.appendChild(createWanPhraIcon(lunar.label, 'w-4 h-4'));
    metaParts.push(lunar.label);
    if (lunar.isWanPhra) metaParts.push('วันพระ');
  }
  if (holiday) metaParts.push(holiday);
  if (metaParts.length) {
    dom.selectedDateMeta.appendChild(el('span', '', metaParts.join(' • ')));
  }

  const countdowns = state.items.filter((i) => i.type === 'countdown');
  dom.countdownList.replaceChildren();
  if (countdowns.length > 0) {
    dom.countdownSection.classList.remove('hidden');
    const todayZero = new Date();
    todayZero.setHours(0, 0, 0, 0);
    for (const cd of countdowns) {
      const target = parseDateKey(cd.startDate);
      const diff = Math.round((target - todayZero) / 86400000);
      const badge = diff > 0 ? `อีก ${diff} วัน` : diff === 0 ? 'วันนี้' : `ผ่านมาแล้ว ${Math.abs(diff)} วัน`;
      const row = el('div', 'p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 flex items-center justify-between cursor-pointer hover:border-brand');
      const left = el('div', 'flex items-center gap-2 min-w-0');
      left.appendChild(el('span', 'material-symbols-outlined text-[16px] text-brand shrink-0', 'hourglass_top'));
      left.appendChild(el('span', 'text-sm font-medium truncate thai-text', cd.title));
      row.appendChild(left);
      row.appendChild(el('span', 'text-xs font-semibold text-brand shrink-0 ml-2', badge));
      row.addEventListener('click', () => openItemModal(cd));
      dom.countdownList.appendChild(row);
    }
  } else {
    dom.countdownSection.classList.add('hidden');
  }

  const dayItems = getItemsForDate(getFilteredItems(), state.selectedDate);
  dom.dayItemsList.replaceChildren();
  if (dayItems.length === 0) {
    dom.dayItemsList.appendChild(el('p', 'text-sm text-neutral-400 py-6 text-center', 'ยังไม่มีรายการในวันนี้'));
    return;
  }

  for (const item of dayItems) {
    const cat = getCategoryById(item.categoryId);
    const typeMeta = ITEM_TYPE_META[item.type] || ITEM_TYPE_META.event;
    const card = el('div', 'p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:border-brand transition flex items-start gap-2.5');

    if (item.type === 'task') {
      const cb = el('input', 'mt-1 accent-brand w-4 h-4 shrink-0');
      cb.type = 'checkbox';
      cb.checked = Boolean(item.completed);
      cb.addEventListener('change', (e) => {
        e.stopPropagation();
        saveItem(state.user.uid, item.id, { completed: cb.checked });
      });
      card.appendChild(cb);
    } else {
      const iconBox = el('span', 'w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0 mt-0.5');
      iconBox.style.backgroundColor = cat.color || state.profile.brandColor || '#FF6411';
      iconBox.appendChild(el('span', 'material-symbols-outlined text-[16px]', typeMeta.icon));
      card.appendChild(iconBox);
    }

    const body = el('div', 'flex-1 min-w-0 cursor-pointer');
    const titleRow = el('div', 'flex items-center gap-1.5');
    titleRow.appendChild(el('p', `text-sm font-semibold truncate thai-text ${item.completed ? 'line-through text-neutral-400' : ''}`, item.title));
    if (item.priority === 'high') titleRow.appendChild(el('span', 'text-[10px] px-1.5 py-0.5 rounded bg-brand text-white shrink-0', 'ด่วน'));
    body.appendChild(titleRow);

    const sub = [typeMeta.label];
    if (cat.name) sub.push(cat.name);
    if (item.type !== 'note') {
      if (!item.allDay && item.startTime) {
        const tStart = formatTimeDisplay(item.startTime, state.profile.timeFormat);
        const tEnd = item.endTime ? formatTimeDisplay(item.endTime, state.profile.timeFormat) : '';
        sub.push(tEnd ? `${tStart} - ${tEnd}` : tStart);
      } else {
        sub.push('ตลอดวัน');
      }
    }
    if (item.recurrence && item.recurrence !== 'none') sub.push('เกิดซ้ำ');
    body.appendChild(el('p', 'text-xs text-neutral-500 dark:text-neutral-400 mt-0.5', sub.join(' • ')));

    if (item.location) body.appendChild(el('p', 'text-xs text-neutral-500 mt-1 truncate', `สถานที่ : ${item.location}`));

    const safeHref = sanitizeUrl(item.link);
    if (safeHref) {
      const linkEl = el('a', 'text-xs text-brand underline mt-1 inline-block truncate max-w-full', safeHref);
      linkEl.href = safeHref;
      linkEl.target = '_blank';
      linkEl.rel = 'noopener noreferrer';
      linkEl.addEventListener('click', (e) => e.stopPropagation());
      body.appendChild(linkEl);
    }

    if (item.details) body.appendChild(el('p', 'text-xs text-neutral-600 dark:text-neutral-300 mt-1 whitespace-pre-wrap', item.details));
    body.addEventListener('click', () => openItemModal(item));
    card.appendChild(body);
    dom.dayItemsList.appendChild(card);
  }
}

async function moveItemToDate(itemId, targetDateKey) {
  const item = state.items.find((i) => i.id === itemId);
  if (!item || !item.startDate || item.startDate === targetDateKey) return;
  const oldStart = parseDateKey(item.startDate);
  const newStart = parseDateKey(targetDateKey);
  const diffDays = Math.round((newStart - oldStart) / 86400000);
  const newEnd = item.endDate ? shiftDateKey(item.endDate, diffDays) : targetDateKey;
  await saveItem(state.user.uid, item.id, {
    startDate: targetDateKey,
    endDate: newEnd,
    updatedAt: Date.now()
  });
}

function renderActiveView() {
  updateNavTabs();
  const isCalendarView = ['month', 'week', 'day', 'year', 'agenda'].includes(state.view);
  dom.calendarToolbar.classList.toggle('hidden', !isCalendarView);
  dom.calendarLayout.classList.toggle('hidden', !isCalendarView);
  dom.featureLayout.classList.toggle('hidden', isCalendarView);

  const handlers = {
    getCategory: getCategoryById,
    onSelectDate: (key) => {
      state.selectedDate = key;
      const d = parseDateKey(key);
      state.currentMonth = new Date(d.getFullYear(), d.getMonth(), 1);
      renderActiveView();
    },
    onOpenItem: (item) => openItemModal(item),
    onQuickAdd: (key, presetType = 'event') => {
      if (key) state.selectedDate = key;
      openItemModal(null, presetType);
    },
    onMoveItem: moveItemToDate,
    onJumpMonth: (y, m) => {
      state.currentMonth = new Date(y, m, 1);
      state.view = 'month';
      renderActiveView();
    },
    onJumpDate: (key) => {
      state.selectedDate = key;
      const d = parseDateKey(key);
      state.currentMonth = new Date(d.getFullYear(), d.getMonth(), 1);
      state.view = 'day';
      renderActiveView();
    },
    onOpenHabitModal: openHabitModal,
    onToggleHabitLog: async (habit, dateKey) => {
      const logs = { ...(habit.logs || {}) };
      if (logs[dateKey]) delete logs[dateKey];
      else logs[dateKey] = true;
      await saveHabit(state.user.uid, habit.id, { logs });
    },
    onOpenTimetableModal: openTimetableModal
  };

  if (isCalendarView) {
    dom.periodTitle.textContent = renderCalendarHeaderTitle(state);
    const filtered = getFilteredItems();
    if (state.view === 'month') renderMonthView(dom.calendarViewContainer, state, filtered, handlers);
    else if (state.view === 'week') renderWeekView(dom.calendarViewContainer, state, filtered, handlers);
    else if (state.view === 'day') renderDayView(dom.calendarViewContainer, state, filtered, handlers);
    else if (state.view === 'year') renderYearView(dom.calendarViewContainer, state, filtered, handlers);
    else if (state.view === 'agenda') renderAgendaView(dom.calendarViewContainer, state, filtered, handlers);
    renderDayPanel();
  } else if (state.view === 'dashboard') {
    renderDashboardView(dom.featureLayout, state, handlers);
  } else if (state.view === 'habits') {
    renderHabitsView(dom.featureLayout, state, handlers);
  } else if (state.view === 'timetable') {
    renderTimetableView(dom.featureLayout, state, handlers);
  }
}

function toggleTimeInputs() {
  const isNote = state.selectedType === 'note';
  const hidden = isNote || dom.itemAllDay.checked;
  dom.itemStartTime.classList.toggle('hidden', hidden);
  dom.itemEndTime.classList.toggle('hidden', hidden || state.selectedType !== 'event');
}

function setActiveType(type) {
  state.selectedType = type;
  for (const btn of dom.typeButtons) {
    const active = btn.dataset.type === type;
    btn.classList.toggle('type-btn-active', active);
    btn.classList.toggle('border-neutral-300', !active);
    btn.classList.toggle('dark:border-neutral-700', !active);
  }

  const isEvent = type === 'event';
  const isTask = type === 'task';
  const isNote = type === 'note';
  const isCountdown = type === 'countdown';

  if (isEvent) {
    dom.itemTitleLabel.textContent = 'ชื่อกิจกรรม';
    dom.startDateLabel.textContent = 'เริ่ม';
    dom.itemDetailsLabel.textContent = 'รายละเอียดเพิ่มเติม';
    dom.itemDetails.rows = 3;
  } else if (isTask) {
    dom.itemTitleLabel.textContent = 'สิ่งที่ต้องทำ';
    dom.startDateLabel.textContent = 'กำหนดส่ง';
    dom.itemDetailsLabel.textContent = 'รายละเอียดงาน';
    dom.itemDetails.rows = 3;
  } else if (isNote) {
    dom.itemTitleLabel.textContent = 'หัวข้อโน้ต';
    dom.startDateLabel.textContent = 'วันที่บันทึก';
    dom.itemDetailsLabel.textContent = 'เนื้อหาโน้ต';
    dom.itemDetails.rows = 6;
  } else if (isCountdown) {
    dom.itemTitleLabel.textContent = 'ชื่อวันสำคัญที่นับถอยหลัง';
    dom.startDateLabel.textContent = 'วันเป้าหมาย';
    dom.itemDetailsLabel.textContent = 'รายละเอียด / เป้าหมาย';
    dom.itemDetails.rows = 3;
  }

  dom.allDayRecurrenceRow.classList.toggle('hidden', isNote);
  dom.recurrenceWrap.classList.toggle('hidden', isCountdown || isNote);
  dom.endDateWrap.classList.toggle('hidden', !isEvent);
  dom.dateRow.classList.toggle('sm:grid-cols-2', isEvent);
  dom.priorityWrap.classList.toggle('hidden', isNote);
  dom.locationWrap.classList.toggle('hidden', !isEvent);
  dom.itemRemindersSection.classList.toggle('hidden', isNote);

  toggleTimeInputs();
}

function refreshItemReminderChips() {
  renderReminderChips(dom.itemReminderChips, state.draftItemReminders, (next) => {
    state.draftItemReminders = next;
    refreshItemReminderChips();
  });
}

function refreshDefaultReminderChips() {
  renderReminderChips(dom.defaultReminderChips, state.draftDefaultReminders, (next) => {
    state.draftDefaultReminders = next;
    refreshDefaultReminderChips();
  });
}

function openItemModal(existing = null, presetType = 'event') {
  renderCategorySelects();
  if (existing) {
    dom.modalTitle.textContent = 'แก้ไขรายการ';
    dom.itemId.value = existing.id;
    dom.itemTitle.value = existing.title || '';
    dom.itemAllDay.checked = Boolean(existing.allDay);
    dom.itemRecurrence.value = existing.recurrence || 'none';
    dom.itemStartDate.value = existing.startDate || state.selectedDate;
    dom.itemStartTime.value = existing.startTime || '';
    dom.itemEndDate.value = existing.endDate || existing.startDate || state.selectedDate;
    dom.itemEndTime.value = existing.endTime || '';
    dom.itemCategory.value = existing.categoryId || '';
    dom.itemPriority.value = existing.priority || 'normal';
    dom.itemLocation.value = existing.location || '';
    dom.itemLink.value = existing.link || '';
    dom.itemDetails.value = existing.details || '';
    state.draftItemReminders = Array.isArray(existing.reminders)
      ? [...existing.reminders]
      : [...(state.profile.defaultReminders || [15])];
    dom.deleteItemBtn.classList.remove('hidden');
    setActiveType(existing.type || 'event');
  } else {
    dom.modalTitle.textContent = 'เพิ่มรายการ';
    dom.itemId.value = '';
    dom.itemTitle.value = '';
    dom.itemAllDay.checked = true;
    dom.itemRecurrence.value = 'none';
    dom.itemStartDate.value = state.selectedDate;
    dom.itemStartTime.value = '09:00';
    dom.itemEndDate.value = state.selectedDate;
    dom.itemEndTime.value = '10:00';
    dom.itemCategory.value = '';
    dom.itemPriority.value = 'normal';
    dom.itemLocation.value = '';
    dom.itemLink.value = '';
    dom.itemDetails.value = '';
    state.draftItemReminders = [...(state.profile.defaultReminders || [15])];
    dom.deleteItemBtn.classList.add('hidden');
    setActiveType(presetType);
  }
  refreshItemReminderChips();
  dom.itemModal.classList.remove('hidden');
  dom.itemTitle.focus();
}

function openHabitModal(existing) {
  if (existing) {
    dom.habitModalTitle.textContent = 'แก้ไขพฤติกรรม';
    dom.habitId.value = existing.id;
    dom.habitName.value = existing.name || '';
    dom.habitColor.value = existing.color || state.profile.brandColor || '#FF6411';
    dom.deleteHabitBtn.classList.remove('hidden');
  } else {
    dom.habitModalTitle.textContent = 'เพิ่มพฤติกรรม';
    dom.habitId.value = '';
    dom.habitName.value = '';
    dom.habitColor.value = state.profile.brandColor || '#FF6411';
    dom.deleteHabitBtn.classList.add('hidden');
  }
  dom.habitModal.classList.remove('hidden');
  dom.habitName.focus();
}

function openTimetableModal(existing) {
  if (existing && !existing.isNew) {
    dom.timetableModalTitle.textContent = 'แก้ไขตารางเรียน';
    dom.slotId.value = existing.id;
    dom.slotDay.value = String(existing.dayOfWeek);
    dom.slotSubject.value = existing.subject || '';
    dom.slotStartTime.value = existing.startTime || '08:30';
    dom.slotEndTime.value = existing.endTime || '09:30';
    dom.slotRoom.value = existing.room || '';
    dom.slotColor.value = existing.color || state.profile.brandColor || '#FF6411';
    dom.deleteSlotBtn.classList.remove('hidden');
  } else {
    dom.timetableModalTitle.textContent = 'เพิ่มตารางเรียน';
    dom.slotId.value = '';
    dom.slotDay.value = existing ? String(existing.dayOfWeek) : '1';
    dom.slotSubject.value = '';
    dom.slotStartTime.value = '08:30';
    dom.slotEndTime.value = '09:30';
    dom.slotRoom.value = '';
    dom.slotColor.value = state.profile.brandColor || '#FF6411';
    dom.deleteSlotBtn.classList.add('hidden');
  }
  dom.timetableModal.classList.remove('hidden');
  dom.slotSubject.focus();
}

function renderSettingsCategories() {
  dom.settingsCategoryList.replaceChildren();
  if (state.categories.length === 0) {
    dom.settingsCategoryList.appendChild(el('p', 'text-xs text-neutral-400 text-center py-2', 'ยังไม่มีหมวดหมู่'));
    return;
  }
  for (const cat of state.categories) {
    const row = el('div', 'flex items-center justify-between px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800');
    const left = el('div', 'flex items-center gap-2');
    const dot = el('span', 'w-3 h-3 rounded-full');
    dot.style.backgroundColor = cat.color || '#FF6411';
    left.appendChild(dot);
    left.appendChild(el('span', 'text-xs font-medium', cat.name));
    row.appendChild(left);
    const del = el('button', 'text-xs text-brand hover:underline', 'ลบ');
    del.type = 'button';
    del.addEventListener('click', () => removeCategory(state.user.uid, cat.id));
    row.appendChild(del);
    dom.settingsCategoryList.appendChild(row);
  }
}

function openSettingsModal() {
  state.draftTheme = state.profile.theme || 'light';
  state.draftBrandColor = state.profile.brandColor || '#FF6411';
  state.draftDefaultReminders = Array.isArray(state.profile.defaultReminders)
    ? [...state.profile.defaultReminders]
    : [15];
  dom.setBrandColor.value = state.draftBrandColor;
  dom.setStartView.value = state.profile.startView || 'month';
  dom.setWeekStart.value = String(state.profile.weekStart || 0);
  dom.setTimeFormat.value = state.profile.timeFormat || '24';
  dom.setYearFormat.value = state.profile.yearFormat || 'be';
  dom.setShowHolidays.checked = Boolean(state.profile.showHolidays);
  dom.setShowLunar.checked = Boolean(state.profile.showLunar);
  dom.setNotifications.checked = Boolean(state.profile.notificationsEnabled);
  updateSettingsThemeButtons();
  renderBrandPresets();
  refreshDefaultReminderChips();
  renderSettingsCategories();
  dom.settingsModal.classList.remove('hidden');
}

function closeSettingsModal() {
  applyTheme(state.profile.theme || 'light');
  applyBrandColor(state.profile.brandColor || '#FF6411');
  dom.settingsModal.classList.add('hidden');
}

async function promptCreateCategory() {
  const name = prompt('ชื่อหมวดหมู่ใหม่');
  if (!name || !name.trim()) return;
  const color = prompt('โค้ดสี HEX (เช่น #FF6411)', state.profile.brandColor || '#FF6411') || '#FF6411';
  const validHex = /^#[0-9A-Fa-f]{6}$/.test(color.trim()) ? color.trim() : '#FF6411';
  await createCategory(state.user.uid, name, validHex);
}

function setAuthMode(mode) {
  state.authMode = mode;
  const isLogin = mode === 'login';
  dom.loginError.classList.add('hidden');
  dom.authTabLogin.className = isLogin
    ? 'py-1.5 rounded-lg text-sm font-semibold bg-brand text-white border border-black transition'
    : 'py-1.5 rounded-lg text-sm font-semibold text-neutral-600 dark:text-neutral-300 border border-transparent transition';
  dom.authTabRegister.className = !isLogin
    ? 'py-1.5 rounded-lg text-sm font-semibold bg-brand text-white border border-black transition'
    : 'py-1.5 rounded-lg text-sm font-semibold text-neutral-600 dark:text-neutral-300 border border-transparent transition';
  dom.emailAuthSubmitText.textContent = isLogin ? 'เข้าสู่ระบบ' : 'สร้างบัญชีใหม่';
  dom.emailAuthSubmitIcon.textContent = isLogin ? 'login' : 'person_add';
  dom.authPassword.autocomplete = isLogin ? 'current-password' : 'new-password';
}

function mapAuthError(code) {
  const errors = {
    'auth/invalid-credential': 'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
    'auth/email-already-in-use': 'อีเมลนี้ถูกใช้งานแล้ว',
    'auth/weak-password': 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร',
    'auth/invalid-email': 'รูปแบบอีเมลไม่ถูกต้อง',
    'auth/operation-not-allowed': 'ยังไม่ได้เปิดใช้งาน Email/Password ใน Firebase',
    'auth/popup-closed-by-user': 'ยกเลิกการเข้าสู่ระบบด้วย Google'
  };
  return errors[code] || 'ไม่สามารถดำเนินการได้ กรุณาลองใหม่';
}

function updateOnlineStatus() {
  const online = navigator.onLine;
  dom.syncStatus.textContent = online ? 'ออนไลน์' : 'ออฟไลน์';
  dom.syncDot.className = `w-2 h-2 rounded-full ${online ? 'bg-green-500' : 'bg-red-500'}`;
}

window.addEventListener('online', updateOnlineStatus);
window.addEventListener('offline', updateOnlineStatus);
updateOnlineStatus();
applyTheme(localStorage.getItem('vela_theme') || 'light');
applyBrandColor(localStorage.getItem('vela_brand_color') || '#FF6411');

dom.navTabs.forEach((btn) => {
  btn.addEventListener('click', () => {
    state.view = btn.dataset.view;
    renderActiveView();
  });
});

dom.prevPeriodBtn.addEventListener('click', () => {
  if (state.view === 'month') {
    state.currentMonth = new Date(state.currentMonth.getFullYear(), state.currentMonth.getMonth() - 1, 1);
  } else if (state.view === 'week') {
    state.selectedDate = shiftDateKey(state.selectedDate, -7);
    const d = parseDateKey(state.selectedDate);
    state.currentMonth = new Date(d.getFullYear(), d.getMonth(), 1);
  } else if (state.view === 'day') {
    state.selectedDate = shiftDateKey(state.selectedDate, -1);
    const d = parseDateKey(state.selectedDate);
    state.currentMonth = new Date(d.getFullYear(), d.getMonth(), 1);
  } else if (state.view === 'year') {
    state.currentMonth = new Date(state.currentMonth.getFullYear() - 1, 0, 1);
  }
  renderActiveView();
});

dom.nextPeriodBtn.addEventListener('click', () => {
  if (state.view === 'month') {
    state.currentMonth = new Date(state.currentMonth.getFullYear(), state.currentMonth.getMonth() + 1, 1);
  } else if (state.view === 'week') {
    state.selectedDate = shiftDateKey(state.selectedDate, 7);
    const d = parseDateKey(state.selectedDate);
    state.currentMonth = new Date(d.getFullYear(), d.getMonth(), 1);
  } else if (state.view === 'day') {
    state.selectedDate = shiftDateKey(state.selectedDate, 1);
    const d = parseDateKey(state.selectedDate);
    state.currentMonth = new Date(d.getFullYear(), d.getMonth(), 1);
  } else if (state.view === 'year') {
    state.currentMonth = new Date(state.currentMonth.getFullYear() + 1, 0, 1);
  }
  renderActiveView();
});

dom.todayBtn.addEventListener('click', () => {
  const now = new Date();
  state.currentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  state.selectedDate = formatDateKey(now);
  renderActiveView();
});

dom.searchInput.addEventListener('input', (e) => {
  state.searchQuery = e.target.value;
  renderActiveView();
});

dom.categoryFilter.addEventListener('change', (e) => {
  state.filterCategory = e.target.value;
  renderActiveView();
});

dom.settingsBtn.addEventListener('click', openSettingsModal);
dom.closeSettingsBtn.addEventListener('click', closeSettingsModal);
dom.cancelSettingsBtn.addEventListener('click', closeSettingsModal);
dom.settingsAddCategoryBtn.addEventListener('click', promptCreateCategory);

dom.setThemeLight.addEventListener('click', () => {
  state.draftTheme = 'light';
  applyTheme('light');
  updateSettingsThemeButtons();
});

dom.setThemeDark.addEventListener('click', () => {
  state.draftTheme = 'dark';
  applyTheme('dark');
  updateSettingsThemeButtons();
});

dom.setBrandColor.addEventListener('input', (e) => {
  state.draftBrandColor = e.target.value;
  applyBrandColor(e.target.value);
  renderBrandPresets();
});

dom.addCustomDefaultReminderBtn.addEventListener('click', () => {
  const val = parseInt(dom.customDefaultReminderInput.value, 10);
  if (!Number.isFinite(val) || val < 1) return;
  if (!state.draftDefaultReminders.includes(val)) {
    state.draftDefaultReminders = [...state.draftDefaultReminders, val].sort((a, b) => a - b);
    refreshDefaultReminderChips();
  }
  dom.customDefaultReminderInput.value = '';
});

dom.settingsForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  let notifEnabled = dom.setNotifications.checked;
  if (notifEnabled && 'Notification' in window && Notification.permission !== 'granted') {
    const perm = await Notification.requestPermission();
    notifEnabled = perm === 'granted';
  }
  const nextProfile = {
    theme: state.draftTheme,
    brandColor: state.draftBrandColor,
    startView: dom.setStartView.value,
    weekStart: Number(dom.setWeekStart.value),
    timeFormat: dom.setTimeFormat.value,
    yearFormat: dom.setYearFormat.value,
    showHolidays: dom.setShowHolidays.checked,
    showLunar: dom.setShowLunar.checked,
    notificationsEnabled: notifEnabled,
    defaultReminders: state.draftDefaultReminders
  };
  state.profile = { ...state.profile, ...nextProfile };
  await updateUserProfile(state.user.uid, nextProfile);
  dom.settingsModal.classList.add('hidden');
  renderActiveView();
});

dom.typeButtons.forEach((btn) => btn.addEventListener('click', () => setActiveType(btn.dataset.type)));
dom.itemAllDay.addEventListener('change', toggleTimeInputs);
dom.quickAddBtn.addEventListener('click', () => openItemModal(null, 'event'));
dom.panelAddBtn.addEventListener('click', () => openItemModal(null, 'event'));
dom.addCountdownQuickBtn.addEventListener('click', () => openItemModal(null, 'countdown'));
dom.closeModalBtn.addEventListener('click', () => dom.itemModal.classList.add('hidden'));
dom.cancelModalBtn.addEventListener('click', () => dom.itemModal.classList.add('hidden'));
dom.addCategoryBtn.addEventListener('click', promptCreateCategory);

dom.addCustomItemReminderBtn.addEventListener('click', () => {
  const val = parseInt(dom.customItemReminderInput.value, 10);
  if (!Number.isFinite(val) || val < 1) return;
  if (!state.draftItemReminders.includes(val)) {
    state.draftItemReminders = [...state.draftItemReminders, val].sort((a, b) => a - b);
    refreshItemReminderChips();
  }
  dom.customItemReminderInput.value = '';
});

dom.itemForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const isEvent = state.selectedType === 'event';
  const isNote = state.selectedType === 'note';
  const isCountdown = state.selectedType === 'countdown';
  const allDay = isNote ? true : dom.itemAllDay.checked;

  const payload = {
    type: state.selectedType,
    title: dom.itemTitle.value.trim(),
    allDay,
    recurrence: isNote || isCountdown ? 'none' : (dom.itemRecurrence.value || 'none'),
    startDate: dom.itemStartDate.value,
    startTime: allDay ? '' : dom.itemStartTime.value,
    endDate: isEvent ? (dom.itemEndDate.value || dom.itemStartDate.value) : dom.itemStartDate.value,
    endTime: isEvent && !allDay ? dom.itemEndTime.value : '',
    categoryId: dom.itemCategory.value || '',
    priority: isNote ? 'normal' : dom.itemPriority.value,
    location: isEvent ? dom.itemLocation.value.trim() : '',
    link: sanitizeUrl(dom.itemLink.value),
    reminders: isNote ? [] : state.draftItemReminders,
    details: dom.itemDetails.value.trim(),
    updatedAt: Date.now()
  };
  if (!dom.itemId.value) {
    payload.completed = false;
    payload.createdAt = Date.now();
  }
  await saveItem(state.user.uid, dom.itemId.value || null, payload);
  dom.itemModal.classList.add('hidden');
});

dom.deleteItemBtn.addEventListener('click', async () => {
  if (!dom.itemId.value) return;
  await removeItem(state.user.uid, dom.itemId.value);
  dom.itemModal.classList.add('hidden');
});

dom.closeHabitModalBtn.addEventListener('click', () => dom.habitModal.classList.add('hidden'));
dom.cancelHabitBtn.addEventListener('click', () => dom.habitModal.classList.add('hidden'));
dom.habitForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    name: dom.habitName.value.trim(),
    color: dom.habitColor.value || state.profile.brandColor || '#FF6411'
  };
  if (!dom.habitId.value) {
    payload.logs = {};
    payload.createdAt = Date.now();
  }
  await saveHabit(state.user.uid, dom.habitId.value || null, payload);
  dom.habitModal.classList.add('hidden');
});
dom.deleteHabitBtn.addEventListener('click', async () => {
  if (!dom.habitId.value) return;
  await removeHabit(state.user.uid, dom.habitId.value);
  dom.habitModal.classList.add('hidden');
});

dom.closeTimetableModalBtn.addEventListener('click', () => dom.timetableModal.classList.add('hidden'));
dom.cancelSlotBtn.addEventListener('click', () => dom.timetableModal.classList.add('hidden'));
dom.timetableForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    dayOfWeek: Number(dom.slotDay.value),
    subject: dom.slotSubject.value.trim(),
    startTime: dom.slotStartTime.value,
    endTime: dom.slotEndTime.value,
    room: dom.slotRoom.value.trim(),
    color: dom.slotColor.value || state.profile.brandColor || '#FF6411'
  };
  await saveTimetableSlot(state.user.uid, dom.slotId.value || null, payload);
  dom.timetableModal.classList.add('hidden');
});
dom.deleteSlotBtn.addEventListener('click', async () => {
  if (!dom.slotId.value) return;
  await removeTimetableSlot(state.user.uid, dom.slotId.value);
  dom.timetableModal.classList.add('hidden');
});

dom.authTabLogin.addEventListener('click', () => setAuthMode('login'));
dom.authTabRegister.addEventListener('click', () => setAuthMode('register'));
dom.togglePasswordBtn.addEventListener('click', () => {
  const isPwd = dom.authPassword.type === 'password';
  dom.authPassword.type = isPwd ? 'text' : 'password';
  dom.togglePasswordIcon.textContent = isPwd ? 'visibility_off' : 'visibility';
});
dom.emailAuthForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  dom.loginError.classList.add('hidden');
  try {
    if (state.authMode === 'login') await loginWithEmail(dom.authEmail.value.trim(), dom.authPassword.value);
    else await registerWithEmail(dom.authEmail.value.trim(), dom.authPassword.value);
  } catch (err) {
    dom.loginError.textContent = mapAuthError(err.code);
    dom.loginError.classList.remove('hidden');
  }
});
dom.googleLoginBtn.addEventListener('click', async () => {
  dom.loginError.classList.add('hidden');
  try {
    await loginWithGoogle();
  } catch (err) {
    dom.loginError.textContent = mapAuthError(err.code);
    dom.loginError.classList.remove('hidden');
  }
});
dom.logoutBtn.addEventListener('click', async () => {
  state.unsubs.forEach((u) => u());
  state.unsubs = [];
  await logoutUser();
});

setInterval(() => checkUpcomingNotifications(state), 60000);

watchAuth(async (user) => {
  state.unsubs.forEach((u) => u());
  state.unsubs = [];

  if (!user) {
    state.user = null;
    dom.appShell.classList.add('hidden');
    dom.loginScreen.classList.remove('hidden');
    return;
  }

  state.user = user;
  state.profile = await getUserProfile(user.uid);
  applyTheme(state.profile.theme || 'light');
  applyBrandColor(state.profile.brandColor || '#FF6411');
  state.view = state.profile.startView || 'month';

  state.unsubs.push(
    subscribeCategories(user.uid, (cats) => {
      state.categories = cats;
      renderCategorySelects();
      if (!dom.settingsModal.classList.contains('hidden')) renderSettingsCategories();
      renderActiveView();
    }),
    subscribeItems(user.uid, (items) => {
      state.items = items;
      renderActiveView();
      checkUpcomingNotifications(state);
    }),
    subscribeHabits(user.uid, (habits) => {
      state.habits = habits;
      renderActiveView();
    }),
    subscribeTimetable(user.uid, (slots) => {
      state.timetable = slots;
      renderActiveView();
    })
  );

  dom.loginScreen.classList.add('hidden');
  dom.appShell.classList.remove('hidden');
  renderActiveView();
});
