import { useState, type FormEvent } from 'react';
import { GlassButton } from '@/components/liquid-glass';
import { Checkbox } from '@/components/liquid-glass/controls/Checkbox';
import { GlassDateReel } from '@/components/liquid-glass/glass-date-reel';
import { DEFAULT_BRAND_COLOR } from '@/lib/config';
import { THAI_MONTHS, formatDateKey, parseDateKey } from '@/lib/thai-calendar';
import type { Subject, TodoItem, TodoList, UserProfile } from '@/types/vela';

interface TodoViewProps {
  profile: UserProfile;
  subjects: Subject[];
  todoLists: TodoList[];
  todoItems: TodoItem[];
  selectedListId: string | null;
  subjectFilter: string;
  onSelectList: (id: string) => void;
  onFilterSubject: (id: string) => void;
  onCreateList: () => Promise<void>;
  onDeleteList: (list: TodoList) => Promise<void>;
  onAddSection: (list: TodoList) => Promise<void>;
  onDeleteSection: (list: TodoList, sectionId: string) => Promise<void>;
  onAddTodoItem: (data: Omit<TodoItem, 'id' | 'completed' | 'createdAt'>) => Promise<void>;
  onToggleTodoItem: (item: TodoItem) => Promise<void>;
  onDeleteTodoItem: (id: string) => Promise<void>;
  onOpenSubjectModal: (subject: Subject | null) => void;
}

function SectionAddForm({
  listId,
  sectionId,
  subjects,
  defaultSubjectId,
  onAdd
}: {
  listId: string;
  sectionId: string;
  subjects: Subject[];
  defaultSubjectId: string;
  onAdd: (data: Omit<TodoItem, 'id' | 'completed' | 'createdAt'>) => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [pickedSubject, setPickedSubject] = useState(defaultSubjectId);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onAdd({
      listId,
      sectionId,
      title: title.trim(),
      subjectId: pickedSubject,
      dueDate
    });
    setTitle('');
    setDueDate('');
    setShowDatePicker(false);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="pt-2 border-t border-neutral-200/70 dark:border-white/10 space-y-2"
    >
      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="เพิ่มรายการใหม่..."
          className="flex-1 min-w-[160px] px-3 py-1.5 rounded-xl border border-neutral-300 dark:border-white/15 bg-white/70 dark:bg-white/5 text-sm focus:outline-none focus:border-brand"
        />
        <GlassButton
          size="sm"
          type="button"
          onClick={() => {
            if (!dueDate) setDueDate(formatDateKey(new Date()));
            setShowDatePicker((v) => !v);
          }}
        >
          <span className="flex items-center gap-1">
            <span className="material-symbols-outlined text-[15px]">calendar_today</span>
            <span>
              {dueDate
                ? `${parseDateKey(dueDate).getDate()} ${THAI_MONTHS[parseDateKey(dueDate).getMonth()]}`
                : 'กำหนดวัน'}
            </span>
          </span>
        </GlassButton>
        <GlassButton size="sm" type="submit" material="tinted" className="bg-brand text-white">
          เพิ่ม
        </GlassButton>
      </div>

      {showDatePicker && (
        <div className="p-3 rounded-2xl border border-neutral-200/80 dark:border-white/10 bg-white/70 dark:bg-white/5 flex flex-col items-center gap-2">
          <GlassDateReel
            aria-label="กำหนดวันส่ง"
            mode="date"
            value={dueDate || formatDateKey(new Date())}
            onValueChange={(v) => v && setDueDate(v.slice(0, 10))}
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setDueDate('');
                setShowDatePicker(false);
              }}
              className="text-xs text-neutral-500 hover:text-brand"
            >
              ล้างวันที่
            </button>
            <button
              type="button"
              onClick={() => setShowDatePicker(false)}
              className="text-xs text-brand font-semibold"
            >
              ตกลง
            </button>
          </div>
        </div>
      )}

      {subjects.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] text-neutral-400">วิชา :</span>
          {subjects.map((s) => {
            const active = pickedSubject === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setPickedSubject(active ? '' : s.id)}
                style={active ? { backgroundColor: s.color || '#FF6411' } : undefined}
                className={`px-2 py-0.5 rounded-md text-[11px] border transition ${
                  active
                    ? 'text-white border-transparent font-semibold'
                    : 'border-neutral-300 dark:border-white/15 text-neutral-600 dark:text-neutral-300'
                }`}
              >
                {s.name}
              </button>
            );
          })}
        </div>
      )}
    </form>
  );
}

