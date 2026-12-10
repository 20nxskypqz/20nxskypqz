import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { GlassButton, GlassTabs } from '@/components/liquid-glass';
import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuTrigger
} from '@/components/liquid-glass/glass-dropdown-menu';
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
  updateUserProfile
} from '@/lib/store';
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
  ViewType
} from '@/types/vela';

const PRIMARY_TABS: Array<{ id: ViewType; label: string; icon: string }> = [
  { id: 'dashboard', label: 'แดชบอร์ด', icon: 'dashboard' },
  { id: 'agenda', label: 'รายการ', icon: 'view_agenda' },
  { id: 'day', label: 'รายวัน', icon: 'today' },
  { id: 'week', label: 'รายสัปดาห์', icon: 'view_week' },
  { id: 'month', label: 'รายเดือน', icon: 'calendar_month' },
  { id: 'year', label: 'รายปี', icon: 'calendar_view_month' }
];

const EXTRA_MENU_ITEMS: Array<{ id: ViewType; label: string; icon: string }> = [
  { id: 'todo', label: 'To-do', icon: 'checklist' },
  { id: 'habits', label: 'พฤติกรรม', icon: 'local_fire_department' },
  { id: 'timer', label: 'จับเวลา', icon: 'timer' },
  { id: 'timetable', label: 'ตารางเรียน', icon: 'schedule' }
];

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [online, setOnline] = useState(navigator.onLine);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [view, setView] = useState<ViewType>('month');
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

  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [subjectName, setSubjectName] = useState('');
  const [subjectColor, setSubjectColor] = useState(DEFAULT_BRAND_COLOR);

  const notifiedRef = useRef<Set<string>>(new Set());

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
        subscribeTimetable(nextUser.uid, setTimetable),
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

  const handlePromptCreateCategory = async () => {
    if (!user) return;
    const name = prompt('ชื่อหมวดหมู่ใหม่');
    if (!name || !name.trim()) return;
    const hex =
      prompt('โค้ดสี HEX (เช่น #FF6411)', profile.brandColor || DEFAULT_BRAND_COLOR) ||
      DEFAULT_BRAND_COLOR;
    const validHex = /^#[0-9A-Fa-f]{6}$/.test(hex.trim()) ? hex.trim() : DEFAULT_BRAND_COLOR;
    await createCategory(user.uid, name, validHex);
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
    setSubjectModalOpen(false);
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
      </>
    );
  }

  const isCalendarView =
    view === 'agenda' || view === 'day' || view === 'week' || view === 'month' || view === 'year';
  const isPrimaryTab = PRIMARY_TABS.some((t) => t.id === view);
  const activeExtra = EXTRA_MENU_ITEMS.find((item) => item.id === view);

  return (
    <>
      <div className="vela-ambient" aria-hidden="true" />

      <div className="max-w-7xl mx-auto px-3 sm:px-6 pb-10 app-safe-top">
        <header className="flex flex-wrap items-center justify-between gap-3 pb-4">
          <div className="flex items-center gap-3">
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

          <GlassButton
            aria-label="ตั้งค่า"
            className="w-10 !px-0"
            onClick={() => setSettingsOpen(true)}
          >
            <span className="material-symbols-outlined text-[20px]">settings</span>
          </GlassButton>
        </header>

        <nav className="flex flex-wrap items-center justify-between gap-2 pb-4">
          <div className="overflow-x-auto max-w-full py-1">
            <GlassTabs
              aria-label="มุมมองปฏิทิน"
              value={isPrimaryTab ? view : null}
              onValueChange={(v) => {
                if (v) setView(v as ViewType);
              }}
              options={PRIMARY_TABS.map((t) => ({
                value: t.id,
                label: t.label,
                icon: <span className="material-symbols-outlined text-[16px]">{t.icon}</span>
              }))}
            />
          </div>

          <GlassDropdownMenu>
            <GlassDropdownMenuTrigger className="h-10 px-4 text-sm font-semibold">
              <span className="material-symbols-outlined text-[18px]">
                {activeExtra ? activeExtra.icon : 'apps'}
              </span>
              <span>{activeExtra ? activeExtra.label : 'เครื่องมือ'}</span>
              <span className="material-symbols-outlined text-[18px] opacity-60">
                expand_more
              </span>
            </GlassDropdownMenuTrigger>
            <GlassDropdownMenuContent align="end">
              {EXTRA_MENU_ITEMS.map((item) => (
                <GlassDropdownMenuItem key={item.id} onSelect={() => setView(item.id)}>
                  <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                  <span>{item.label}</span>
                </GlassDropdownMenuItem>
              ))}
            </GlassDropdownMenuContent>
          </GlassDropdownMenu>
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
            onChangeSearch={setSearchQuery}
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
              setView('month');
            }}
            onJumpDate={(key) => {
              setSelectedDate(key);
              const d = parseDateKey(key);
              setCurrentMonth(new Date(d.getFullYear(), d.getMonth(), 1));
              setView('day');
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
          <main className="p-4 sm:p-5 rounded-3xl border border-white/80 dark:border-white/10 bg-white/70 dark:bg-neutral-900/60 backdrop-blur-xl">
            {view === 'dashboard' && (
              <DashboardView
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
                onCreateList={async () => {
                  const name = prompt('ชื่อลิสต์ใหม่ (เช่น การบ้าน, เตรียมสอบ)');
                  if (!name || !name.trim()) return;
                  const hex =
                    prompt('โค้ดสี HEX', profile.brandColor || DEFAULT_BRAND_COLOR) ||
                    DEFAULT_BRAND_COLOR;
                  const validHex = /^#[0-9A-Fa-f]{6}$/.test(hex.trim())
                    ? hex.trim()
                    : profile.brandColor || DEFAULT_BRAND_COLOR;
                  const ref = await saveTodoList(user.uid, null, {
                    name: name.trim(),
                    color: validHex,
                    sections: [{ id: 'general', title: 'รายการทั่วไป' }],
                    createdAt: Date.now()
                  });
                  if (ref && 'id' in ref) setSelectedTodoListId(ref.id);
                }}
                onDeleteList={async (list) => {
                  if (!confirm(`ต้องการลบลิสต์ "${list.name}" หรือไม่?`)) return;
                  const related = todoItems.filter((t) => t.listId === list.id);
                  for (const item of related) await removeTodoItem(user.uid, item.id);
                  await removeTodoList(user.uid, list.id);
                }}
                onAddSection={async (list) => {
                  const title = prompt('ชื่อหัวข้อย่อยใหม่');
                  if (!title || !title.trim()) return;
                  const existing =
                    Array.isArray(list.sections) && list.sections.length > 0
                      ? list.sections
                      : [{ id: 'general', title: 'รายการทั่วไป' }];
                  await saveTodoList(user.uid, list.id, {
                    sections: [...existing, { id: `sec_${Date.now()}`, title: title.trim() }]
                  });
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
                }}
                onAddTodoItem={async (data) => {
                  await saveTodoItem(user.uid, null, {
                    ...data,
                    completed: false,
                    createdAt: Date.now()
                  });
                }}
                onToggleTodoItem={async (item) => {
                  await saveTodoItem(user.uid, item.id, { completed: !item.completed });
                }}
                onDeleteTodoItem={async (id) => {
                  await removeTodoItem(user.uid, id);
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
                }}
                onChangeStatsPeriod={setStudyStatsPeriod}
                onDeleteLog={async (id) => {
                  await removeStudyLog(user.uid, id);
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
        onCreateCategory={handlePromptCreateCategory}
      />

      <SettingsModal
        open={settingsOpen}
        profile={profile}
        categories={categories}
        onClose={() => setSettingsOpen(false)}
        onSaveProfile={async (next) => {
          const merged = { ...profile, ...next };
          setProfile(merged);
          document.documentElement.classList.toggle('dark', merged.theme === 'dark');
          localStorage.setItem('vela_theme', merged.theme);
          applyBrandColorToDom(merged.brandColor || DEFAULT_BRAND_COLOR);
          await updateUserProfile(user.uid, next);
        }}
        onCreateCategory={handlePromptCreateCategory}
        onDeleteCategory={async (id) => {
          await removeCategory(user.uid, id);
        }}
        onLogout={async () => {
          await logoutUser();
        }}
      />

      {subjectModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white/90 dark:bg-neutral-900/90 backdrop-blur-2xl border border-white/70 dark:border-white/15 p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">
                {editingSubject ? 'แก้ไขรายวิชา' : 'เพิ่มรายวิชา'}
              </h3>
              <GlassButton
                size="sm"
                className="w-8 !px-0"
                aria-label="ปิด"
                onClick={() => setSubjectModalOpen(false)}
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </GlassButton>
            </div>
            <form onSubmit={handleSaveSubject} className="space-y-3">
              <div>
                <label className="block text-xs text-neutral-500 mb-1">ชื่อวิชา</label>
                <input
                  type="text"
                  required
                  value={subjectName}
                  onChange={(e) => setSubjectName(e.target.value)}
                  placeholder="เช่น คณิตศาสตร์, ฟิสิกส์"
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-white/15 bg-white/70 dark:bg-white/5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-500 mb-1">สีประจำวิชา</label>
                <input
                  type="color"
                  value={subjectColor}
                  onChange={(e) => setSubjectColor(e.target.value)}
                  className="w-full h-10 rounded-xl border border-neutral-300 dark:border-white/15 bg-transparent p-1 cursor-pointer"
                />
              </div>
              <div className="flex items-center justify-between pt-2">
                {editingSubject ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await removeSubject(user.uid, editingSubject.id);
                      setSubjectModalOpen(false);
                    }}
                    className="px-4 h-10 rounded-full text-sm text-brand border border-brand/40"
                  >
                    ลบวิชา
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex gap-2">
                  <GlassButton type="button" onClick={() => setSubjectModalOpen(false)}>
                    ยกเลิก
                  </GlassButton>
                  <GlassButton type="submit" material="tinted" className="bg-brand text-white">
                    บันทึก
                  </GlassButton>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
