import { useEffect, useMemo, useState } from 'react';
import { GlassButton, GlassCard, GlassTabs, type GlassTabOption } from '@/components/liquid-glass';
import type { CharacterGroup, EpisodeRecord } from '@/data/seasons';

type DetailTab = 'overview' | 'characters' | 'clues';
type CharacterFilter = 'all' | CharacterGroup;

interface EpisodeDetailViewProps {
  episode: EpisodeRecord;
  isWatched: boolean;
  darkMode: boolean;
  prevEpisode?: EpisodeRecord;
  nextEpisode?: EpisodeRecord;
  onToggleWatched: () => void;
  onBack: () => void;
  onSelectEpisode: (episode: EpisodeRecord) => void;
}

const CHARACTER_GROUP_META: Record<
  CharacterGroup,
  { label: string; icon: string; badgeClass: string; avatarClass: string }
> = {
  main: {
    label: 'ตัวละครหลัก',
    icon: 'person',
    badgeClass:
      'bg-[#003DA5]/12 text-[#003DA5] dark:bg-[#003DA5]/35 dark:text-blue-200 border border-[#003DA5]/25',
    avatarClass: 'bg-[#003DA5] text-white',
  },
  police: {
    label: 'ตำรวจ',
    icon: 'local_police',
    badgeClass:
      'bg-amber-500/15 text-amber-800 dark:bg-amber-500/25 dark:text-amber-200 border border-amber-500/30',
    avatarClass: 'bg-amber-600 text-white',
  },
  case: {
    label: 'ผู้เกี่ยวข้องในคดี',
    icon: 'manage_search',
    badgeClass:
      'bg-slate-500/12 text-slate-700 dark:bg-slate-400/20 dark:text-slate-200 border border-slate-400/25',
    avatarClass: 'bg-slate-700 text-white',
  },
  organization: {
    label: 'องค์กรชุดดำ',
    icon: 'shield_person',
    badgeClass:
      'bg-[#E60012]/12 text-[#E60012] dark:bg-[#E60012]/30 dark:text-red-200 border border-[#E60012]/30',
    avatarClass: 'bg-neutral-900 text-[#E60012] border border-[#E60012]/50',
  },
};

