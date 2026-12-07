import { APP_VERSION } from './config.js';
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
  subscribeItems,
  saveItem,
  removeItem
} from './store.js';
import { THAI_MONTHS, formatDateKey, getThaiHoliday, getLunarInfo } from './thai-calendar.js';

const state = {
  user: null,
  profile: null,
  authMode: 'login',
  currentMonth: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  selectedDate: formatDateKey(new Date()),
  categories: [],
  items: [],
  selectedType: 'event',
  unsubCategories: null,
  unsubItems: null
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
  prevMonthBtn: document.getElementById('prevMonthBtn'),
  todayBtn: document.getElementById('todayBtn'),
  nextMonthBtn: document.getElementById('nextMonthBtn'),
  themeToggleBtn: document.getElementById('themeToggleBtn'),
  themeToggleIcon: document.getElementById('themeToggleIcon'),
  themeToggleText: document.getElementById('themeToggleText'),
  logoutBtn: document.getElementById('logoutBtn'),
  monthYearTitle: document.getElementById('monthYearTitle'),
  quickAddBtn: document.getElementById('quickAddBtn'),
  calendarGrid: document.getElementById('calendarGrid'),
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
  typeButtons: document.querySelectorAll('.type-btn')
};

dom.appVersion.textContent = APP_VERSION;
dom.loginVersion.textContent = APP_VERSION;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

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
  dom.themeToggleText.textContent = isDark ? 'โหมดสว่าง' : 'โหมดมืด';
  dom.themeToggleIcon.textContent = isDark ? 'light_mode' : 'dark_mode';
  localStorage.setItem('vela_theme', theme);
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

const savedTheme = localStorage.getItem('vela_theme') || 'light';
applyTheme(savedTheme);

function showMainApp() {
  dom.loginScreen.classList.add('hidden');
  dom.appShell.classList.remove('hidden');
  renderCalendar();
  renderDayPanel();
}

function getCategoryById(id) {
  return state.categories.find((c) => c.id === id) || { name: 'ทั่วไป', color: '#FF6411' };
}

function renderCategoryOptions() {
  const current = dom.itemCategory.value;
  dom.itemCategory.replaceChildren();
  for (const cat of state.categories) {
    const opt = el('option', '', cat.name);
    opt.value = cat.id;
    dom.itemCategory.appendChild(opt);
  }
  if (current) dom.itemCategory.value = current;
}

function renderCalendar() {
  const year = state.currentMonth.getFullYear();
  const month = state.currentMonth.getMonth();
  dom.monthYearTitle.textContent = `${THAI_MONTHS[month]} ${year + 543}`;

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();
  const todayKey = formatDateKey(new Date());

  dom.calendarGrid.replaceChildren();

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
    const holiday = getThaiHoliday(cellDate);
    const lunar = getLunarInfo(cellDate);
    const dayItems = state.items.filter((item) => item.startDate === key);

    const isSelected = key === state.selectedDate;
    const isToday = key === todayKey;

    const cell = el(
      'button',
      `calendar-cell text-left p-1.5 rounded-xl border transition flex flex-col gap-1 overflow-hidden ${
        isSelected
          ? 'border-brand ring-1 ring-brand bg-brand/5 dark:bg-brand/10'
          : 'border-neutral-200 dark:border-neutral-800 hover:border-brandSoft'
      } ${isCurrentMonth ? '' : 'opacity-35'}`
    );
    cell.type = 'button';

    const headerRow = el('div', 'flex items-center justify-between w-full');
    const dateNum = el(
      'span',
      `text-xs sm:text-sm font-semibold w-6 h-6 flex items-center justify-center rounded-full ${
        isToday ? 'bg-brand text-white' : cellDate.getDay() === 0 ? 'text-brand' : ''
      }`,
      String(cellDate.getDate())
    );
    headerRow.appendChild(dateNum);

    if (lunar.isWanPhra) {
      const phraDot = el('span', 'w-2 h-2 rounded-full bg-brandSoft', '');
      phraDot.title = `วันพระ (${lunar.label})`;
      headerRow.appendChild(phraDot);
    }
    cell.appendChild(headerRow);

    if (holiday) {
      cell.appendChild(el('div', 'text-[10px] leading-tight text-brand truncate w-full', holiday));
    }

    const pillsWrap = el('div', 'flex flex-col gap-0.5 w-full');
    for (const item of dayItems.slice(0, 3)) {
      const cat = getCategoryById(item.categoryId);
      const pill = el(
        'div',
        `text-[10px] px-1.5 py-0.5 rounded truncate text-white ${item.completed ? 'line-through opacity-50' : ''}`,
        item.title
      );
      pill.style.backgroundColor = cat.color || '#FF6411';
      pillsWrap.appendChild(pill);
    }

    if (dayItems.length > 3) {
      pillsWrap.appendChild(el('div', 'text-[10px] text-neutral-400', `+${dayItems.length - 3}`));
    }

    cell.appendChild(pillsWrap);

    cell.addEventListener('click', () => {
      state.selectedDate = key;
      renderCalendar();
      renderDayPanel();
    });

    dom.calendarGrid.appendChild(cell);
  }
}

