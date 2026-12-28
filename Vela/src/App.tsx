import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { GlassButton, GlassSlideToConfirm, GlassTabs } from '@/components/liquid-glass';
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle
} from '@/components/liquid-glass/glass-dialog';
import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuSeparator,
  GlassDropdownMenuTrigger
} from '@/components/liquid-glass/glass-dropdown-menu';
import { gatherPage } from '@/components/liquid-glass/glass-gather';
import { GlassInput } from '@/components/liquid-glass/glass-input';
import { GlassSearch, type GlassSearchLayer } from '@/components/liquid-glass/glass-search';
import { GlassToaster, toast } from '@/components/liquid-glass/glass-toast';
import { LoginScreen } from '@/features/auth/LoginScreen';
import { CalendarSection } from '@/features/calendar/CalendarSection';
import { ItemModal } from '@/features/calendar/ItemModal';
import { DashboardView } from '@/features/dashboard/DashboardView';
import { HabitsView } from '@/features/habits/HabitsView';
import { SettingsModal } from '@/features/settings/SettingsModal';
import { StudyTimerView, type TimerState } from '@/features/timer/StudyTimerView';
import { TimetableView } from '@/features/timetable/TimetableView';
import { TodoView } from '@/features/todo/TodoView';
import { applyBrandColorToDom, getItemsForDate } from '@/lib/calendar-utils';
import { APP_VERSION, DEFAULT_BRAND_COLOR, DEFAULT_PROFILE } from '@/lib/config';
import { logoutUser, watchAuth } from '@/lib/firebase';
import {
  addStudyLog,
  createCategory,
  deletePublicWidget,
  getUserProfile,
  removeCategory,
  removeHabit,
  removeItem,
  removeStudyLog,
  removeSubject,
  removeTimetableSlot,
  removeTodoItem,
  removeTodoList,
  saveHabit,
  saveItem,
  saveSubject,
  saveTimetableSlot,
  saveTodoItem,
  saveTodoList,
  subscribeCategories,
  subscribeHabits,
  subscribeItems,
  subscribeStudyLogs,
  subscribeSubjects,
  subscribeTimetable,
  subscribeTodoItems,
  subscribeTodoLists,
  syncPublicWidget,
  updateUserProfile
} from '@/lib/store';
import { buildWidgetPayload, generateWidgetToken } from '@/lib/home-widget';
import { formatDateKey, parseDateKey, shiftDateKey } from '@/lib/thai-calendar';
import type {
  Category,
  Habit,
  ItemType,
  StudyLog,
  Subject,
  TimetableSlot,
  TodoItem,
  TodoList,
  UserProfile,
  VelaItem,
  ViewType,
  WidgetSize
} from '@/types/vela';

const PRIMARY_TABS: Array<{ id: ViewType; label: string; icon: string; estWidth: number }> = [
  { id: 'dashboard', label: 'แดชบอร์ด', icon: 'dashboard', estWidth: 112 },
  { id: 'agenda', label: 'รายการ', icon: 'view_agenda', estWidth: 96 },
  { id: 'day', label: 'รายวัน', icon: 'today', estWidth: 92 },
  { id: 'week', label: 'รายสัปดาห์', icon: 'view_week', estWidth: 116 },
  { id: 'month', label: 'รายเดือน', icon: 'calendar_month', estWidth: 104 },
  { id: 'year', label: 'รายปี', icon: 'calendar_view_month', estWidth: 84 }
];

const EXTRA_MENU_ITEMS: Array<{ id: ViewType; label: string; icon: string }> = [
  { id: 'todo', label: 'To-do', icon: 'checklist' },
  { id: 'habits', label: 'พฤติกรรม', icon: 'local_fire_department' },
  { id: 'timer', label: 'จับเวลา', icon: 'timer' },
  { id: 'timetable', label: 'ตารางเรียน', icon: 'schedule' }
];