export function EpisodeDetailView({
  episode,
  isWatched,
  darkMode,
  prevEpisode,
  nextEpisode,
  onToggleWatched,
  onBack,
  onSelectEpisode,
}: EpisodeDetailViewProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [characterFilter, setCharacterFilter] = useState<CharacterFilter>('all');
  const [showSpoiler, setShowSpoiler] = useState(false);

  useEffect(() => {
    setActiveTab('overview');
    setCharacterFilter('all');
    setShowSpoiler(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [episode.id]);

  const detail = episode.detail;

  const mainTabs = useMemo<GlassTabOption<DetailTab>[]>(() => {
    const charCount = detail?.characters.length ?? 0;
    const clueCount = detail?.clues.length ?? 0;
    return [
      {
        value: 'overview',
        label: 'เนื้อเรื่องย่อ',
        icon: <span className="material-symbols-outlined text-base">auto_stories</span>,
      },
      {
        value: 'characters',
        label: `ตัวละคร (${charCount})`,
        icon: <span className="material-symbols-outlined text-base">groups</span>,
      },
      {
        value: 'clues',
        label: `เบาะแสและเฉลย (${clueCount})`,
        icon: <span className="material-symbols-outlined text-base">search</span>,
      },
    ];
  }, [detail]);

  const characterFilterOptions = useMemo<GlassTabOption<CharacterFilter>[]>(() => {
    if (!detail) return [];
    const presentGroups = new Set(detail.characters.map((c) => c.group));
    const options: GlassTabOption<CharacterFilter>[] = [
      { value: 'all', label: `ทั้งหมด (${detail.characters.length})` },
    ];
    (['main', 'police', 'case', 'organization'] as CharacterGroup[]).forEach((group) => {
      if (presentGroups.has(group)) {
        const count = detail.characters.filter((c) => c.group === group).length;
        options.push({
          value: group,
          label: `${CHARACTER_GROUP_META[group].label} (${count})`,
        });
      }
    });
    return options;
  }, [detail]);

  const visibleCharacters = useMemo(() => {
    if (!detail) return [];
    if (characterFilter === 'all') return detail.characters;
    return detail.characters.filter((c) => c.group === characterFilter);
  }, [detail, characterFilter]);

  const epBadgeColor = episode.ep === 1 ? 'bg-[#E60012]' : 'bg-[#003DA5]';

  return (
    <>
      <section className="brick-pattern text-white py-10 md:py-14 shadow-2xl relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/50 to-black/70" />
        <span className="material-symbols-outlined text-[180px] md:text-[240px] opacity-10 absolute -right-6 -bottom-10 select-none pointer-events-none">
          {episode.icon}
        </span>

        <div className="max-w-5xl mx-auto px-4 relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
            <GlassButton
              type="button"
              onClick={onBack}
              className="h-10 px-4 rounded-xl text-sm font-semibold text-white flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg">arrow_back</span>
              <span>กลับหน้ารวมตอน</span>
            </GlassButton>

            <GlassButton
              type="button"
              onClick={onToggleWatched}
              className={`h-10 px-4 rounded-xl text-sm font-semibold text-white flex items-center gap-2 cursor-pointer transition-colors ${
                isWatched
                  ? 'bg-emerald-600/90 hover:bg-emerald-600'
                  : 'bg-[#003DA5]/90 hover:bg-[#003DA5]'
              }`}
            >
              <span className="material-symbols-outlined text-lg">
                {isWatched ? 'check_circle' : 'radio_button_unchecked'}
              </span>
              <span>{isWatched ? 'ดูตอนนี้แล้ว' : 'บันทึกว่าดูแล้ว'}</span>
            </GlassButton>
          </div>

          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className={`${epBadgeColor} px-3 py-1 rounded-md text-xs font-extrabold tracking-wider shadow`}>
              EP.{episode.ep}
            </span>
            {detail?.thEp !== undefined && (
              <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-white/15 border border-white/25">
                TH EP.{detail.thEp}
              </span>
            )}
            <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-black/35 border border-white/20">
              Season {episode.season}
            </span>
            <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-black/35 border border-white/20">
              {episode.type}
            </span>
            {detail?.storyArcTag &&
              detail.storyArcTag
                .split(',')
                .map((tag) => tag.trim())
                .filter(Boolean)
                .map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-1 rounded-md text-xs font-bold bg-[#E60012]/85 border border-red-300/40"
                  >
                    {tag}
                  </span>
                ))}
          </div>

          <h1 className="text-3xl md:text-5xl font-extrabold leading-tight drop-shadow-[0_3px_6px_rgba(0,0,0,0.45)]">
            {episode.titleTh}
          </h1>
          <p className="text-blue-100 text-base md:text-lg font-medium mt-2">
            {episode.titleEn}
          </p>
          {detail?.titleJp && (
            <p className="text-white/70 text-xs md:text-sm mt-1">
              {detail.titleJp}
              {detail.titleRomaji ? ` · ${detail.titleRomaji}` : ''}
            </p>
          )}

          <GlassCard className="mt-7 rounded-2xl p-4 md:p-5 text-white">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-left">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-blue-200/80 mb-0.5">
                  วันออกอากาศ
                </p>
                <p className="text-sm font-bold flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-base text-blue-200">
                    calendar_today
                  </span>
                  <span>{episode.airDate}</span>
                </p>
              </div>

              <div>
                <p className="text-[11px] uppercase tracking-wider text-blue-200/80 mb-0.5">
                  แหล่งอ้างอิงมังงะ
                </p>
                <p className="text-sm font-bold flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-base text-blue-200">
                    menu_book
                  </span>
                  <span>{detail?.mangaRef ?? 'ต้นฉบับอนิเมะ'}</span>
                </p>
              </div>

              <div>
                <p className="text-[11px] uppercase tracking-wider text-blue-200/80 mb-0.5">
                  ฉบับรีมาสเตอร์
                </p>
                <p className="text-sm font-bold flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-base text-blue-200">
                    hd
                  </span>
                  <span>{detail?.remasterDate ?? 'ไม่มีข้อมูล'}</span>
                </p>
              </div>

              <div>
                <p className="text-[11px] uppercase tracking-wider text-blue-200/80 mb-0.5">
                  สถานะการรับชม
                </p>
                <p
                  className={`text-sm font-bold flex items-center gap-1.5 ${
                    isWatched ? 'text-emerald-300' : 'text-amber-200'
                  }`}
                >
                  <span className="material-symbols-outlined text-base">
                    {isWatched ? 'verified' : 'schedule'}
                  </span>
                  <span>{isWatched ? 'ดูแล้ว' : 'ยังไม่ได้ดู'}</span>
                </p>
              </div>
            </div>
          </GlassCard>
        </div>
      </section>

      <main className="max-w-5xl w-full mx-auto px-4 py-10 md:py-12 flex-grow">
        {!detail ? (
          <GlassCard className="rounded-2xl p-10 text-center max-w-2xl mx-auto">
            <span className="material-symbols-outlined text-5xl text-[#003DA5] dark:text-blue-400">
              folder_open
            </span>
            <h2 className="text-xl font-bold mt-3">กำลังจัดเตรียมข้อมูลของตอนนี้</h2>
            <p className="text-sm opacity-75 mt-2 thai-text">
              โครงสร้างของตอน EP.{episode.ep} พร้อมเชื่อมต่อเข้ากับเทมเพลตนี้แล้ว เมื่อเพิ่มรายละเอียดในไฟล์ข้อมูลซีซัน เนื้อเรื่องย่อ ตัวละคร และเบาะแสจะแสดงผลที่นี่โดยอัตโนมัติ
            </p>
          </GlassCard>
        ) : (
          <div className="space-y-8">
            <div className="flex justify-start overflow-x-auto pb-1">
              <GlassTabs
                aria-label="หมวดข้อมูลรายละเอียดตอน"
                options={mainTabs}
                value={activeTab}
                onValueChange={setActiveTab}
                size="lg"
                highlightClassName="bg-white dark:bg-[#003DA5]/80 shadow-sm"
              />
            </div>

            {activeTab === 'overview' && (
              <div className="space-y-8">
                <GlassCard className="rounded-2xl p-6 md:p-8">
                  <div className="flex items-center gap-2.5 mb-4">
                    <span className="w-1.5 h-6 rounded-full bg-[#003DA5]" />
                    <h2 className="text-xl font-bold">เนื้อเรื่องย่อ</h2>
                  </div>
                  <p
                    className={`text-base max-w-3xl thai-text ${
                      darkMode ? 'text-slate-200' : 'text-gray-700'
                    }`}
                  >
                    {detail.synopsis}
                  </p>
                </GlassCard>

                {detail.beats.length > 0 && (
                  <section className="space-y-4">
                    <div className="flex items-center justify-between gap-4">
                      <h2 className="text-xl font-bold border-l-4 border-[#003DA5] pl-3.5">
                        ลำดับเหตุการณ์สำคัญ
                      </h2>
                      <span className="text-xs opacity-65">
                        ทั้งหมด {detail.beats.length} ช่วงเหตุการณ์
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {detail.beats.map((beat) => (
                        <GlassCard
                          key={beat.step}
                          className="rounded-2xl p-5 flex flex-col justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-2.5">
                              <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-md text-xs font-extrabold bg-[#003DA5] text-white">
                                ช่วงที่ {String(beat.step).padStart(2, '0')}
                              </span>
                              {beat.location && (
                                <span className="text-xs opacity-70 flex items-center gap-1">
                                  <span className="material-symbols-outlined text-sm">
                                    location_on
                                  </span>
                                  <span>{beat.location}</span>
                                </span>
                              )}
                            </div>
                            <h3 className="text-base font-bold mb-1.5">{beat.title}</h3>
                            <p
                              className={`text-sm thai-text ${
                                darkMode ? 'text-slate-300' : 'text-gray-600'
                              }`}
                            >
                              {beat.summary}
                            </p>
                          </div>
                        </GlassCard>
                      ))}
                    </div>
                  </section>
                )}

                {detail.mainPlotImpact && (
                  <GlassCard className="rounded-2xl p-6 md:p-7 border-l-4 border-[#E60012]">
                    <div className="flex items-start gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-[#E60012]/15 text-[#E60012] dark:text-red-400 flex items-center justify-center shrink-0 mt-0.5">
                        <span className="material-symbols-outlined text-xl">
                          crisis_alert
                        </span>
                      </div>
                      <div className="max-w-3xl">
                        <h3 className="text-base font-extrabold text-[#E60012] dark:text-red-400 mb-1.5">
                          ความสำคัญต่อเนื้อเรื่องหลัก
                        </h3>
                        <p
                          className={`text-sm thai-text ${
                            darkMode ? 'text-slate-200' : 'text-gray-700'
                          }`}
                        >
                          {detail.mainPlotImpact}
                        </p>
                      </div>
                    </div>
                  </GlassCard>
                )}

                {detail.highlights && detail.highlights.length > 0 && (
                  <GlassCard className="rounded-2xl p-6 md:p-7">
                    <div className="flex items-center gap-2.5 mb-4">
                      <span className="material-symbols-outlined text-xl text-[#003DA5] dark:text-blue-400">
                        bookmark
                      </span>
                      <h3 className="text-lg font-bold">จุดน่าจดจำประจำตอน</h3>
                    </div>
                    <ul className="space-y-3">
                      {detail.highlights.map((item, idx) => (
                        <li
                          key={idx}
                          className={`flex items-start gap-3 text-sm thai-text ${
                            darkMode ? 'text-slate-300' : 'text-gray-700'
                          }`}
                        >
                          <span className="material-symbols-outlined text-base text-[#003DA5] dark:text-blue-400 mt-1 shrink-0">
                            chevron_right
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </GlassCard>
                )}
              </div>
            )}

            {activeTab === 'characters' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h2 className="text-xl font-bold border-l-4 border-[#003DA5] pl-3.5">
                    ตัวละครที่ปรากฏในตอน
                  </h2>
                  {characterFilterOptions.length > 1 && (
                    <div className="overflow-x-auto pb-1">
                      <GlassTabs
                        aria-label="กรองกลุ่มตัวละคร"
                        options={characterFilterOptions}
                        value={characterFilter}
                        onValueChange={setCharacterFilter}
                        size="sm"
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {visibleCharacters.map((character) => {
                    const meta = CHARACTER_GROUP_META[character.group];
                    return (
                      <GlassCard key={character.name} className="rounded-2xl p-5">
                        <div className="flex items-start gap-3.5">
                          <div
                            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${meta.avatarClass}`}
                          >
                            <span className="material-symbols-outlined text-xl">
                              {meta.icon}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <h3 className="text-base font-extrabold">
                                {character.name}
                              </h3>
                              {character.isFirstAppearance && (
                                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                                  เปิดตัวครั้งแรก
                                </span>
                              )}
                              {character.isVictim && (
                                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#E60012]/15 text-[#E60012] dark:text-red-300 border border-[#E60012]/25">
                                  ผู้เสียชีวิต
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 mb-2.5">
                              <span
                                className={`text-[11px] font-semibold px-2 py-0.5 rounded ${meta.badgeClass}`}
                              >
                                {meta.label}
                              </span>
                              <span className="text-xs opacity-70">{character.role}</span>
                            </div>

                            <p
                              className={`text-sm thai-text ${
                                darkMode ? 'text-slate-300' : 'text-gray-600'
                              }`}
                            >
                              {character.description}
                            </p>
                          </div>
                        </div>
                      </GlassCard>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'clues' && (
              <div className="space-y-8">
                <section className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <h2 className="text-xl font-bold border-l-4 border-[#003DA5] pl-3.5">
                      เบาะแสและหลักฐานในคดี
                    </h2>
                    <span className="text-xs opacity-65">
                      พบทั้งหมด {detail.clues.length} เบาะแส
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {detail.clues.map((clue, index) => (
                      <GlassCard
                        key={clue.id}
                        className={`rounded-2xl p-5 ${
                          clue.isKeyClue ? 'border-l-4 border-[#003DA5]' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-extrabold tracking-wider px-2 py-0.5 rounded bg-[#003DA5]/12 text-[#003DA5] dark:bg-[#003DA5]/35 dark:text-blue-200">
                              CLUE {String(index + 1).padStart(2, '0')}
                            </span>
                            <span className="text-xs opacity-70">{clue.category}</span>
                          </div>
                          {clue.isKeyClue && (
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#E60012]/12 text-[#E60012] dark:text-red-300">
                              เบาะแสสำคัญ
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-bold mb-1.5">{clue.title}</h3>
                        <p
                          className={`text-sm thai-text ${
                            darkMode ? 'text-slate-300' : 'text-gray-600'
                          }`}
                        >
                          {clue.detail}
                        </p>
                      </GlassCard>
                    ))}
                  </div>
                </section>

                {detail.resolution && (
                  <section className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="text-xl font-bold border-l-4 border-[#E60012] pl-3.5">
                        บทสรุปการไขคดี
                      </h2>
                      <GlassButton
                        type="button"
                        onClick={() => setShowSpoiler((prev) => !prev)}
                        className={`h-9 px-3.5 rounded-xl text-xs md:text-sm font-semibold flex items-center gap-1.5 cursor-pointer ${
                          showSpoiler
                            ? ''
                            : 'bg-[#E60012]/90 hover:bg-[#E60012] text-white'
                        }`}
                      >
                        <span className="material-symbols-outlined text-base">
                          {showSpoiler ? 'visibility_off' : 'visibility'}
                        </span>
                        <span>{showSpoiler ? 'ซ่อนเฉลยคดี' : 'เปิดดูเฉลยคดี'}</span>
                      </GlassButton>
                    </div>

                    {!showSpoiler ? (
                      <GlassCard className="rounded-2xl p-8 text-center">
                        <div className="w-12 h-12 rounded-2xl bg-[#E60012]/12 text-[#E60012] dark:text-red-400 flex items-center justify-center mx-auto mb-3">
                          <span className="material-symbols-outlined text-2xl">
                            lock
                          </span>
                        </div>
                        <h3 className="text-base font-bold">
                          ซ่อนเนื้อหาส่วนเฉลยเพื่อป้องกันสปอยล์
                        </h3>
                        <p className="text-sm opacity-70 mt-1.5 max-w-md mx-auto thai-text">
                          ส่วนนี้เปิดเผยตัวคนร้าย วิธีการก่อเหตุ จุดชี้ขาดของการไขคดี และแรงจูงใจ กดปุ่มด้านล่างหากต้องการเปิดอ่าน
                        </p>
                        <div className="mt-5 flex justify-center">
                          <GlassButton
                            type="button"
                            onClick={() => setShowSpoiler(true)}
                            className="h-10 px-5 rounded-xl bg-[#E60012]/90 hover:bg-[#E60012] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-base">
                              visibility
                            </span>
                            <span>เปิดดูเฉลยคดี</span>
                          </GlassButton>
                        </div>
                      </GlassCard>
                    ) : (
                      <GlassCard className="rounded-2xl p-6 md:p-7 space-y-5 border-l-4 border-[#E60012]">
                        <div className="flex flex-wrap items-center gap-3 pb-4 border-b border-black/10 dark:border-white/10">
                          <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded bg-[#E60012] text-white">
                            คนร้ายตัวจริง
                          </span>
                          <span className="text-lg font-extrabold">
                            {detail.resolution.culprit}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                          <div>
                            <h4 className="text-sm font-bold text-[#003DA5] dark:text-blue-300 flex items-center gap-1.5 mb-1.5">
                              <span className="material-symbols-outlined text-base">
                                precision_manufacturing
                              </span>
                              <span>วิธีการลงมือ</span>
                            </h4>
                            <p
                              className={`text-sm thai-text ${
                                darkMode ? 'text-slate-200' : 'text-gray-700'
                              }`}
                            >
                              {detail.resolution.method}
                            </p>
                          </div>

                          <div>
                            <h4 className="text-sm font-bold text-[#003DA5] dark:text-blue-300 flex items-center gap-1.5 mb-1.5">
                              <span className="material-symbols-outlined text-base">
                                lightbulb
                              </span>
                              <span>จุดชี้ขาดในการไขคดี</span>
                            </h4>
                            <p
                              className={`text-sm thai-text ${
                                darkMode ? 'text-slate-200' : 'text-gray-700'
                              }`}
                            >
                              {detail.resolution.keyDeduction}
                            </p>
                          </div>
                        </div>

                        <div className="pt-4 border-t border-black/10 dark:border-white/10">
                          <h4 className="text-sm font-bold text-[#E60012] dark:text-red-400 flex items-center gap-1.5 mb-1.5">
                            <span className="material-symbols-outlined text-base">
                              psychology
                            </span>
                            <span>แรงจูงใจ</span>
                          </h4>
                          <p
                            className={`text-sm thai-text max-w-3xl ${
                              darkMode ? 'text-slate-200' : 'text-gray-700'
                            }`}
                          >
                            {detail.resolution.motive}
                          </p>
                        </div>
                      </GlassCard>
                    )}
                  </section>
                )}
              </div>
            )}
          </div>
        )}

        <nav
          aria-label="นำทางระหว่างตอน"
          className="mt-12 pt-6 border-t border-black/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-3"
        >
          <GlassButton
            type="button"
            disabled={!prevEpisode}
            onClick={() => prevEpisode && onSelectEpisode(prevEpisode)}
            className="h-10 px-4 rounded-xl text-sm font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-base">arrow_back</span>
            <span>
              {prevEpisode ? `EP.${prevEpisode.ep} ${prevEpisode.titleTh}` : 'ไม่มีตอนก่อนหน้า'}
            </span>
          </GlassButton>

          <GlassButton
            type="button"
            disabled={!nextEpisode}
            onClick={() => nextEpisode && onSelectEpisode(nextEpisode)}
            className="h-10 px-4 rounded-xl text-sm font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <span>
              {nextEpisode ? `EP.${nextEpisode.ep} ${nextEpisode.titleTh}` : 'รอเพิ่มตอนถัดไป'}
            </span>
            <span className="material-symbols-outlined text-base">arrow_forward</span>
          </GlassButton>
        </nav>
      </main>
    </>
  );
}