export function TodoView({
  profile,
  subjects,
  todoLists,
  todoItems,
  selectedListId,
  subjectFilter,
  onSelectList,
  onFilterSubject,
  onCreateList,
  onDeleteList,
  onAddSection,
  onDeleteSection,
  onAddTodoItem,
  onToggleTodoItem,
  onDeleteTodoItem,
  onOpenSubjectModal
}: TodoViewProps) {
  const brandColor = profile.brandColor || DEFAULT_BRAND_COLOR;
  const activeList = todoLists.find((l) => l.id === selectedListId) || todoLists[0] || null;
  const sections =
    activeList && Array.isArray(activeList.sections) && activeList.sections.length > 0
      ? activeList.sections
      : [{ id: 'general', title: 'รายการทั่วไป' }];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <aside className="lg:col-span-4 space-y-4">
        <div className="p-4 rounded-2xl border border-neutral-200/80 dark:border-white/10 bg-white/60 dark:bg-neutral-900/50">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-base">ลิสต์ทั้งหมด</h2>
            <GlassButton
              size="sm"
              material="tinted"
              className="bg-brand text-white"
              onClick={onCreateList}
            >
              + สร้างลิสต์
            </GlassButton>
          </div>
          {todoLists.length === 0 ? (
            <p className="text-xs text-neutral-400 py-4 text-center">
              ยังไม่มีลิสต์ กดสร้างลิสต์ใหม่ได้เลย
            </p>
          ) : (
            <div className="space-y-1.5">
              {todoLists.map((list) => {
                const count = todoItems.filter((t) => t.listId === list.id && !t.completed).length;
                const active = activeList?.id === list.id;
                return (
                  <button
                    key={list.id}
                    type="button"
                    onClick={() => onSelectList(list.id)}
                    className={`w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition ${
                      active
                        ? 'border-brand bg-brand/10 font-semibold'
                        : 'border-neutral-200/80 dark:border-white/10 hover:border-brand'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: list.color || brandColor }}
                      />
                      <span className="text-sm thai-truncate min-w-0 flex-1">{list.name}</span>
                    </div>
                    <span className="text-xs text-neutral-500 shrink-0">{count}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-4 rounded-2xl border border-neutral-200/80 dark:border-white/10 bg-white/60 dark:bg-neutral-900/50">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-sm">วิชาของฉัน</h3>
            <button
              type="button"
              onClick={() => onOpenSubjectModal(null)}
              className="text-xs text-brand font-semibold hover:underline"
            >
              + เพิ่มวิชา
            </button>
          </div>
          {subjects.length === 0 ? (
            <p className="text-xs text-neutral-400 text-center py-2">ยังไม่มีรายวิชา</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {subjects.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onOpenSubjectModal(s)}
                  style={{ backgroundColor: s.color || brandColor }}
                  className="px-2.5 py-1 rounded-lg text-xs text-white font-medium hover:opacity-90"
                >
                  <span className="thai-text">{s.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>

      <section className="lg:col-span-8">
        {!activeList ? (
          <div className="p-10 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 text-center text-sm text-neutral-400">
            เลือกลิสต์ทางด้านซ้าย หรือสร้างลิสต์ใหม่เพื่อเริ่มจดงาน
          </div>
        ) : (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-neutral-200/80 dark:border-white/10">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-4 h-4 rounded-full shrink-0"
                  style={{ backgroundColor: activeList.color || brandColor }}
                />
                <h2 className="text-2xl font-bold thai-truncate">{activeList.name}</h2>
              </div>
              <div className="flex items-center gap-2">
                <GlassButton
                  size="sm"
                  material="tinted"
                  className="bg-brand text-white"
                  onClick={() => onAddSection(activeList)}
                >
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px]">create_new_folder</span>
                    <span>เพิ่มหัวข้อย่อย</span>
                  </span>
                </GlassButton>
                <GlassButton size="sm" onClick={() => onDeleteList(activeList)}>
                  ลบลิสต์
                </GlassButton>
              </div>
            </div>

            {subjects.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap mb-4">
                <button
                  type="button"
                  onClick={() => onFilterSubject('all')}
                  className={`px-2.5 py-1 rounded-lg text-xs border transition ${
                    subjectFilter === 'all'
                      ? 'bg-brand text-white border-brand font-semibold'
                      : 'border-neutral-200 dark:border-white/15'
                  }`}
                >
                  ทุกวิชา
                </button>
                {subjects.map((subj) => {
                  const selected = subjectFilter === subj.id;
                  return (
                    <button
                      key={subj.id}
                      type="button"
                      onClick={() => onFilterSubject(subj.id)}
                      style={selected ? { backgroundColor: subj.color || '#FF6411' } : undefined}
                      className={`px-2.5 py-1 rounded-lg text-xs border transition flex items-center gap-1.5 ${
                        selected
                          ? 'text-white border-transparent font-semibold'
                          : 'border-neutral-200 dark:border-white/15'
                      }`}
                    >
                      {!selected && (
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: subj.color || '#FF6411' }}
                        />
                      )}
                      <span className="thai-text">{subj.name}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="space-y-4">
              {sections.map((sec) => {
                const secItems = todoItems.filter((item) => {
                  if (item.listId !== activeList.id) return false;
                  if ((item.sectionId || 'general') !== sec.id) return false;
                  if (subjectFilter !== 'all' && item.subjectId !== subjectFilter) return false;
                  return true;
                });

                return (
                  <div
                    key={sec.id}
                    className="p-4 rounded-2xl border border-neutral-200/80 dark:border-white/10 bg-white/60 dark:bg-neutral-900/50"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 mb-3 border-b border-neutral-200/70 dark:border-white/10">
                      <h3 className="font-bold text-base thai-truncate">{sec.title}</h3>
                      {(sections.length > 1 || sec.id !== 'general') && (
                        <button
                          type="button"
                          onClick={() => onDeleteSection(activeList, sec.id)}
                          className="text-xs text-neutral-400 hover:text-brand shrink-0"
                        >
                          ลบหัวข้อ
                        </button>
                      )}
                    </div>

                    <div className="space-y-2 mb-3">
                      {secItems.length === 0 ? (
                        <p className="text-xs text-neutral-400 py-1">ยังไม่มีรายการในหัวข้อนี้</p>
                      ) : (
                        secItems.map((item) => {
                          const subj = subjects.find((s) => s.id === item.subjectId);
                          return (
                            <div
                              key={item.id}
                              className="p-2.5 rounded-xl border border-neutral-200/80 dark:border-white/10 flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <Checkbox
                                  label=""
                                  size="sm"
                                  shape="circle"
                                  color={activeList.color || brandColor}
                                  checked={Boolean(item.completed)}
                                  onChange={() => onToggleTodoItem(item)}
                                />
                                <div className="min-w-0 flex-1">
                                  <div
                                    className={`text-sm thai-truncate ${
                                      item.completed ? 'line-through text-neutral-400' : 'font-medium'
                                    }`}
                                  >
                                    {item.title}
                                  </div>
                                  {(subj || item.dueDate) && (
                                    <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                                      {subj && (
                                        <span
                                          className="text-[10px] px-2 py-0.5 rounded-md text-white font-medium"
                                          style={{ backgroundColor: subj.color || '#FF6411' }}
                                        >
                                          {subj.name}
                                        </span>
                                      )}
                                      {item.dueDate && (
                                        <span className="text-[11px] text-neutral-400">
                                          {parseDateKey(item.dueDate).getDate()}{' '}
                                          {THAI_MONTHS[parseDateKey(item.dueDate).getMonth()]}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => onDeleteTodoItem(item.id)}
                                className="text-neutral-400 hover:text-brand flex items-center shrink-0"
                              >
                                <span className="material-symbols-outlined text-[18px]">delete</span>
                              </button>
                            </div>
                          );
                        })
                      )}
                    </div>

                    <SectionAddForm
                      listId={activeList.id}
                      sectionId={sec.id}
                      subjects={subjects}
                      defaultSubjectId={subjectFilter !== 'all' ? subjectFilter : ''}
                      onAdd={onAddTodoItem}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
