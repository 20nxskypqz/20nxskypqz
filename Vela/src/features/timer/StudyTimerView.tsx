import { useState } from 'react';
import { GlassButton, GlassCard } from '@/components/liquid-glass';
import { formatDurationClock, formatDurationThai } from '@/lib/calendar-utils';
import { THAI_MONTHS, formatDateKey, parseDateKey, shiftDateKey } from '@/lib/thai-calendar';
import type { StudyLog, Subject, UserProfile } from '@/types/vela';

export interface TimerState {
  mode: 'stopwatch' | 'countdown';
  subjectId: string;
  running: boolean;
  elapsedSec: number;
  targetSec: number;
}

interface StudyTimerViewProps {
  profile: UserProfile;
  subjects: Subject[];
  studyLogs: StudyLog[];
  timer: TimerState;
  statsPeriod: 'today' | 'week' | 'all';
  onSetMode: (mode: 'stopwatch' | 'countdown') => void;
  onSelectSubject: (subjectId: string) => void;
  onSetCountdownMinutes: (mins: number) => void;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  onSaveSession: () => Promise<void>;
  onChangeStatsPeriod: (period: 'today' | 'week' | 'all') => void;
  onDeleteLog: (id: string) => Promise<void>;
  onOpenSubjectModal: (subject: Subject | null) => void;
}

