import { VelaCard } from "@/components/VelaCard";
import { useState, type FormEvent } from 'react';
import { GlassButton } from '@/components/liquid-glass';
import { Checkbox } from '@/components/liquid-glass/controls/Checkbox';
import { GlassDateReel } from '@/components/liquid-glass/glass-date-reel';
import { GlassInput } from '@/components/liquid-glass/glass-input';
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
  onCreateList: () => void;
  onDeleteList: (list: TodoList) => void;
  onAddSection: (list: TodoList) => void;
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
      className="pt-3 border-t border-neutral-200/70 dark:border-white/10 space-y-2.5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex-1 min-w-[160px]">
          <GlassInput
            type="text"
            size="sm"
            required
            value={title}
            onValueChange={setTitle}
            placeholder="เพิ่มรายการใหม่..."
            clearLabel="ล้างรายการ"
            className="w-full"
          />
        </div>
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
        <div className="p-3 rounded-2xl border border-neutral-200/80 dark:border-white/10 bg-white/60 dark:bg-white/5 flex flex-col items-center gap-2">
          <GlassDateReel
            aria-label="กำหนดวันส่ง"
            mode="date"
            value={dueDate || formatDateKey(new Date())}
            onValueChange={(v) => v && setDueDate(v.slice(0, 10))}
          />
          <div className="flex gap-2">
            <GlassButton
              size="sm"
              type="button"
              onClick={() => {
                setDueDate('');
                setShowDatePicker(false);
              }}
            >
              ล้างวันที่
            </GlassButton>
            <GlassButton
              size="sm"
              type="button"
              material="tinted"
              className="bg-brand text-white"
              onClick={() => setShowDatePicker(false)}
            >
              ตกลง
            </GlassButton>
          </div>
        </div>
      )}

      {subjects.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] text-neutral-400">วิชา :</span>
          {subjects.map((s) => {
            const active = pickedSubject === s.id;
            return (
              <GlassButton
                key={s.id}
                type="button"
                size="sm"
                material={active ? 'tinted' : 'clear'}
                style={active ? { backgroundColor: s.color || '#FF6411' } : undefined}
                className={active ? 'text-white' : ''}
                onClick={() => setPickedSubject(active ? '' : s.id)}
              >
                {s.name}
              </GlassButton>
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
        <VelaCard className="p-4">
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
        </VelaCard>

        <VelaCard className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-sm">วิชาของฉัน</h3>
            <GlassButton size="sm" onClick={() => onOpenSubjectModal(null)}>
              + เพิ่มวิชา
            </GlassButton>
          </div>
          {subjects.length === 0 ? (
            <p className="text-xs text-neutral-400 text-center py-2">ยังไม่มีรายวิชา</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {subjects.map((s) => (
                <GlassButton
                  key={s.id}
                  type="button"
                  size="sm"
                  material="tinted"
                  onClick={() => onOpenSubjectModal(s)}
                  style={{ backgroundColor: s.color || brandColor }}
                  className="text-white"
                >
                  <span className="thai-text">{s.name}</span>
                </GlassButton>
              ))}
            </div>
          )}
        </VelaCard>
      </aside>

      <section className="lg:col-span-8">
        {!activeList ? (
          <VelaCard className="p-10 text-center text-sm text-neutral-400">
            เลือกลิสต์ทางด้านซ้าย หรือสร้างลิสต์ใหม่เพื่อเริ่มจดงาน
          </VelaCard>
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
                <GlassButton
                  type="button"
                  size="sm"
                  material={subjectFilter === 'all' ? 'tinted' : 'clear'}
                  className={subjectFilter === 'all' ? 'bg-brand text-white' : ''}
                  onClick={() => onFilterSubject('all')}
                >
                  ทุกวิชา
                </GlassButton>
                {subjects.map((subj) => {
                  const selected = subjectFilter === subj.id;
                  return (
                    <GlassButton
                      key={subj.id}
                      type="button"
                      size="sm"
                      material={selected ? 'tinted' : 'clear'}
                      style={selected ? { backgroundColor: subj.color || '#FF6411' } : undefined}
                      className={selected ? 'text-white' : ''}
                      onClick={() => onFilterSubject(subj.id)}
                    >
                      <span className="flex items-center gap-1.5">
                        {!selected && (
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: subj.color || '#FF6411' }}
                          />
                        )}
                        <span className="thai-text">{subj.name}</span>
                      </span>
                    </GlassButton>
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
                  <VelaCard key={sec.id} className="p-4">
                    <div className="flex items-center justify-between gap-2 pb-2 mb-3 border-b border-neutral-200/70 dark:border-white/10">
                      <h3 className="font-bold text-base thai-truncate">{sec.title}</h3>
                      {(sections.length > 1 || sec.id !== 'general') && (
                        <GlassButton
                          size="sm"
                          onClick={() => onDeleteSection(activeList, sec.id)}
                        >
                          ลบหัวข้อ
                        </GlassButton>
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
                              <GlassButton
                                size="sm"
                                className="w-8 !px-0 shrink-0"
                                aria-label="ลบรายการ"
                                onClick={() => onDeleteTodoItem(item.id)}
                              >
                                <span className="material-symbols-outlined text-[16px]">delete</span>
                              </GlassButton>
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
                  </VelaCard>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
