import { APP_VERSION, DEFAULT_PROFILE } from './config.js';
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
  ensureDefaultCategories,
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
  unsubs: []
};

const dom = {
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
  syncStatus: document.getElementById('syncStatus'),
  themeToggleBtn: document.getElementById('themeToggleBtn'),
  themeToggleIcon: document.getElementById('themeToggleIcon'),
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
  countdownList: document.getElementById('countdownList'),
  dayItemsList: document.getElementById('dayItemsList'),
  itemModal: document.getElementById('itemModal'),
  modalTitle: document.getElementById('modalTitle'),
  closeModalBtn: document.getElementById('closeModalBtn'),
  cancelModalBtn: document.getElementById('cancelModalBtn'),
  itemForm: document.getElementById('itemForm'),
  itemId: document.getElementById('itemId'),
  itemTitle: document.getElementById('itemTitle'),
  itemAllDay: document.getElementById('itemAllDay'),
  itemRecurrence: document.getElementById('itemRecurrence'),
  itemStartDate: document.getElementById('itemStartDate'),
  itemStartTime: document.getElementById('itemStartTime'),
  itemEndDate: document.getElementById('itemEndDate'),
  itemEndTime: document.getElementById('itemEndTime'),
  itemCategory: document.getElementById('itemCategory'),
  addCategoryBtn: document.getElementById('addCategoryBtn'),
  itemPriority: document.getElementById('itemPriority'),
  itemLocation: document.getElementById('itemLocation'),
  itemLink: document.getElementById('itemLink'),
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
  setStartView: document.getElementById('setStartView'),
  setWeekStart: document.getElementById('setWeekStart'),
  setTimeFormat: document.getElementById('setTimeFormat'),
  setYearFormat: document.getElementById('setYearFormat'),
  setShowHolidays: document.getElementById('setShowHolidays'),
  setShowLunar: document.getElementById('setShowLunar'),
  setNotifications: document.getElementById('setNotifications'),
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

function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.documentElement.classList.toggle('dark', isDark);
  dom.themeToggleIcon.textContent = isDark ? 'light_mode' : 'dark_mode';
  localStorage.setItem('vela_theme', theme);
}

function getCategoryById(id) {
  return state.categories.find((c) => c.id === id) || { name: 'ทั่วไป', color: '#FF6411' };
}