function renderDayPanel() {
  const [y, m, d] = state.selectedDate.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  const holiday = getThaiHoliday(dateObj);
  const lunar = getLunarInfo(dateObj);

  dom.selectedDateTitle.textContent = `${d} ${THAI_MONTHS[m - 1]} ${y + 543}`;
  const metaParts = [lunar.label];
  if (lunar.isWanPhra) metaParts.push('วันพระ');
  if (holiday) metaParts.push(holiday);
  dom.selectedDateMeta.textContent = metaParts.join(' • ');

  const countdowns = state.items.filter((i) => i.type === 'countdown');
  dom.countdownList.replaceChildren();
  if (countdowns.length > 0) {
    dom.countdownSection.classList.remove('hidden');
    const todayZero = new Date();
    todayZero.setHours(0, 0, 0, 0);
    for (const cd of countdowns) {
      const [cy, cm, cdDay] = cd.startDate.split('-').map(Number);
      const target = new Date(cy, cm - 1, cdDay);
      const diff = Math.round((target - todayZero) / 86400000);
      const badgeText = diff > 0 ? `อีก ${diff} วัน` : diff === 0 ? 'วันนี้' : `ผ่านมาแล้ว ${Math.abs(diff)} วัน`;

      const row = el('div', 'p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 flex items-center justify-between cursor-pointer hover:border-brand');
      row.appendChild(el('span', 'text-sm font-medium truncate', cd.title));
      row.appendChild(el('span', 'text-xs font-semibold text-brand shrink-0 ml-2', badgeText));
      row.addEventListener('click', () => openItemModal(cd));
      dom.countdownList.appendChild(row);
    }
  } else {
    dom.countdownSection.classList.add('hidden');
  }

  const dayItems = state.items.filter((i) => i.startDate === state.selectedDate);
  dom.dayItemsList.replaceChildren();

  if (dayItems.length === 0) {
    dom.dayItemsList.appendChild(el('p', 'text-sm text-neutral-400 py-6 text-center', 'ยังไม่มีรายการในวันนี้'));
    return;
  }

  const typeLabels = {
    event: 'กิจกรรม',
    task: 'สิ่งที่ต้องทำ',
    note: 'โน้ต',
    countdown: 'นับถอยหลัง'
  };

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
    titleRow.appendChild(
      el('p', `text-sm font-semibold truncate ${item.completed ? 'line-through text-neutral-400' : ''}`, item.title)
    );
    if (item.priority === 'high') {
      titleRow.appendChild(el('span', 'text-[10px] px-1.5 py-0.5 rounded bg-brand text-white shrink-0', 'ด่วน'));
    }
    body.appendChild(titleRow);

    const subInfo = [];
    subInfo.push(typeLabels[item.type] || item.type);
    subInfo.push(cat.name);
    if (!item.allDay && item.startTime) {
      subInfo.push(item.endTime ? `${item.startTime} - ${item.endTime}` : item.startTime);
    } else {
      subInfo.push('ตลอดวัน');
    }
    body.appendChild(el('p', 'text-xs text-neutral-500 dark:text-neutral-400 mt-0.5', subInfo.join(' • ')));

    if (item.location) {
      body.appendChild(el('p', 'text-xs text-neutral-500 mt-1 truncate', `สถานที่ : ${item.location}`));
    }

    const safeHref = sanitizeUrl(item.link);
    if (safeHref) {
      const linkEl = el('a', 'text-xs text-brand underline mt-1 inline-block truncate max-w-full', safeHref);
      linkEl.href = safeHref;
      linkEl.target = '_blank';
      linkEl.rel = 'noopener noreferrer';
      linkEl.addEventListener('click', (e) => e.stopPropagation());
      body.appendChild(linkEl);
    }

    if (item.details) {
      body.appendChild(el('p', 'text-xs text-neutral-600 dark:text-neutral-300 mt-1 whitespace-pre-wrap', item.details));
    }

    body.addEventListener('click', () => openItemModal(item));
    card.appendChild(body);
    dom.dayItemsList.appendChild(card);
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
  renderCategoryOptions();
  if (existing) {
    dom.modalTitle.textContent = 'แก้ไขรายการ';
    dom.itemId.value = existing.id;
    setActiveType(existing.type || 'event');
    dom.itemTitle.value = existing.title || '';
    dom.itemAllDay.checked = Boolean(existing.allDay);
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

function closeItemModal() {
  dom.itemModal.classList.add('hidden');
}

dom.authTabLogin.addEventListener('click', () => setAuthMode('login'));
dom.authTabRegister.addEventListener('click', () => setAuthMode('register'));

dom.togglePasswordBtn.addEventListener('click', () => {
  const isPassword = dom.authPassword.type === 'password';
  dom.authPassword.type = isPassword ? 'text' : 'password';
  dom.togglePasswordIcon.textContent = isPassword ? 'visibility_off' : 'visibility';
});

dom.emailAuthForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  dom.loginError.classList.add('hidden');
  const email = dom.authEmail.value.trim();
  const password = dom.authPassword.value;
  try {
    if (state.authMode === 'login') {
      await loginWithEmail(email, password);
    } else {
      await registerWithEmail(email, password);
    }
  } catch (err) {
    dom.loginError.textContent = mapAuthError(err.code);
    dom.loginError.classList.remove('hidden');
  }
});