export function StudyTimerView({
  profile,
  subjects,
  studyLogs,
  timer,
  statsPeriod,
  onSetMode,
  onSelectSubject,
  onSetCountdownMinutes,
  onToggleTimer,
  onResetTimer,
  onSaveSession,
  onChangeStatsPeriod,
  onDeleteLog,
  onOpenSubjectModal
}: StudyTimerViewProps) {
  const [customMinutes, setCustomMinutes] = useState('');
  const todayKey = formatDateKey(new Date());
  const weekStartKey = shiftDateKey(todayKey, -6);

  const displaySec =
    timer.mode === 'countdown'
      ? Math.max(0, timer.targetSec - timer.elapsedSec)
      : timer.elapsedSec;

  const activeSubj = subjects.find((s) => s.id === timer.subjectId);

  const filteredLogs = studyLogs.filter((log) => {
    if (statsPeriod === 'today') return log.dateKey === todayKey;
    if (statsPeriod === 'week') return log.dateKey >= weekStartKey;
    return true;
  });

  const totalSec = filteredLogs.reduce((acc, l) => acc + (Number(l.durationSec) || 0), 0);

  const bySubject = new Map<string, number>();
  for (const log of filteredLogs) {
    const key = log.subjectId || '__general__';
    bySubject.set(key, (bySubject.get(key) || 0) + (Number(log.durationSec) || 0));
  }
  const sortedEntries = [...bySubject.entries()].sort((a, b) => b[1] - a[1]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <section className="lg:col-span-6 p-5 rounded-3xl border border-neutral-200/80 dark:border-white/10 bg-white/60 dark:bg-neutral-900/50 flex flex-col gap-4">
        <div className="grid grid-cols-2 p-1 rounded-full bg-neutral-200/70 dark:bg-white/10">
          <button
            type="button"
            disabled={timer.running}
            onClick={() => onSetMode('stopwatch')}
            className={`py-2 rounded-full text-sm font-semibold transition ${
              timer.mode === 'stopwatch'
                ? 'bg-brand text-white shadow-sm'
                : 'text-neutral-600 dark:text-neutral-300'
            }`}
          >
            จับเวลาเดินหน้า
          </button>
          <button
            type="button"
            disabled={timer.running}
            onClick={() => onSetMode('countdown')}
            className={`py-2 rounded-full text-sm font-semibold transition ${
              timer.mode === 'countdown'
                ? 'bg-brand text-white shadow-sm'
                : 'text-neutral-600 dark:text-neutral-300'
            }`}
          >
            นับเวลาถอยหลัง
          </button>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-neutral-500">เลือกวิชาที่กำลังอ่าน</span>
            <button
              type="button"
              onClick={() => onOpenSubjectModal(null)}
              className="text-xs text-brand font-semibold hover:underline"
            >
              + เพิ่มวิชา
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onSelectSubject('')}
              className={`px-3 py-1 rounded-xl text-xs border transition ${
                !timer.subjectId
                  ? 'bg-brand text-white border-brand font-semibold'
                  : 'border-neutral-300 dark:border-white/15'
              }`}
            >
              ทั่วไป
            </button>
            {subjects.map((s) => {
              const active = timer.subjectId === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onSelectSubject(s.id)}
                  style={active ? { backgroundColor: s.color || '#FF6411' } : undefined}
                  className={`px-3 py-1 rounded-xl text-xs border transition flex items-center gap-1.5 ${
                    active
                      ? 'text-white border-transparent font-semibold'
                      : 'border-neutral-300 dark:border-white/15'
                  }`}
                >
                  {!active && (
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: s.color || '#FF6411' }}
                    />
                  )}
                  <span className="thai-text">{s.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {timer.mode === 'countdown' && !timer.running && timer.elapsedSec === 0 && (
          <div className="flex items-center justify-center gap-2 flex-wrap">
            {[15, 25, 45, 60].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => onSetCountdownMinutes(mins)}
                className={`px-3 py-1 rounded-lg text-xs border ${
                  timer.targetSec === mins * 60
                    ? 'bg-brand text-white border-brand font-semibold'
                    : 'border-neutral-300 dark:border-white/15'
                }`}
              >
                {mins} นาที
              </button>
            ))}
            <input
              type="number"
              min={1}
              max={600}
              value={customMinutes}
              onChange={(e) => {
                setCustomMinutes(e.target.value);
                const v = parseInt(e.target.value, 10);
                if (v > 0) onSetCountdownMinutes(v);
              }}
              placeholder="กำหนดนาที"
              className="w-24 px-2 py-1 rounded-lg border border-neutral-300 dark:border-white/15 bg-white/70 dark:bg-white/5 text-xs text-center"
            />
          </div>
        )}

        <GlassCard className="py-8 text-center">
          <div className="text-xs font-semibold text-brand mb-2">
            {activeSubj ? activeSubj.name : 'ทั่วไป'}
          </div>
          <div className="text-5xl sm:text-6xl font-bold tracking-wider tabular-nums">
            {formatDurationClock(displaySec)}
          </div>
        </GlassCard>

        <div className="grid grid-cols-3 gap-2">
          <GlassButton
            material="tinted"
            className="col-span-2 justify-center bg-brand text-white font-semibold"
            onClick={onToggleTimer}
          >
            <span className="flex items-center justify-center gap-1.5">
              <span className="material-symbols-outlined text-[20px]">
                {timer.running ? 'pause' : 'play_arrow'}
              </span>
              <span>
                {timer.running ? 'พักชั่วคราว' : timer.elapsedSec > 0 ? 'จับเวลาต่อ' : 'เริ่มจับเวลา'}
              </span>
            </span>
          </GlassButton>
          <GlassButton className="justify-center" onClick={onResetTimer}>
            รีเซ็ต
          </GlassButton>
        </div>

        {timer.elapsedSec > 0 && (
          <GlassButton
            material="tinted"
            className="w-full justify-center bg-neutral-900 dark:bg-white text-white dark:text-black font-semibold"
            onClick={onSaveSession}
          >
            <span className="flex items-center justify-center gap-1.5">
              <span className="material-symbols-outlined text-[18px]">save</span>
              <span>บันทึกเวลา ({formatDurationThai(timer.elapsedSec)})</span>
            </span>
          </GlassButton>
        )}
      </section>

      <section className="lg:col-span-6 space-y-4">
        <div className="p-5 rounded-3xl border border-neutral-200/80 dark:border-white/10 bg-white/60 dark:bg-neutral-900/50">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="font-bold text-base">สถิติเวลาอ่านหนังสือ</h3>
            <div className="flex gap-1">
              {(
                [
                  { id: 'today', label: 'วันนี้' },
                  { id: 'week', label: '7 วัน' },
                  { id: 'all', label: 'ทั้งหมด' }
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onChangeStatsPeriod(p.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs border ${
                    statsPeriod === p.id
                      ? 'bg-brand text-white border-brand font-semibold'
                      : 'border-neutral-200 dark:border-white/15'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-neutral-100/80 dark:bg-white/5 mb-4 flex items-center justify-between">
            <span className="text-xs text-neutral-500">เวลารวมในช่วงที่เลือก</span>
            <span className="text-xl font-bold text-brand">{formatDurationThai(totalSec)}</span>
          </div>

          {sortedEntries.length === 0 ? (
            <p className="text-xs text-neutral-400 text-center py-4">ยังไม่มีสถิติในช่วงเวลานี้</p>
          ) : (
            <div className="space-y-3">
              {sortedEntries.map(([sid, sec]) => {
                const sObj = subjects.find((s) => s.id === sid);
                const name = sObj ? sObj.name : 'ทั่วไป';
                const color = sObj ? sObj.color || '#FF6411' : profile.brandColor;
                const pct = totalSec > 0 ? Math.round((sec / totalSec) * 100) : 0;
                return (
                  <div key={sid}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold thai-text">{name}</span>
                      <span className="text-neutral-500">
                        {formatDurationThai(sec)} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-neutral-200/80 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-5 rounded-3xl border border-neutral-200/80 dark:border-white/10 bg-white/60 dark:bg-neutral-900/50">
          <h3 className="font-bold text-base mb-3">บันทึกเวลาล่าสุด</h3>
          {studyLogs.length === 0 ? (
            <p className="text-xs text-neutral-400 text-center py-4">ยังไม่มีบันทึกการอ่านหนังสือ</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {studyLogs.slice(0, 20).map((log) => {
                const sObj = subjects.find((s) => s.id === log.subjectId);
                const dObj = parseDateKey(log.dateKey || todayKey);
                return (
                  <div
                    key={log.id}
                    className="p-2.5 rounded-xl border border-neutral-200/80 dark:border-white/10 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: sObj ? sObj.color : profile.brandColor }}
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold thai-truncate">
                          {sObj ? sObj.name : 'ทั่วไป'}
                        </div>
                        <div className="text-[11px] text-neutral-400">
                          {dObj.getDate()} {THAI_MONTHS[dObj.getMonth()]} •{' '}
                          {log.mode === 'countdown' ? 'นับถอยหลัง' : 'จับเวลา'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-bold text-brand">
                        {formatDurationThai(log.durationSec)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteLog(log.id)}
                        className="text-neutral-400 hover:text-brand flex items-center"
                      >
                        <span className="material-symbols-outlined text-[16px]">delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}