const MENU_TRIGGER_RESERVE_PX = 160;
const TABS_PADDING_PX = 16;

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [online, setOnline] = useState(navigator.onLine);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [view, setView] = useState<ViewType>('month');
  const [visibleTabCount, setVisibleTabCount] = useState(PRIMARY_TABS.length);
  const [veilKey, setVeilKey] = useState(0);
  const [currentMonth, setCurrentMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );
  const [selectedDate, setSelectedDate] = useState(() => formatDateKey(new Date()));
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');

  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<VelaItem[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [habitWeekOffset, setHabitWeekOffset] = useState(0);
  const [timetable, setTimetable] = useState<TimetableSlot[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [todoLists, setTodoLists] = useState<TodoList[]>([]);
  const [todoItems, setTodoItems] = useState<TodoItem[]>([]);
  const [selectedTodoListId, setSelectedTodoListId] = useState<string | null>(null);
  const [todoSubjectFilter, setTodoSubjectFilter] = useState('all');
  const [studyLogs, setStudyLogs] = useState<StudyLog[]>([]);
  const [studyStatsPeriod, setStudyStatsPeriod] = useState<'today' | 'week' | 'all'>('today');

  const [timer, setTimer] = useState<TimerState>({
    mode: 'stopwatch',
    subjectId: '',
    running: false,
    elapsedSec: 0,
    targetSec: 1500
  });

  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<VelaItem | null>(null);
  const [presetItemType, setPresetItemType] = useState<ItemType>('event');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [childModalOpen, setChildModalOpen] = useState(false);

  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [subjectName, setSubjectName] = useState('');
  const [subjectColor, setSubjectColor] = useState(DEFAULT_BRAND_COLOR);

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryColor, setNewCategoryColor] = useState(DEFAULT_BRAND_COLOR);

  const [todoListModalOpen, setTodoListModalOpen] = useState(false);
  const [newTodoListName, setNewTodoListName] = useState('');
  const [newTodoListColor, setNewTodoListColor] = useState(DEFAULT_BRAND_COLOR);

  const [sectionModalList, setSectionModalList] = useState<TodoList | null>(null);
  const [newSectionTitle, setNewSectionTitle] = useState('');

  const [deletingTodoList, setDeletingTodoList] = useState<TodoList | null>(null);

  const notifiedRef = useRef<Set<string>>(new Set());
  const navRef = useRef<HTMLElement | null>(null);
  const savedScrollYRef = useRef(0);
  const prevModalOpenRef = useRef(false);
  const timetableLoadedRef = useRef(false);

  const appModalOpen =
    itemModalOpen ||
    settingsOpen ||
    subjectModalOpen ||
    categoryModalOpen ||
    todoListModalOpen ||
    Boolean(sectionModalList) ||
    Boolean(deletingTodoList);

  const anyModalOpen = appModalOpen || childModalOpen;

  const triggerTransitionEffect = useCallback(() => {
    setVeilKey((k) => k + 1);
    try {
      gatherPage({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
    } catch {
      // Ignore if WebGL gather is unavailable
    }
  }, []);

  const switchView = useCallback((nextView: ViewType) => {
    setView(nextView);
  }, []);

  useEffect(() => {
    setChildModalOpen(false);
  }, [view]);

  useEffect(() => {
    if (anyModalOpen && !prevModalOpenRef.current) {
      savedScrollYRef.current = window.scrollY;
    } else if (!anyModalOpen && prevModalOpenRef.current) {
      const y = savedScrollYRef.current;
      requestAnimationFrame(() => window.scrollTo(0, y));
      triggerTransitionEffect();
    }
    prevModalOpenRef.current = anyModalOpen;
  }, [anyModalOpen, triggerTransitionEffect]);

  useEffect(() => {
    const el = navRef.current;
    if (!el) return;

    const recalc = () => {
      const width = el.clientWidth;
      if (width <= 0) return;
      const available = width - MENU_TRIGGER_RESERVE_PX - TABS_PADDING_PX;
      let used = 0;
      let count = 0;
      for (const tab of PRIMARY_TABS) {
        if (used + tab.estWidth <= available) {
          used += tab.estWidth;
          count += 1;
        } else {
          break;
        }
      }
      setVisibleTabCount(Math.max(1, count));
    };

    recalc();
    const ro = new ResizeObserver(recalc);
    ro.observe(el);
    return () => ro.disconnect();
  }, [user, authReady]);

  useEffect(() => {
    const savedTheme = (localStorage.getItem('vela_theme') as 'light' | 'dark') || 'light';
    const savedBrand = localStorage.getItem('vela_brand_color') || DEFAULT_BRAND_COLOR;
    document.documentElement.classList.toggle('dark', savedTheme === 'dark');
    applyBrandColorToDom(savedBrand);

    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    let unsubs: Array<() => void> = [];
    const stopAuth = watchAuth(async (nextUser) => {
      unsubs.forEach((u) => u());
      unsubs = [];

      timetableLoadedRef.current = false;

      if (!nextUser) {
        setUser(null);
        setAuthReady(true);
        return;
      }

      setUser(nextUser);
      const prof = await getUserProfile(nextUser.uid);
      setProfile(prof);
      document.documentElement.classList.toggle('dark', prof.theme === 'dark');
      localStorage.setItem('vela_theme', prof.theme);
      applyBrandColorToDom(prof.brandColor || DEFAULT_BRAND_COLOR);
      setView(prof.startView || 'month');

      unsubs = [
        subscribeCategories(nextUser.uid, setCategories),
        subscribeItems(nextUser.uid, setItems),
        subscribeHabits(nextUser.uid, setHabits),
        subscribeTimetable(nextUser.uid, (slots) => {
          timetableLoadedRef.current = true;
          setTimetable(slots);
        }),
        subscribeSubjects(nextUser.uid, setSubjects),
        subscribeTodoLists(nextUser.uid, (lists) => {
          setTodoLists(lists);
          setSelectedTodoListId((prev) =>
            prev && lists.some((l) => l.id === prev) ? prev : lists[0]?.id || null
          );
        }),
        subscribeTodoItems(nextUser.uid, setTodoItems),
        subscribeStudyLogs(nextUser.uid, setStudyLogs)
      ];
      setAuthReady(true);
    });

    return () => {
      stopAuth();
      unsubs.forEach((u) => u());
    };
  }, []);

  useEffect(() => {
    if (!user || !timetableLoadedRef.current) return;
    if (!profile.homeWidgetEnabled || !profile.homeWidgetToken) return;
    const token = profile.homeWidgetToken;
    const id = window.setTimeout(() => {
      syncPublicWidget(token, buildWidgetPayload(user.uid, profile, timetable)).catch(() => {
        // Ignore background sync failures (e.g. offline or Firestore rules not yet published)
      });
    }, 400);
    return () => window.clearTimeout(id);
  }, [
    user,
    timetable,
    profile.homeWidgetEnabled,
    profile.homeWidgetToken,
    profile.homeWidgetSize,
    profile.theme,
    profile.brandColor,
    profile.timeFormat,
    profile.weekStart
  ]);

  useEffect(() => {
    if (!timer.running) return;
    const id = window.setInterval(() => {
      setTimer((prev) => {
        if (!prev.running) return prev;
        const nextElapsed = prev.elapsedSec + 1;
        if (prev.mode === 'countdown' && nextElapsed >= prev.targetSec) {
          if (user) {
            addStudyLog(user.uid, {
              subjectId: prev.subjectId,
              mode: prev.mode,
              durationSec: prev.targetSec,
              dateKey: formatDateKey(new Date()),
              createdAt: Date.now()
            });
          }
          toast.success('หมดเวลาอ่านหนังสือแล้ว', {
            description: 'บันทึกเวลาอ่านหนังสือให้เรียบร้อยแล้ว'
          });
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('Vela : หมดเวลาอ่านหนังสือแล้ว', {
              body: 'บันทึกเวลาอ่านหนังสือให้เรียบร้อยแล้ว',
              icon: './assets/icon.svg'
            });
          }
          return { ...prev, running: false, elapsedSec: 0 };
        }
        return { ...prev, elapsedSec: nextElapsed };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timer.running, user]);

  useEffect(() => {
    if (!user || !profile.notificationsEnabled) return;
    const check = () => {
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      const now = new Date();
      const todayKey = formatDateKey(now);
      for (let dOffset = 0; dOffset <= 7; dOffset++) {
        const dk = shiftDateKey(todayKey, dOffset);
        for (const item of getItemsForDate(items, dk)) {
          if (item.completed || item.type === 'note') continue;
          const reminders =
            Array.isArray(item.reminders) && item.reminders.length > 0
              ? item.reminders
              : profile.defaultReminders || [15];
          const [y, m, d] = dk.split('-').map(Number);
          const [hh, mm] = (!item.allDay && item.startTime ? item.startTime : '09:00')
            .split(':')
            .map(Number);
          const diffMin = Math.round(
            (new Date(y, m - 1, d, hh, mm, 0).getTime() - now.getTime()) / 60000
          );
          for (const offset of reminders) {
            const tag = `${item.id}_${dk}_${offset}`;
            if (diffMin <= offset && diffMin >= offset - 1 && !notifiedRef.current.has(tag)) {
              notifiedRef.current.add(tag);
              new Notification(`Vela : ${item.title}`, {
                body: offset === 0 ? 'ถึงเวลาเริ่มแล้ว' : `จะเริ่มในอีก ${offset} นาที`,
                icon: './assets/icon.svg'
              });
            }
          }
        }
      }
    };
    check();
    const id = window.setInterval(check, 60000);
    return () => window.clearInterval(id);
  }, [user, items, profile.notificationsEnabled, profile.defaultReminders]);

  const openCategoryModal = () => {
    setNewCategoryName('');
    setNewCategoryColor(profile.brandColor || DEFAULT_BRAND_COLOR);
    setCategoryModalOpen(true);
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !newCategoryName.trim()) return;
    await createCategory(user.uid, newCategoryName.trim(), newCategoryColor);
    toast.success('เพิ่มหมวดหมู่แล้ว');
    setCategoryModalOpen(false);
  };

  const openSubjectModal = (subj: Subject | null) => {
    setEditingSubject(subj);
    setSubjectName(subj ? subj.name : '');
    setSubjectColor(subj ? subj.color : profile.brandColor || DEFAULT_BRAND_COLOR);
    setSubjectModalOpen(true);
  };

  const handleSaveSubject = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !subjectName.trim()) return;
    await saveSubject(user.uid, editingSubject ? editingSubject.id : null, {
      name: subjectName.trim(),
      color: subjectColor,
      ...(editingSubject ? {} : { createdAt: Date.now() })
    });
    toast.success(editingSubject ? 'อัปเดตรายวิชาแล้ว' : 'เพิ่มรายวิชาแล้ว');
    setSubjectModalOpen(false);
  };

  const handleCreateTodoList = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !newTodoListName.trim()) return;
    const ref = await saveTodoList(user.uid, null, {
      name: newTodoListName.trim(),
      color: newTodoListColor,
      sections: [{ id: 'general', title: 'รายการทั่วไป' }],
      createdAt: Date.now()
    });
    if (ref && 'id' in ref) setSelectedTodoListId(ref.id);
    toast.success('สร้างลิสต์ใหม่แล้ว');
    setTodoListModalOpen(false);
  };

  const handleCreateSection = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !sectionModalList || !newSectionTitle.trim()) return;
    const existing =
      Array.isArray(sectionModalList.sections) && sectionModalList.sections.length > 0
        ? sectionModalList.sections
        : [{ id: 'general', title: 'รายการทั่วไป' }];
    await saveTodoList(user.uid, sectionModalList.id, {
      sections: [...existing, { id: `sec_${Date.now()}`, title: newSectionTitle.trim() }]
    });
    toast.success('เพิ่มหัวข้อย่อยแล้ว');
    setSectionModalList(null);
  };

  const handleMoveItem = async (itemId: string, targetDateKey: string) => {
    if (!user) return;
    const item = items.find((i) => i.id === itemId);
    if (!item || !item.startDate || item.startDate === targetDateKey) return;
    const diffDays = Math.round(
      (parseDateKey(targetDateKey).getTime() - parseDateKey(item.startDate).getTime()) / 86400000
    );
    const newEnd = item.endDate ? shiftDateKey(item.endDate, diffDays) : targetDateKey;
    await saveItem(user.uid, item.id, {
      startDate: targetDateKey,
      endDate: newEnd,
      updatedAt: Date.now()
    });
    toast.info('ย้ายวันรายการแล้ว');
  };

  const handlePrevPeriod = () => {
    if (view === 'month') {
      setCurrentMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1));
    } else if (view === 'week') {
      const next = shiftDateKey(selectedDate, -7);
      setSelectedDate(next);
      const d = parseDateKey(next);
      setCurrentMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    } else if (view === 'day') {
      const next = shiftDateKey(selectedDate, -1);
      setSelectedDate(next);
      const d = parseDateKey(next);
      setCurrentMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    } else if (view === 'year') {
      setCurrentMonth((m) => new Date(m.getFullYear() - 1, 0, 1));
    }
  };

  const handleNextPeriod = () => {
    if (view === 'month') {
      setCurrentMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1));
    } else if (view === 'week') {
      const next = shiftDateKey(selectedDate, 7);
      setSelectedDate(next);
      const d = parseDateKey(next);
      setCurrentMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    } else if (view === 'day') {
      const next = shiftDateKey(selectedDate, 1);
      setSelectedDate(next);
      const d = parseDateKey(next);
      setCurrentMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    } else if (view === 'year') {
      setCurrentMonth((m) => new Date(m.getFullYear() + 1, 0, 1));
    }
  };

  const handleToday = () => {
    const now = new Date();
    setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDate(formatDateKey(now));
  };

  if (!authReady) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center bg-[#F4F5F8] dark:bg-[#09090C] p-6 text-center">
        <img
          src="./assets/icon.svg"
          alt="Vela"
          className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl mb-5 object-cover shadow-xl"
        />
        <p className="text-xl sm:text-2xl font-bold tracking-tight">กำลังโหลด Vela...</p>
        <p className="text-sm text-neutral-400 mt-1">{APP_VERSION}</p>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <div className="vela-ambient" aria-hidden="true" />
        <LoginScreen />
        <GlassToaster
          side="bottom"
          align="end"
          title="การแจ้งเตือน"
          aria-label="การแจ้งเตือน"
          labels={{ less: 'ย่อลง', clear: 'ล้างทั้งหมด' }}
        />
      </>
    );
  }

  const isCalendarView =
    view === 'agenda' || view === 'day' || view === 'week' || view === 'month' || view === 'year';

  const visibleTabs = PRIMARY_TABS.slice(0, visibleTabCount);
  const overflowTabs = PRIMARY_TABS.slice(visibleTabCount);
  const isVisiblePrimaryTab = visibleTabs.some((t) => t.id === view);
  const activeMenuItem = [...overflowTabs, ...EXTRA_MENU_ITEMS].find((item) => item.id === view);

  const globalSearchLayers: GlassSearchLayer[] = [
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
    },
    {
      value: 'todo',
      label: 'To-do',
      icon: <span className="material-symbols-outlined text-[18px]">checklist</span>,
      items: todoItems.map((t) => ({
        value: t.id,
        label: t.title,
        description: todoLists.find((l) => l.id === t.listId)?.name || 'To-do'
      }))
    }
  ];

  return (
    <div className="w-full overflow-x-clip">
      <div className="vela-ambient" aria-hidden="true" />

      {anyModalOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#F4F5F8] dark:bg-[#09090C]"
          aria-hidden="true"
        />
      )}

      <div
        className={`max-w-7xl mx-auto px-3 sm:px-6 pb-10 app-safe-top ${
          appModalOpen ? "hidden" : ""
        }`}
      >
        <header className={`flex flex-wrap items-center justify-between gap-3 pb-4 ${anyModalOpen ? "hidden" : ""}`}>
          <div className="flex items-center gap-3 shrink-0">
            <img
              src="./assets/icon.svg"
              alt="Vela"
              className="w-10 h-10 rounded-xl object-cover shadow-md"
            />
            <div>
              <div className="flex items-baseline gap-2">
                <h1 className="text-xl font-bold leading-none">Vela</h1>
                <span className="text-xs text-neutral-400">{APP_VERSION}</span>
              </div>
              <div className="flex items-center gap-1.5 mt-1">
                <span
                  className={`w-2 h-2 rounded-full ${online ? 'bg-green-500' : 'bg-red-500'}`}
                />
                <span className="text-xs text-neutral-500 dark:text-neutral-400">
                  {online ? 'ออนไลน์' : 'ออฟไลน์'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto sm:flex-1 sm:justify-end">
            <div className="flex-1 sm:flex-none sm:w-64 md:w-72 min-w-0">
              <GlassSearch
                label="ค้นหารายการ"
                placeholder="ค้นหารายการ..."
                empty="ไม่พบรายการที่ค้นหา"
                layers={globalSearchLayers}
                limit={6}
                className="w-full"
                onQueryChange={setSearchQuery}
                onAction={(hit, layer) => {
                  if (layer.value === 'todo') {
                    const foundTodo = todoItems.find((t) => t.id === hit.value);
                    if (foundTodo) {
                      setSelectedTodoListId(foundTodo.listId);
                      switchView('todo');
                    }
                    return;
                  }
                  const found = items.find((i) => i.id === hit.value);
                  if (found) {
                    setEditingItem(found);
                    setPresetItemType(found.type === 'task' ? 'event' : found.type || 'event');
                    setItemModalOpen(true);
                  }
                }}
              />
            </div>

            <GlassButton
              aria-label="ตั้งค่า"
              size="lg"
              className="w-12 !px-0 shrink-0"
              onClick={() => setSettingsOpen(true)}
            >
              <span className="material-symbols-outlined text-[20px]">settings</span>
            </GlassButton>
          </div>
        </header>

        <nav ref={navRef} className={`flex items-center justify-between gap-2 pb-4 ${anyModalOpen ? "hidden" : ""}`}>
          <div className="shrink-0 overflow-visible">
            <GlassTabs
              aria-label="มุมมองปฏิทิน"
              value={isVisiblePrimaryTab ? view : null}
              onValueChange={(v) => {
                if (v) switchView(v as ViewType);
              }}
              options={visibleTabs.map((t) => ({
                value: t.id,
                label: t.label,
                icon: <span className="material-symbols-outlined text-[16px]">{t.icon}</span>
              }))}
            />
          </div>

          <div className="shrink-0">
            <GlassDropdownMenu>
              <GlassDropdownMenuTrigger className="h-10 px-4 text-sm font-semibold">
                <span className="material-symbols-outlined text-[18px]">
                  {activeMenuItem ? activeMenuItem.icon : 'apps'}
                </span>
                <span>{activeMenuItem ? activeMenuItem.label : 'เครื่องมือ'}</span>
                <span className="material-symbols-outlined text-[18px] opacity-60">
                  expand_more
                </span>
              </GlassDropdownMenuTrigger>
              <GlassDropdownMenuContent align="end">
                {overflowTabs.map((tab) => (
                  <GlassDropdownMenuItem key={tab.id} onSelect={() => switchView(tab.id)}>
                    <span className="material-symbols-outlined text-[18px]">{tab.icon}</span>
                    <span>{tab.label}</span>
                  </GlassDropdownMenuItem>
                ))}
                {overflowTabs.length > 0 && <GlassDropdownMenuSeparator />}
                {EXTRA_MENU_ITEMS.map((item) => (
                  <GlassDropdownMenuItem key={item.id} onSelect={() => switchView(item.id)}>
                    <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                    <span>{item.label}</span>
                  </GlassDropdownMenuItem>
                ))}
              </GlassDropdownMenuContent>
            </GlassDropdownMenu>
          </div>
        </nav>

        {isCalendarView ? (
          <CalendarSection
            view={view}
            profile={profile}
            currentMonth={currentMonth}
            selectedDate={selectedDate}
            searchQuery={searchQuery}
            filterCategory={filterCategory}
            items={items}
            categories={categories}
            onChangeFilterCategory={setFilterCategory}
            onPrevPeriod={handlePrevPeriod}
            onToday={handleToday}
            onNextPeriod={handleNextPeriod}
            onSelectDate={(key) => {
              setSelectedDate(key);
              const d = parseDateKey(key);
              setCurrentMonth(new Date(d.getFullYear(), d.getMonth(), 1));
            }}
            onJumpMonth={(y, m) => {
              setCurrentMonth(new Date(y, m, 1));
              switchView('month');
            }}
            onJumpDate={(key) => {
              setSelectedDate(key);
              const d = parseDateKey(key);
              setCurrentMonth(new Date(d.getFullYear(), d.getMonth(), 1));
              switchView('day');
            }}
            onOpenItem={(item) => {
              setEditingItem(item);
              setPresetItemType(item.type === 'task' ? 'event' : item.type || 'event');
              setItemModalOpen(true);
            }}
            onQuickAdd={(dateKey, presetType = 'event') => {
              if (dateKey) setSelectedDate(dateKey);
              setEditingItem(null);
              setPresetItemType(presetType === 'task' ? 'event' : presetType);
              setItemModalOpen(true);
            }}
            onToggleTask={(item) => saveItem(user.uid, item.id, { completed: !item.completed })}
            onMoveItem={handleMoveItem}
          />
        ) : (
          <main>
            {view === 'dashboard' && (
              <DashboardView
                onHideCountdown={(item) => saveItem(user.uid, item.id, { completed: true })}
                profile={profile}
                items={items}
                categories={categories}
                habits={habits}
                timetable={timetable}
                todoItems={todoItems}
                onOpenItem={(item) => {
                  setEditingItem(item);
                  setPresetItemType(item.type === 'task' ? 'event' : item.type || 'event');
                  setItemModalOpen(true);
                }}
                onQuickAdd={(dateKey, presetType = 'event') => {
                  setSelectedDate(dateKey);
                  setEditingItem(null);
                  setPresetItemType(presetType === 'task' ? 'event' : presetType);
                  setItemModalOpen(true);
                }}
              />
            )}

            {view === 'timetable' && (
              <TimetableView
                profile={profile}
                timetable={timetable}
                onSaveSlot={async (id, data) => {
                  await saveTimetableSlot(user.uid, id, data);
                }}
                onDeleteSlot={async (id) => {
                  await removeTimetableSlot(user.uid, id);
                }}
                onModalOpenChange={setChildModalOpen}
              />
            )}

            {view === 'habits' && (
              <HabitsView
                profile={profile}
                habits={habits}
                weekOffset={habitWeekOffset}
                onShiftWeek={(delta) =>
                  setHabitWeekOffset((prev) => (delta === 0 ? 0 : prev + delta))
                }
                onSaveHabit={async (id, data) => {
                  await saveHabit(user.uid, id, data);
                }}
                onDeleteHabit={async (id) => {
                  await removeHabit(user.uid, id);
                }}
                onToggleLog={async (habit, dateKey) => {
                  const logs = { ...(habit.logs || {}) };
                  if (logs[dateKey]) delete logs[dateKey];
                  else logs[dateKey] = true;
                  await saveHabit(user.uid, habit.id, { logs });
                }}
                onModalOpenChange={setChildModalOpen}
              />
            )}

            {view === 'todo' && (
              <TodoView
                profile={profile}
                subjects={subjects}
                todoLists={todoLists}
                todoItems={todoItems}
                selectedListId={selectedTodoListId}
                subjectFilter={todoSubjectFilter}
                onSelectList={setSelectedTodoListId}
                onFilterSubject={setTodoSubjectFilter}
                onCreateList={() => {
                  setNewTodoListName('');
                  setNewTodoListColor(profile.brandColor || DEFAULT_BRAND_COLOR);
                  setTodoListModalOpen(true);
                }}
                onDeleteList={(list) => setDeletingTodoList(list)}
                onAddSection={(list) => {
                  setNewSectionTitle('');
                  setSectionModalList(list);
                }}
                onDeleteSection={async (list, sectionId) => {
                  const next = (list.sections || []).filter((s) => s.id !== sectionId);
                  const related = todoItems.filter(
                    (t) => t.listId === list.id && (t.sectionId || 'general') === sectionId
                  );
                  for (const item of related) await removeTodoItem(user.uid, item.id);
                  await saveTodoList(user.uid, list.id, {
                    sections: next.length > 0 ? next : [{ id: 'general', title: 'รายการทั่วไป' }]
                  });
                  toast.success('ลบหัวข้อย่อยแล้ว');
                }}
                onAddTodoItem={async (data) => {
                  await saveTodoItem(user.uid, null, {
                    ...data,
                    completed: false,
                    createdAt: Date.now()
                  });
                  toast.success('เพิ่มรายการแล้ว');
                }}
                onToggleTodoItem={async (item) => {
                  await saveTodoItem(user.uid, item.id, { completed: !item.completed });
                }}
                onDeleteTodoItem={async (id) => {
                  await removeTodoItem(user.uid, id);
                  toast.success('ลบรายการแล้ว');
                }}
                onOpenSubjectModal={openSubjectModal}
              />
            )}

            {view === 'timer' && (
              <StudyTimerView
                profile={profile}
                subjects={subjects}
                studyLogs={studyLogs}
                timer={timer}
                statsPeriod={studyStatsPeriod}
                onSetMode={(mode) => {
                  if (timer.running) return;
                  setTimer((prev) => ({ ...prev, mode, elapsedSec: 0 }));
                }}
                onSelectSubject={(subjectId) => setTimer((prev) => ({ ...prev, subjectId }))}
                onSetCountdownMinutes={(mins) =>
                  setTimer((prev) => ({ ...prev, targetSec: mins * 60, elapsedSec: 0 }))
                }
                onToggleTimer={() => setTimer((prev) => ({ ...prev, running: !prev.running }))}
                onResetTimer={() => setTimer((prev) => ({ ...prev, running: false, elapsedSec: 0 }))}
                onSaveSession={async () => {
                  if (timer.elapsedSec < 1) return;
                  const durationSec = timer.elapsedSec;
                  const subjectId = timer.subjectId;
                  const mode = timer.mode;
                  setTimer((prev) => ({ ...prev, running: false, elapsedSec: 0 }));
                  await addStudyLog(user.uid, {
                    subjectId,
                    mode,
                    durationSec,
                    dateKey: formatDateKey(new Date()),
                    createdAt: Date.now()
                  });
                  toast.success('บันทึกเวลาอ่านหนังสือแล้ว');
                }}
                onChangeStatsPeriod={setStudyStatsPeriod}
                onDeleteLog={async (id) => {
                  await removeStudyLog(user.uid, id);
                  toast.success('ลบบันทึกเวลาแล้ว');
                }}
                onOpenSubjectModal={openSubjectModal}
              />
            )}
          </main>
        )}
      </div>

      <ItemModal
        open={itemModalOpen}
        existing={editingItem}
        presetType={presetItemType}
        selectedDate={selectedDate}
        categories={categories}
        defaultReminders={profile.defaultReminders || [15]}
        timeFormat={profile.timeFormat}
        brandColor={profile.brandColor || DEFAULT_BRAND_COLOR}
        onClose={() => setItemModalOpen(false)}
        onSave={async (id, data) => {
          await saveItem(user.uid, id, data);
        }}
        onDelete={async (id) => {
          await removeItem(user.uid, id);
        }}
        onCreateCategory={openCategoryModal}
      />

      <SettingsModal
        open={settingsOpen}
        profile={profile}
        categories={categories}
        timetableCount={timetable.length}
        onClose={() => setSettingsOpen(false)}
        onSaveProfile={async (next) => {
          const merged = { ...profile, ...next };
          setProfile(merged);
          document.documentElement.classList.toggle('dark', merged.theme === 'dark');
          localStorage.setItem('vela_theme', merged.theme);
          applyBrandColorToDom(merged.brandColor || DEFAULT_BRAND_COLOR);
          await updateUserProfile(user.uid, next);
        }}
        onCreateCategory={openCategoryModal}
        onDeleteCategory={async (id) => {
          await removeCategory(user.uid, id);
        }}
        onToggleHomeWidget={async (enabled) => {
          if (enabled) {
            const token = profile.homeWidgetToken || generateWidgetToken();
            const size: WidgetSize = profile.homeWidgetSize || 'medium';
            const merged: UserProfile = {
              ...profile,
              homeWidgetEnabled: true,
              homeWidgetToken: token,
              homeWidgetSize: size
            };
            await syncPublicWidget(token, buildWidgetPayload(user.uid, merged, timetable));
            await updateUserProfile(user.uid, {
              homeWidgetEnabled: true,
              homeWidgetToken: token,
              homeWidgetSize: size
            });
            setProfile(merged);
          } else {
            if (profile.homeWidgetToken) {
              await deletePublicWidget(profile.homeWidgetToken).catch(() => {});
            }
            const merged: UserProfile = {
              ...profile,
              homeWidgetEnabled: false,
              homeWidgetToken: ''
            };
            await updateUserProfile(user.uid, {
              homeWidgetEnabled: false,
              homeWidgetToken: ''
            });
            setProfile(merged);
          }
        }}
        onChangeHomeWidgetSize={async (size) => {
          const merged: UserProfile = { ...profile, homeWidgetSize: size };
          await updateUserProfile(user.uid, { homeWidgetSize: size });
          if (merged.homeWidgetEnabled && merged.homeWidgetToken) {
            await syncPublicWidget(
              merged.homeWidgetToken,
              buildWidgetPayload(user.uid, merged, timetable)
            );
          }
          setProfile(merged);
        }}
        onSyncHomeWidget={async () => {
          if (!profile.homeWidgetEnabled || !profile.homeWidgetToken) return;
          await syncPublicWidget(
            profile.homeWidgetToken,
            buildWidgetPayload(user.uid, profile, timetable)
          );
        }}
        onResetHomeWidgetToken={async () => {
          const oldToken = profile.homeWidgetToken;
          const nextToken = generateWidgetToken();
          const merged: UserProfile = {
            ...profile,
            homeWidgetEnabled: true,
            homeWidgetToken: nextToken
          };
          await syncPublicWidget(nextToken, buildWidgetPayload(user.uid, merged, timetable));
          await updateUserProfile(user.uid, {
            homeWidgetEnabled: true,
            homeWidgetToken: nextToken
          });
          if (oldToken) {
            await deletePublicWidget(oldToken).catch(() => {});
          }
          setProfile(merged);
        }}
        onLogout={async () => {
          await logoutUser();
        }}
      />

      <GlassDialog open={subjectModalOpen} onOpenChange={setSubjectModalOpen}>
        <GlassDialogContent className="w-[min(24rem,calc(100%-1.5rem))] max-h-[90dvh]">
          <GlassDialogTitle className="shrink-0">
            {editingSubject ? 'แก้ไขรายวิชา' : 'เพิ่มรายวิชา'}
          </GlassDialogTitle>
          <form onSubmit={handleSaveSubject} className="flex min-h-0 flex-auto flex-col gap-4">
            <div className="min-h-0 flex-auto max-h-[calc(90dvh-11rem)] overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y px-3 py-1 -mx-3 space-y-4">
              <div>
                <label className="block text-xs text-neutral-500 mb-1.5">ชื่อวิชา</label>
                <GlassInput
                  type="text"
                  required
                  value={subjectName}
                  onValueChange={setSubjectName}
                  placeholder="เช่น คณิตศาสตร์, ฟิสิกส์"
                  clearLabel="ล้างชื่อวิชา"
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-500 mb-1.5">สีประจำวิชา</label>
                <input
                  type="color"
                  value={subjectColor}
                  onChange={(e) => setSubjectColor(e.target.value)}
                  className="w-full h-10 rounded-full border border-neutral-300 dark:border-white/15 bg-transparent p-1 cursor-pointer"
                />
              </div>
              {editingSubject && (
                <div className="pt-2 border-t border-neutral-200/70 dark:border-white/10">
                  <GlassSlideToConfirm
                    size="sm"
                    fillClassName="bg-red-500 text-white"
                    pendingLabel="กำลังลบ..."
                    successLabel="ลบแล้ว"
                    onConfirm={async () => {
                      await removeSubject(user.uid, editingSubject.id);
                      toast.success('ลบรายวิชาแล้ว');
                      setSubjectModalOpen(false);
                    }}
                  >
                    เลื่อนเพื่อลบรายวิชานี้
                  </GlassSlideToConfirm>
                </div>
              )}
            </div>
            <GlassDialogFooter className="shrink-0">
              <GlassDialogClose>ยกเลิก</GlassDialogClose>
              <GlassButton type="submit" size="lg" material="tinted" className="bg-brand text-white">
                บันทึก
              </GlassButton>
            </GlassDialogFooter>
          </form>
        </GlassDialogContent>
      </GlassDialog>

      <GlassDialog open={categoryModalOpen} onOpenChange={setCategoryModalOpen}>
        <GlassDialogContent className="w-[min(24rem,calc(100%-1.5rem))] max-h-[90dvh]">
          <GlassDialogTitle className="shrink-0">เพิ่มหมวดหมู่ใหม่</GlassDialogTitle>
          <form onSubmit={handleSaveCategory} className="flex min-h-0 flex-auto flex-col gap-4">
            <div className="min-h-0 flex-auto max-h-[calc(90dvh-11rem)] overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y px-3 py-1 -mx-3 space-y-4">
              <div>
                <label className="block text-xs text-neutral-500 mb-1.5">ชื่อหมวดหมู่</label>
                <GlassInput
                  type="text"
                  required
                  value={newCategoryName}
                  onValueChange={setNewCategoryName}
                  placeholder="เช่น การเรียน, ส่วนตัว"
                  clearLabel="ล้างชื่อหมวดหมู่"
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-500 mb-1.5">สีหมวดหมู่</label>
                <input
                  type="color"
                  value={newCategoryColor}
                  onChange={(e) => setNewCategoryColor(e.target.value)}
                  className="w-full h-10 rounded-full border border-neutral-300 dark:border-white/15 bg-transparent p-1 cursor-pointer"
                />
              </div>
            </div>
            <GlassDialogFooter className="shrink-0">
              <GlassDialogClose>ยกเลิก</GlassDialogClose>
              <GlassButton type="submit" size="lg" material="tinted" className="bg-brand text-white">
                เพิ่มหมวดหมู่
              </GlassButton>
            </GlassDialogFooter>
          </form>
        </GlassDialogContent>
      </GlassDialog>

      <GlassDialog open={todoListModalOpen} onOpenChange={setTodoListModalOpen}>
        <GlassDialogContent className="w-[min(24rem,calc(100%-1.5rem))] max-h-[90dvh]">
          <GlassDialogTitle className="shrink-0">สร้างลิสต์ใหม่</GlassDialogTitle>
          <form onSubmit={handleCreateTodoList} className="flex min-h-0 flex-auto flex-col gap-4">
            <div className="min-h-0 flex-auto max-h-[calc(90dvh-11rem)] overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y px-3 py-1 -mx-3 space-y-4">
              <div>
                <label className="block text-xs text-neutral-500 mb-1.5">ชื่อลิสต์</label>
                <GlassInput
                  type="text"
                  required
                  value={newTodoListName}
                  onValueChange={setNewTodoListName}
                  placeholder="เช่น การบ้าน, เตรียมสอบ"
                  clearLabel="ล้างชื่อลิสต์"
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-500 mb-1.5">สีประจำลิสต์</label>
                <input
                  type="color"
                  value={newTodoListColor}
                  onChange={(e) => setNewTodoListColor(e.target.value)}
                  className="w-full h-10 rounded-full border border-neutral-300 dark:border-white/15 bg-transparent p-1 cursor-pointer"
                />
              </div>
            </div>
            <GlassDialogFooter className="shrink-0">
              <GlassDialogClose>ยกเลิก</GlassDialogClose>
              <GlassButton type="submit" size="lg" material="tinted" className="bg-brand text-white">
                สร้างลิสต์
              </GlassButton>
            </GlassDialogFooter>
          </form>
        </GlassDialogContent>
      </GlassDialog>

      <GlassDialog
        open={Boolean(sectionModalList)}
        onOpenChange={(next) => !next && setSectionModalList(null)}
      >
        <GlassDialogContent className="w-[min(24rem,calc(100%-1.5rem))] max-h-[90dvh]">
          <GlassDialogTitle className="shrink-0">เพิ่มหัวข้อย่อย</GlassDialogTitle>
          <form onSubmit={handleCreateSection} className="flex min-h-0 flex-auto flex-col gap-4">
            <div className="min-h-0 flex-auto max-h-[calc(90dvh-11rem)] overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y px-3 py-1 -mx-3 space-y-4">
              <div>
                <label className="block text-xs text-neutral-500 mb-1.5">ชื่อหัวข้อย่อยใหม่</label>
                <GlassInput
                  type="text"
                  required
                  value={newSectionTitle}
                  onValueChange={setNewSectionTitle}
                  placeholder="เช่น สัปดาห์นี้, งานกลุ่ม"
                  clearLabel="ล้างชื่อหัวข้อ"
                  className="w-full"
                />
              </div>
            </div>
            <GlassDialogFooter className="shrink-0">
              <GlassDialogClose>ยกเลิก</GlassDialogClose>
              <GlassButton type="submit" size="lg" material="tinted" className="bg-brand text-white">
                เพิ่มหัวข้อ
              </GlassButton>
            </GlassDialogFooter>
          </form>
        </GlassDialogContent>
      </GlassDialog>

      <GlassDialog
        alert
        open={Boolean(deletingTodoList)}
        onOpenChange={(next) => !next && setDeletingTodoList(null)}
      >
        <GlassDialogContent>
          <GlassDialogTitle>
            ลบลิสต์ &ldquo;{deletingTodoList?.name}&rdquo;?
          </GlassDialogTitle>
          <GlassDialogDescription>
            รายการทั้งหมดในลิสต์นี้จะถูกลบถาวรและไม่สามารถกู้คืนได้
          </GlassDialogDescription>
          <GlassDialogFooter>
            <GlassDialogClose>ยกเลิก</GlassDialogClose>
            <GlassDialogClose
              variant="destructive"
              onClick={async () => {
                if (!deletingTodoList) return;
                const list = deletingTodoList;
                setDeletingTodoList(null);
                const related = todoItems.filter((t) => t.listId === list.id);
                for (const item of related) await removeTodoItem(user.uid, item.id);
                await removeTodoList(user.uid, list.id);
                toast.success('ลบลิสต์แล้ว');
              }}
            >
              ลบลิสต์
            </GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>

      {veilKey > 0 && (
        <div
          key={veilKey}
          className="vela-transition-veil fixed inset-0 z-[60] pointer-events-none"
          aria-hidden="true"
        />
      )}

      <GlassToaster
        side="bottom"
        align="end"
        title="การแจ้งเตือน"
        aria-label="การแจ้งเตือน"
        labels={{ less: 'ย่อลง', clear: 'ล้างทั้งหมด' }}
      />
    </div>
  );
}