dom.typeButtons.forEach((btn) => {
  btn.addEventListener('click', () => setActiveType(btn.dataset.type));
});

dom.itemAllDay.addEventListener('change', toggleTimeInputs);
dom.quickAddBtn.addEventListener('click', () => openItemModal());
dom.panelAddBtn.addEventListener('click', () => openItemModal());
dom.closeModalBtn.addEventListener('click', closeItemModal);
dom.cancelModalBtn.addEventListener('click', closeItemModal);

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
  closeItemModal();
});

dom.deleteItemBtn.addEventListener('click', async () => {
  const id = dom.itemId.value;
  if (!id) return;
  await removeItem(state.user.uid, id);
  closeItemModal();
});

dom.prevMonthBtn.addEventListener('click', () => {
  state.currentMonth = new Date(state.currentMonth.getFullYear(), state.currentMonth.getMonth() - 1, 1);
  renderCalendar();
});

dom.nextMonthBtn.addEventListener('click', () => {
  state.currentMonth = new Date(state.currentMonth.getFullYear(), state.currentMonth.getMonth() + 1, 1);
  renderCalendar();
});

dom.todayBtn.addEventListener('click', () => {
  const now = new Date();
  state.currentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  state.selectedDate = formatDateKey(now);
  renderCalendar();
  renderDayPanel();
});

dom.themeToggleBtn.addEventListener('click', () => {
  const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
  applyTheme(next);
  if (state.user) updateUserProfile(state.user.uid, { theme: next });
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
  if (state.unsubCategories) state.unsubCategories();
  if (state.unsubItems) state.unsubItems();
  await logoutUser();
});

watchAuth(async (user) => {
  if (!user) {
    state.user = null;
    dom.appShell.classList.add('hidden');
    dom.loginScreen.classList.remove('hidden');
    return;
  }

  state.user = user;
  state.profile = await getUserProfile(user.uid);
  if (state.profile.theme) applyTheme(state.profile.theme);

  await ensureDefaultCategories(user.uid);

  if (state.unsubCategories) state.unsubCategories();
  if (state.unsubItems) state.unsubItems();

  state.unsubCategories = subscribeCategories(user.uid, (cats) => {
    state.categories = cats;
    renderCategoryOptions();
    renderCalendar();
    renderDayPanel();
  });

  state.unsubItems = subscribeItems(user.uid, (items) => {
    state.items = items;
    renderCalendar();
    renderDayPanel();
  });

  showMainApp();
});
