import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { GlassButton, GlassCard } from '@/components/liquid-glass';
import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuTrigger,
} from '@/components/liquid-glass/glass-dropdown-menu';
import {
  GlassSearch,
  type GlassSearchLayer,
} from '@/components/liquid-glass/glass-search';
import { auth, db, googleProvider } from './firebase';
import {
  SEASONS,
  getAdjacentEpisodes,
  getEpisodeById,
  type EpisodeRecord,
  type EpisodeType,
} from './data/seasons';
import { EpisodeDetailView } from './components/EpisodeDetailView';
import { APP_VERSION } from './lib/config';

function readEpisodeIdFromHash(): number | null {
  const match = window.location.hash.match(/^#ep-(\d+)$/);
  if (!match) return null;
  const id = Number(match[1]);
  return getEpisodeById(id) ? id : null;
}

const STORAGE_WATCHED = 'beika_watched_v1';
const STORAGE_THEME = 'beika_theme_v1';

interface DropdownOption {
  value: string;
  label: string;
}

interface FilterDropdownProps {
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
}

function FilterDropdown({ value, options, onChange }: FilterDropdownProps) {
  const selectedLabel = options.find((opt) => opt.value === value)?.label ?? '';

  return (
    <GlassDropdownMenu>
      <GlassDropdownMenuTrigger className="h-10 px-4 text-sm">
        {selectedLabel}
        <span className="material-symbols-outlined text-lg opacity-60">
          expand_more
        </span>
      </GlassDropdownMenuTrigger>
      <GlassDropdownMenuContent>
        {options.map((option) => (
          <GlassDropdownMenuItem
            key={option.value}
            onSelect={() => onChange(option.value)}
          >
            {option.label}
            {option.value === value && (
              <span className="material-symbols-outlined text-base ml-auto">
                check
              </span>
            )}
          </GlassDropdownMenuItem>
        ))}
      </GlassDropdownMenuContent>
    </GlassDropdownMenu>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [authLoading, setAuthLoading] = useState(true);
  const [currentView, setCurrentView] = useState<'home' | 'account'>('home');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem(STORAGE_THEME) === 'dark';
  });
  const [watchedIds, setWatchedIds] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_WATCHED);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [selectedSeason, setSelectedSeason] = useState<number>(1);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | EpisodeType>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'WATCHED' | 'UNWATCHED'>('ALL');
  const [activeEpisodeId, setActiveEpisodeId] = useState<number | null>(() =>
    readEpisodeIdFromHash()
  );

  const activeEpisode = useMemo<EpisodeRecord | null>(
    () => (activeEpisodeId !== null ? getEpisodeById(activeEpisodeId) ?? null : null),
    [activeEpisodeId]
  );

  const adjacentEpisodes = useMemo(
    () => (activeEpisode ? getAdjacentEpisodes(activeEpisode.id) : {}),
    [activeEpisode]
  );

  const openEpisode = (ep: EpisodeRecord) => {
    setCurrentView('home');
    setSelectedSeason(ep.season);
    setActiveEpisodeId(ep.id);
    if (window.location.hash !== `#ep-${ep.id}`) {
      window.history.pushState(null, '', `#ep-${ep.id}`);
    }
  };

  const closeEpisode = () => {
    setActiveEpisodeId(null);
    if (window.location.hash) {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
  };

  useEffect(() => {
    const handleHashChange = () => {
      const id = readEpisodeIdFromHash();
      setActiveEpisodeId(id);
      if (id !== null) {
        const ep = getEpisodeById(id);
        if (ep) setSelectedSeason(ep.season);
        setCurrentView('home');
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_THEME, darkMode ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        let resolvedName = currentUser.displayName ?? 'บัญชีผู้ใช้';
        try {
          const ref = doc(db, 'users', currentUser.uid);
          const snap = await getDoc(ref);
          if (snap.exists()) {
            const data = snap.data();
            if (typeof data.displayName === 'string' && data.displayName.trim()) {
              resolvedName = data.displayName.trim();
            }
            if (Array.isArray(data.watchedIds)) {
              setWatchedIds(data.watchedIds);
              localStorage.setItem(STORAGE_WATCHED, JSON.stringify(data.watchedIds));
            }
          } else if (watchedIds.length > 0) {
            await setDoc(
              ref,
              { watchedIds, displayName: resolvedName, updatedAt: Date.now() },
              { merge: true }
            );
          }
        } catch (err) {
          console.error('Firestore load error:', err);
        }
        setDisplayName(resolvedName);
        setNameInput(resolvedName);
      } else {
        setDisplayName('');
        setNameInput('');
        setCurrentView('home');
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  const saveWatched = async (next: number[]) => {
    setWatchedIds(next);
    localStorage.setItem(STORAGE_WATCHED, JSON.stringify(next));
    if (user) {
      try {
        await setDoc(
          doc(db, 'users', user.uid),
          { watchedIds: next, updatedAt: Date.now() },
          { merge: true }
        );
      } catch (err) {
        console.error('Firestore save error:', err);
      }
    }
  };

  const toggleWatched = (id: number) => {
    const next = watchedIds.includes(id)
      ? watchedIds.filter((item) => item !== id)
      : [...watchedIds, id];
    void saveWatched(next);
  };

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Login error:', err);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setCurrentView('home');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const handleSaveName = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    setSavingName(true);
    setSaveMessage('');
    try {
      await updateProfile(user, { displayName: trimmed });
      await setDoc(
        doc(db, 'users', user.uid),
        { displayName: trimmed, updatedAt: Date.now() },
        { merge: true }
      );
      setDisplayName(trimmed);
      setSaveMessage('บันทึกชื่อผู้ใช้เรียบร้อยแล้ว');
    } catch (err) {
      console.error('Update profile error:', err);
      setSaveMessage('ไม่สามารถบันทึกชื่อผู้ใช้ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSavingName(false);
    }
  };

  const currentSeason = useMemo(
    () => SEASONS.find((s) => s.season === selectedSeason) ?? SEASONS[0],
    [selectedSeason]
  );

  const searchLayers = useMemo<GlassSearchLayer[]>(
    () => [
      {
        value: 'episodes',
        label: 'ตอน',
        icon: <span className="material-symbols-outlined text-base">movie</span>,
        items: currentSeason.episodes.map((ep) => ({
          value: String(ep.id),
          label: `EP.${ep.ep} ${ep.titleTh}`,
          description: ep.titleEn,
          keywords: [String(ep.ep), `ep.${ep.ep}`, ep.titleEn, ep.type],
        })),
      },
      {
        value: 'seasons',
        label: 'ซีซัน',
        icon: <span className="material-symbols-outlined text-base">folder</span>,
        items: SEASONS.map((s) => ({
          value: String(s.season),
          label: `Season ${s.season}`,
          description: s.year,
          keywords: [String(s.season), s.year],
        })),
      },
    ],
    [currentSeason]
  );

  const filteredEpisodes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return currentSeason.episodes.filter((ep) => {
      const matchQuery =
        !q ||
        ep.titleTh.toLowerCase().includes(q) ||
        ep.titleEn.toLowerCase().includes(q) ||
        `ep.${ep.ep}`.includes(q) ||
        String(ep.ep) === q;
      const matchType = typeFilter === 'ALL' || ep.type === typeFilter;
      const isWatched = watchedIds.includes(ep.id);
      const matchStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'WATCHED' && isWatched) ||
        (statusFilter === 'UNWATCHED' && !isWatched);
      return matchQuery && matchType && matchStatus;
    });
  }, [currentSeason, search, typeFilter, statusFilter, watchedIds]);

  const totalCount = currentSeason.episodes.length;
  const watchedInSeason = currentSeason.episodes.filter((e) =>
    watchedIds.includes(e.id)
  ).length;
  const progressPercent = totalCount > 0 ? Math.round((watchedInSeason / totalCount) * 100) : 0;

  const seasonOptions: DropdownOption[] = SEASONS.map((s) => ({
    value: String(s.season),
    label: `Season ${s.season} (${s.year})`,
  }));

  const typeOptions: DropdownOption[] = [
    { value: 'ALL', label: 'ทุกประเภท' },
    { value: 'Manga-Adapted', label: 'Manga-Adapted' },
    { value: 'TV Original', label: 'TV Original' },
  ];

  const statusOptions: DropdownOption[] = [
    { value: 'ALL', label: 'สถานะทั้งหมด' },
    { value: 'UNWATCHED', label: 'ยังไม่ได้ดู' },
    { value: 'WATCHED', label: 'ดูแล้ว' },
  ];

  if (authLoading) {
    return (
      <div
        className={`fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center antialiased transition-colors duration-300 ${
          darkMode ? 'dotted-bg-dark text-slate-100' : 'dotted-bg-light text-gray-800'
        }`}
      >
        <img
          src="./logo.svg"
          alt="Beika"
          className="w-24 h-24 sm:w-28 sm:h-28 mb-5 object-contain drop-shadow-xl"
        />
        <p className="text-xl sm:text-2xl font-bold tracking-tight">กำลังโหลด Beika...</p>
        <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">{APP_VERSION}</p>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen flex flex-col antialiased transition-colors duration-300 ${
        darkMode ? 'dotted-bg-dark text-slate-100' : 'dotted-bg-light text-gray-800'
      }`}
    >
      <header className="bg-[#003DA5]/95 text-white shadow-xl relative z-40 border-b-4 border-[#E60012]">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setCurrentView('home');
              closeEpisode();
            }}
            className="flex items-center space-x-3 cursor-pointer"
          >
            <img
              src="./logo.svg"
              alt="Beika Logo"
              className="w-10 h-10 object-contain drop-shadow-md"
            />
            <h1 className="text-xl md:text-2xl font-extrabold tracking-wider leading-none">
              BEIKA
            </h1>
          </button>

          <div className="flex items-center gap-2">
            <GlassButton
              type="button"
              onClick={() => setDarkMode((v) => !v)}
              title="สลับโหมดสี"
              className="w-9 h-9 p-0 rounded-xl flex items-center justify-center text-white cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg">
                {darkMode ? 'light_mode' : 'dark_mode'}
              </span>
            </GlassButton>

            {authLoading ? (
              <div className="h-9 w-24 rounded-xl bg-white/15 animate-pulse" />
            ) : user ? (
              <GlassButton
                type="button"
                onClick={() => {
                  setSaveMessage('');
                  setNameInput(displayName);
                  setCurrentView((prev) => (prev === 'account' ? 'home' : 'account'));
                }}
                className="h-9 px-3 rounded-xl flex items-center gap-2 text-xs md:text-sm font-medium text-white cursor-pointer"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={displayName}
                    className="w-5 h-5 rounded-md object-cover border border-white/40"
                  />
                ) : (
                  <span className="material-symbols-outlined text-base">account_circle</span>
                )}
                <span className="hidden sm:inline max-w-[120px] truncate">
                  {displayName || 'บัญชีผู้ใช้'}
                </span>
                <span className="material-symbols-outlined text-sm opacity-80">settings</span>
              </GlassButton>
            ) : (
              <GlassButton
                type="button"
                onClick={handleLogin}
                className="h-9 px-3.5 rounded-xl bg-[#E60012]/90 hover:bg-[#E60012] text-white text-xs md:text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-base">login</span>
                <span>เข้าสู่ระบบ</span>
              </GlassButton>
            )}
          </div>
        </div>
      </header>

      {currentView === 'account' && user ? (
        <main className="max-w-2xl w-full mx-auto px-4 py-12 flex-grow">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2
                className={`text-2xl font-bold border-l-4 pl-4 border-[#003DA5] ${
                  darkMode ? 'text-white' : 'text-gray-800'
                }`}
              >
                ตั้งค่าและบัญชีผู้ใช้
              </h2>
              <p className="text-xs opacity-60 pl-5 mt-1">{APP_VERSION}</p>
            </div>
            <GlassButton
              type="button"
              onClick={() => setCurrentView('home')}
              className="h-9 px-3.5 rounded-xl text-sm font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-base">arrow_back</span>
              <span>กลับหน้าหลัก</span>
            </GlassButton>
          </div>

          <div className="space-y-6">
            <GlassCard className="rounded-2xl p-6">
              <div className="flex items-center gap-4 pb-6 border-b border-black/10 dark:border-white/10">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={displayName}
                    className="w-16 h-16 rounded-2xl object-cover border-2 border-[#003DA5]/40 shadow-md"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-[#003DA5] text-white flex items-center justify-center">
                    <span className="material-symbols-outlined text-4xl">account_circle</span>
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="text-xl font-bold truncate">{displayName || 'บัญชีผู้ใช้'}</h3>
                  <p className="text-sm opacity-70 truncate">{user.email}</p>
                </div>
              </div>

              <form onSubmit={handleSaveName} className="pt-6 space-y-4">
                <div>
                  <label className="block text-sm font-semibold mb-2">
                    เปลี่ยนชื่อผู้ใช้
                  </label>
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="กรอกชื่อผู้ใช้ที่ต้องการ..."
                    className={`w-full h-11 px-4 rounded-xl border text-sm outline-none transition ${
                      darkMode
                        ? 'bg-slate-900/55 border-white/15 text-white focus:border-[#003DA5]'
                        : 'bg-white/75 border-gray-200 text-gray-800 focus:border-[#003DA5]'
                    }`}
                  />
                </div>

                {saveMessage && (
                  <p className="text-sm font-medium text-[#003DA5] dark:text-blue-300">
                    {saveMessage}
                  </p>
                )}

                <div className="flex justify-end">
                  <GlassButton
                    type="submit"
                    disabled={savingName || !nameInput.trim()}
                    className="h-10 px-5 rounded-xl bg-[#003DA5] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-base">save</span>
                    <span>{savingName ? 'กำลังบันทึก...' : 'บันทึกชื่อผู้ใช้'}</span>
                  </GlassButton>
                </div>
              </form>
            </GlassCard>

            <GlassCard className="rounded-2xl p-6 space-y-4">
              <h3 className="text-lg font-bold">การตั้งค่าการแสดงผล</h3>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold">โหมดการแสดงผล</p>
                  <p className="text-xs opacity-70">
                    {darkMode ? 'กำลังใช้งานโหมดมืด' : 'กำลังใช้งานโหมดสว่าง'}
                  </p>
                </div>
                <GlassButton
                  type="button"
                  onClick={() => setDarkMode((v) => !v)}
                  className="h-10 px-4 rounded-xl text-sm font-medium flex items-center gap-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-base">
                    {darkMode ? 'light_mode' : 'dark_mode'}
                  </span>
                  <span>{darkMode ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด'}</span>
                </GlassButton>
              </div>
            </GlassCard>

            <GlassCard className="rounded-2xl p-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-[#E60012]">ออกจากระบบ</p>
                <p className="text-xs opacity-70">
                  ลงชื่อออกจากบัญชีปัจจุบันบนอุปกรณ์นี้
                </p>
              </div>
              <GlassButton
                type="button"
                onClick={handleLogout}
                className="h-10 px-4 rounded-xl bg-[#E60012] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-base">logout</span>
                <span>ออกจากระบบ</span>
              </GlassButton>
            </GlassCard>
          </div>
        </main>
      ) : activeEpisode ? (
        <EpisodeDetailView
          episode={activeEpisode}
          isWatched={watchedIds.includes(activeEpisode.id)}
          darkMode={darkMode}
          prevEpisode={adjacentEpisodes.prev}
          nextEpisode={adjacentEpisodes.next}
          onToggleWatched={() => toggleWatched(activeEpisode.id)}
          onBack={closeEpisode}
          onSelectEpisode={openEpisode}
        />
      ) : (
        <>
          <section className="brick-pattern text-white py-14 md:py-20 shadow-2xl relative overflow-hidden flex flex-col items-center justify-center">
            <div className="absolute inset-0 bg-gradient-to-b from-black/30 to-black/60" />
            <div className="max-w-4xl mx-auto px-4 relative z-10 text-center w-full">
              <span className="inline-block px-4 py-1.5 bg-[#E60012] text-white text-[10px] font-black rounded-full mb-5 shadow-xl tracking-widest border border-red-400">
                DETECTIVE CONAN
              </span>

              <h1 className="text-5xl md:text-7xl font-bold mb-3 drop-shadow-[0_4px_4px_rgba(0,0,0,0.5)] tracking-tight">
                Season {currentSeason.season}
              </h1>

              <div className="flex items-center justify-center space-x-2 text-blue-100 text-lg md:text-xl font-light tracking-wide mb-2">
                <span className="w-8 h-[1px] bg-blue-300 opacity-50" />
                <span>{currentSeason.year}</span>
                <span className="w-8 h-[1px] bg-blue-300 opacity-50" />
              </div>

              <p className="text-gray-200 text-sm md:text-base max-w-lg mx-auto mt-3 leading-relaxed opacity-90">
                {currentSeason.description}
              </p>

              <GlassCard className="max-w-md mx-auto mt-8 rounded-2xl px-5 py-4 text-left text-white">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-blue-100 font-medium">ความคืบหน้าการดู</span>
                  <span className="font-bold text-yellow-300">
                    {watchedInSeason} / {totalCount} ตอน ({progressPercent}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-black/40 overflow-hidden p-[1px]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#003DA5] via-white to-[#E60012] transition-all duration-500"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </GlassCard>
            </div>
          </section>

          <main className="max-w-6xl w-full mx-auto px-4 py-12 md:py-16 flex-grow">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <h2
                className={`text-2xl font-bold border-l-4 pl-4 border-[#003DA5] ${
                  darkMode ? 'text-white' : 'text-gray-800'
                }`}
              >
                Episodes List
              </h2>
              <span className="text-xs opacity-65">
                แสดง {filteredEpisodes.length} จาก {totalCount} ตอน
              </span>
            </div>

            <div className="mb-8 flex flex-col md:flex-row md:items-center gap-3 relative z-30">
              <div className="flex-1 min-w-0">
                <GlassSearch
                  label="ค้นหาตอน"
                  placeholder="ค้นหาเลขตอน หรือชื่อตอน (ไทย / อังกฤษ)..."
                  layers={searchLayers}
                  empty="ไม่พบตอนที่ตรงกับการค้นหา"
                  className="w-full"
                  onQueryChange={setSearch}
                  onAction={(item, layer) => {
                    if (layer.value === 'episodes') {
                      const found = currentSeason.episodes.find(
                        (ep) => ep.id === Number(item.value)
                      );
                      if (found) openEpisode(found);
                    } else if (layer.value === 'seasons') {
                      setSelectedSeason(Number(item.value));
                    }
                  }}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <FilterDropdown
                  value={String(selectedSeason)}
                  options={seasonOptions}
                  onChange={(val) => setSelectedSeason(Number(val))}
                />
                <FilterDropdown
                  value={typeFilter}
                  options={typeOptions}
                  onChange={(val) => setTypeFilter(val as 'ALL' | EpisodeType)}
                />
                <FilterDropdown
                  value={statusFilter}
                  options={statusOptions}
                  onChange={(val) => setStatusFilter(val as 'ALL' | 'WATCHED' | 'UNWATCHED')}
                />
              </div>
            </div>

            {filteredEpisodes.length === 0 ? (
              <GlassCard className="rounded-2xl p-12 text-center">
                <span className="material-symbols-outlined text-4xl opacity-40">search_off</span>
                <p className="mt-2 opacity-70">ไม่พบตอนที่ตรงกับเงื่อนไขการค้นหา</p>
              </GlassCard>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {filteredEpisodes.map((ep) => {
                  const isWatched = watchedIds.includes(ep.id);
                  const badgeColor = ep.ep === 1 ? 'bg-[#E60012]' : 'bg-[#003DA5]';

                  return (
                    <GlassCard
                      key={ep.id}
                      onClick={() => openEpisode(ep)}
                      className="episode-card-classic rounded-2xl overflow-hidden cursor-pointer flex flex-col p-0"
                    >
                      <div
                        className="h-40 flex items-center justify-center text-white relative overflow-hidden"
                        style={{ background: ep.gradient }}
                      >
                        <span className="material-symbols-outlined text-8xl opacity-20 absolute right-2 bottom-[-10px] art-icon select-none">
                          {ep.icon}
                        </span>

                        <div
                          className={`absolute top-3 right-3 z-20 px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 backdrop-blur-md border ${
                            isWatched
                              ? 'bg-emerald-500/85 border-emerald-200/70 text-white shadow-sm'
                              : 'bg-black/30 border-white/25 text-white/85'
                          }`}
                        >
                          <span className="material-symbols-outlined text-sm">
                            {isWatched ? 'check_circle' : 'radio_button_unchecked'}
                          </span>
                          <span>{isWatched ? 'ดูแล้ว' : 'ยังไม่ได้ดู'}</span>
                        </div>

                        <div className="z-10 text-center px-4">
                          <span
                            className={`${badgeColor} px-2.5 py-1 rounded text-xs font-bold mb-2 inline-block shadow-sm`}
                          >
                            EP.{ep.ep}
                          </span>
                          <h3 className="text-xl font-bold drop-shadow-md leading-snug">
                            {ep.titleTh}
                          </h3>
                        </div>
                      </div>

                      <div className="p-5 flex-1 flex flex-col justify-between">
                        <p
                          className={`text-sm mb-3 font-medium truncate ${
                            darkMode ? 'text-slate-300' : 'text-gray-500'
                          }`}
                        >
                          {ep.titleEn}
                        </p>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs ${
                              darkMode ? 'text-slate-400' : 'text-gray-400'
                            }`}
                          >
                            {ep.airDate}
                          </span>
                          <div className="flex flex-wrap gap-2 text-[10px] font-medium">
                            {ep.type === 'TV Original' ? (
                              <span className="bg-yellow-100/90 text-yellow-800 px-2.5 py-1 rounded border border-yellow-200">
                                TV Original
                              </span>
                            ) : (
                              <span className="bg-[#003DA5]/10 text-[#003DA5] dark:bg-[#003DA5]/30 dark:text-blue-200 px-2.5 py-1 rounded border border-[#003DA5]/25">
                                Manga-Adapted
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </GlassCard>
                  );
                })}
              </div>
            )}
          </main>
        </>
      )}

      <footer className="brick-pattern text-white py-16 mt-auto border-t-8 border-white shadow-2xl relative">
        <div className="absolute inset-0 bg-black/40" />
        <div className="max-w-4xl mx-auto px-4 text-center relative z-10">
          <img
            src="./logo.svg"
            alt="Beika Logo"
            className="w-14 h-14 mx-auto mb-8 object-contain drop-shadow-xl transform hover:scale-110 transition-transform cursor-pointer"
          />

          <div className="space-y-8 mb-10 max-w-2xl mx-auto flex flex-col items-center">
            <p className="conan-quote text-lg md:text-xl font-medium leading-relaxed tracking-wide text-gray-100 drop-shadow-md">
              ผมชื่อเอโดงาวะ โคนัน ตัวจริงก็คือคุโด้ ชินอิจิ ที่โดนยาพิษจนกลายเป็นเด็ก
              <br className="hidden md:block" /> ถึงจะตัวเล็กแต่สมองยังคงเป็นของยอดนักสืบคนเดิม
            </p>
            <p className="conan-quote text-lg md:text-xl font-medium leading-relaxed tracking-wide text-gray-100 drop-shadow-md">
              กาลเวลายิ่งผ่านไป คดีปริศนาที่ท้าทายก็ยิ่งเพิ่มขึ้นทุกที
            </p>
          </div>

          <div className="w-24 h-1 bg-[#E60012] mx-auto mb-8 rounded-full shadow-md" />

          <p className="text-yellow-400 text-sm font-bold tracking-widest uppercase mb-2 drop-shadow-md">
            BY : 20nxskypqz
          </p>
          <p className="text-gray-300 text-xs opacity-80 mb-3">
            {APP_VERSION}
          </p>
          <p className="text-gray-400 text-xs opacity-70">
            © Gosho Aoyama / Shogakukan / YTV / TMS Entertainment
          </p>
        </div>
      </footer>
    </div>
  );
}