function getFilteredItems() {
  const q = state.searchQuery.trim().toLowerCase();
  return state.items.filter((item) => {
    if (state.filterCategory !== 'all' && item.categoryId !== state.filterCategory) return false;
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
  for (const cat of state.categories) {
    const opt = el('option', '', cat.name);
    opt.value = cat.id;
    dom.itemCategory.appendChild(opt);
  }
  if (currentFormVal) dom.itemCategory.value = currentFormVal;

  const currentFilter = dom.categoryFilter.value;
  dom.categoryFilter.replaceChildren();
  const allOpt = el('option', '', 'ทุกหมวดหมู่');
  allOpt.value = 'all';
  dom.categoryFilter.appendChild(allOpt);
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
  const metaParts = [];
  if (lunar) {
    metaParts.push(lunar.label);
    if (lunar.isWanPhra) metaParts.push('วันพระ');
  }
  if (holiday) metaParts.push(holiday);
  dom.selectedDateMeta.textContent = metaParts.join(' • ');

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
      row.appendChild(el('span', 'text-sm font-medium truncate', cd.title));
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

  const typeLabels = { event: 'กิจกรรม', task: 'สิ่งที่ต้องทำ', note: 'โน้ต', countdown: 'นับถอยหลัง' };

  for (const item of dayItems) {
    const cat = getCategoryById(item.categoryId);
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
      const bar = el('span', 'w-1.5 h-8 rounded-full shrink-0 mt-0.5');
      bar.style.backgroundColor = cat.color || '#FF6411';
      card.appendChild(bar);
    }

    const body = el('div', 'flex-1 min-w-0 cursor-pointer');
    const titleRow = el('div', 'flex items-center gap-1.5');
    titleRow.appendChild(el('p', `text-sm font-semibold truncate ${item.completed ? 'line-through text-neutral-400' : ''}`, item.title));
    if (item.priority === 'high') titleRow.appendChild(el('span', 'text-[10px] px-1.5 py-0.5 rounded bg-brand text-white shrink-0', 'ด่วน'));
    body.appendChild(titleRow);

    const sub = [typeLabels[item.type] || item.type, cat.name];
    if (!item.allDay && item.startTime) {
      const tStart = formatTimeDisplay(item.startTime, state.profile.timeFormat);
      const tEnd = item.endTime ? formatTimeDisplay(item.endTime, state.profile.timeFormat) : '';
      sub.push(tEnd ? `${tStart} - ${tEnd}` : tStart);
    } else {
      sub.push('ตลอดวัน');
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
    onQuickAdd: (key) => {
      if (key) state.selectedDate = key;
      openItemModal(null);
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

function setActiveType(type) {
  state.selectedType = type;
  for (const btn of dom.typeButtons) {
    const active = btn.dataset.type === type;
    btn.classList.toggle('type-btn-active', active);
    btn.classList.toggle('border-neutral-300', !active);
    btn.classList.toggle('dark:border-neutral-700', !active);
  }
}

function toggleTimeInputs() {
  const hidden = dom.itemAllDay.checked;
  dom.itemStartTime.classList.toggle('hidden', hidden);
  dom.itemEndTime.classList.toggle('hidden', hidden);
}

function openItemModal(existing = null) {
  renderCategorySelects();
  if (existing) {
    dom.modalTitle.textContent = 'แก้ไขรายการ';
    dom.itemId.value = existing.id;
    setActiveType(existing.type || 'event');
    dom.itemTitle.value = existing.title || '';
    dom.itemAllDay.checked = Boolean(existing.allDay);
    dom.itemRecurrence.value = existing.recurrence || 'none';
    dom.itemStartDate.value = existing.startDate || state.selectedDate;
    dom.itemStartTime.value = existing.startTime || '';
    dom.itemEndDate.value = existing.endDate || existing.startDate || state.selectedDate;
    dom.itemEndTime.value = existing.endTime || '';
    if (existing.categoryId) dom.itemCategory.value = existing.categoryId;
    dom.itemPriority.value = existing.priority || 'normal';
    dom.itemLocation.value = existing.location || '';
    dom.itemLink.value = existing.link || '';
    dom.itemDetails.value = existing.details || '';
    dom.deleteItemBtn.classList.remove('hidden');
  } else {
    dom.modalTitle.textContent = 'เพิ่มรายการ';
    dom.itemId.value = '';
    setActiveType('event');
    dom.itemTitle.value = '';
    dom.itemAllDay.checked = true;
    dom.itemRecurrence.value = 'none';
    dom.itemStartDate.value = state.selectedDate;
    dom.itemStartTime.value = '09:00';
    dom.itemEndDate.value = state.selectedDate;
    dom.itemEndTime.value = '10:00';
    dom.itemPriority.value = 'normal';
    dom.itemLocation.value = '';
    dom.itemLink.value = '';
    dom.itemDetails.value = '';
    dom.deleteItemBtn.classList.add('hidden');
  }
  toggleTimeInputs();
  dom.itemModal.classList.remove('hidden');
  dom.itemTitle.focus();
}

function openHabitModal(existing) {
  if (existing) {
    dom.habitModalTitle.textContent = 'แก้ไขพฤติกรรม';
    dom.habitId.value = existing.id;
    dom.habitName.value = existing.name || '';
    dom.habitColor.value = existing.color || '#FF6411';
    dom.deleteHabitBtn.classList.remove('hidden');
  } else {
    dom.habitModalTitle.textContent = 'เพิ่มพฤติกรรม';
    dom.habitId.value = '';
    dom.habitName.value = '';
    dom.habitColor.value = '#FF6411';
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
    dom.slotColor.value = existing.color || '#FF6411';
    dom.deleteSlotBtn.classList.remove('hidden');
  } else {
    dom.timetableModalTitle.textContent = 'เพิ่มตารางเรียน';
    dom.slotId.value = '';
    dom.slotDay.value = existing ? String(existing.dayOfWeek) : '1';
    dom.slotSubject.value = '';
    dom.slotStartTime.value = '08:30';
    dom.slotEndTime.value = '09:30';
    dom.slotRoom.value = '';
    dom.slotColor.value = '#FF6411';
    dom.deleteSlotBtn.classList.add('hidden');
  }
  dom.timetableModal.classList.remove('hidden');
  dom.slotSubject.focus();
}

function renderSettingsCategories() {
  dom.settingsCategoryList.replaceChildren();
  for (const cat of state.categories) {
    const row = el('div', 'flex items-center justify-between px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800');
    const left = el('div', 'flex items-center gap-2');
    const dot = el('span', 'w-3 h-3 rounded-full');
    dot.style.backgroundColor = cat.color || '#FF6411';
    left.appendChild(dot);
    left.appendChild(el('span', 'text-xs font-medium', cat.name));
    row.appendChild(left);
    if (!cat.isDefault) {
      const del = el('button', 'text-xs text-brand hover:underline', 'ลบ');
      del.type = 'button';
      del.addEventListener('click', () => removeCategory(state.user.uid, cat.id));
      row.appendChild(del);
    }
    dom.settingsCategoryList.appendChild(row);
  }
}

function openSettingsModal() {
  dom.setStartView.value = state.profile.startView || 'month';
  dom.setWeekStart.value = String(state.profile.weekStart || 0);
  dom.setTimeFormat.value = state.profile.timeFormat || '24';
  dom.setYearFormat.value = state.profile.yearFormat || 'be';
  dom.setShowHolidays.checked = Boolean(state.profile.showHolidays);
  dom.setShowLunar.checked = Boolean(state.profile.showLunar);
  dom.setNotifications.checked = Boolean(state.profile.notificationsEnabled);
  renderSettingsCategories();
  dom.settingsModal.classList.remove('hidden');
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
  dom.syncStatus.textContent = navigator.onLine ? 'ซิงค์ออนไลน์' : 'โหมดออฟไลน์';
}

window.addEventListener('online', updateOnlineStatus);
window.addEventListener('offline', updateOnlineStatus);
updateOnlineStatus();
applyTheme(localStorage.getItem('vela_theme') || 'light');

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

dom.themeToggleBtn.addEventListener('click', () => {
  const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
  applyTheme(next);
  state.profile.theme = next;
  if (state.user) updateUserProfile(state.user.uid, { theme: next });
});

dom.settingsBtn.addEventListener('click', openSettingsModal);
dom.closeSettingsBtn.addEventListener('click', () => dom.settingsModal.classList.add('hidden'));
dom.cancelSettingsBtn.addEventListener('click', () => dom.settingsModal.classList.add('hidden'));

dom.settingsForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  let notifEnabled = dom.setNotifications.checked;
  if (notifEnabled && 'Notification' in window && Notification.permission !== 'granted') {
    const perm = await Notification.requestPermission();
    notifEnabled = perm === 'granted';
  }
  const nextProfile = {
    startView: dom.setStartView.value,
    weekStart: Number(dom.setWeekStart.value),
    timeFormat: dom.setTimeFormat.value,
    yearFormat: dom.setYearFormat.value,
    showHolidays: dom.setShowHolidays.checked,
    showLunar: dom.setShowLunar.checked,
    notificationsEnabled: notifEnabled
  };
  state.profile = { ...state.profile, ...nextProfile };
  await updateUserProfile(state.user.uid, nextProfile);
  dom.settingsModal.classList.add('hidden');
  renderActiveView();
});

dom.typeButtons.forEach((btn) => btn.addEventListener('click', () => setActiveType(btn.dataset.type)));
dom.itemAllDay.addEventListener('change', toggleTimeInputs);
dom.quickAddBtn.addEventListener('click', () => openItemModal(null));
dom.panelAddBtn.addEventListener('click', () => openItemModal(null));
dom.closeModalBtn.addEventListener('click', () => dom.itemModal.classList.add('hidden'));
dom.cancelModalBtn.addEventListener('click', () => dom.itemModal.classList.add('hidden'));

dom.addCategoryBtn.addEventListener('click', async () => {
  const name = prompt('ชื่อหมวดหมู่ใหม่');
  if (!name || !name.trim()) return;
  const color = prompt('โค้ดสี HEX (เช่น #F77831)', '#F77831') || '#F77831';
  const validHex = /^#[0-9A-Fa-f]{6}$/.test(color.trim()) ? color.trim() : '#F77831';
  await createCategory(state.user.uid, name, validHex);
});

dom.itemForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    type: state.selectedType,
    title: dom.itemTitle.value.trim(),
    allDay: dom.itemAllDay.checked,
    recurrence: dom.itemRecurrence.value || 'none',
    startDate: dom.itemStartDate.value,
    startTime: dom.itemAllDay.checked ? '' : dom.itemStartTime.value,
    endDate: dom.itemEndDate.value || dom.itemStartDate.value,
    endTime: dom.itemAllDay.checked ? '' : dom.itemEndTime.value,
    categoryId: dom.itemCategory.value || '',
    priority: dom.itemPriority.value,
    location: dom.itemLocation.value.trim(),
    link: sanitizeUrl(dom.itemLink.value),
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
    color: dom.habitColor.value || '#FF6411'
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
    color: dom.slotColor.value || '#FF6411'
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
  state.view = state.profile.startView || 'month';

  await ensureDefaultCategories(user.uid);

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
