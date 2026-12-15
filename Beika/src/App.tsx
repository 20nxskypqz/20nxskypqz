import { useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from './firebase';
import { SEASONS, type EpisodeSummary, type EpisodeType } from './data/seasons';

const STORAGE_WATCHED = 'beika_watched_v1';
const STORAGE_THEME = 'beika_theme_v1';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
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
  const [activeEpisode, setActiveEpisode] = useState<EpisodeSummary | null>(null);

  // สลับโหมดสว่าง/มืด
  useEffect(() => {
    localStorage.setItem(STORAGE_THEME, darkMode ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // ฟังสถานะล็อกอิน Firebase และดึงข้อมูลจาก Firestore
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          const ref = doc(db, 'users', currentUser.uid);
          const snap = await getDoc(ref);
          if (snap.exists()) {
            const data = snap.data();
            if (Array.isArray(data.watchedIds)) {
              setWatchedIds(data.watchedIds);
              localStorage.setItem(STORAGE_WATCHED, JSON.stringify(data.watchedIds));
            }
          } else if (watchedIds.length > 0) {
            await setDoc(ref, { watchedIds, updatedAt: Date.now() }, { merge: true });
          }
        } catch (err) {
          console.error('Firestore load error:', err);
        }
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
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const currentSeason = useMemo(
    () => SEASONS.find((s) => s.season === selectedSeason) ?? SEASONS[0],
    [selectedSeason]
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

  const glassCard = darkMode
    ? 'bg-slate-900/55 border-white/10 text-slate-100 shadow-[0_8px_32px_rgba(0,0,0,0.45)]'
    : 'bg-white/65 border-white/70 text-slate-800 shadow-[0_8px_32px_rgba(0,45,114,0.08)]';

  return (
    <div
      className={`min-h-screen flex flex-col relative overflow-x-hidden transition-colors duration-300 ${
        darkMode ? 'bg-[#090d16] text-slate-100' : 'bg-[#eef3f9] text-slate-800'
      }`}
    >
      {/* Ambient Liquid Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
        <div
          className={`absolute -top-24 -left-24 w-96 h-96 rounded-full blur-3xl ${
            darkMode ? 'bg-[#003DA5]/30' : 'bg-[#003DA5]/18'
          }`}
        />
        <div
          className={`absolute top-1/3 -right-24 w-96 h-96 rounded-full blur-3xl ${
            darkMode ? 'bg-[#E60012]/20' : 'bg-[#E60012]/12'
          }`}
        />
      </div>

      {/* Top Glass Header */}
      <header className="sticky top-0 z-40 px-4 pt-3">
        <div
          className={`max-w-6xl mx-auto rounded-2xl border backdrop-blur-xl px-4 py-3 flex items-center justify-between gap-3 ${glassCard}`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#003DA5] to-[#002266] text-white flex items-center justify-center shadow-md relative overflow-hidden">
              <span className="material-symbols-rounded text-xl">search</span>
              <span className="absolute bottom-0 inset-x-0 h-1 bg-[#E60012]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-wide leading-none">Beika</h1>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#E60012] text-white tracking-wider">
                  ARCHIVE
                </span>
              </div>
              <p className="text-xs opacity-65 mt-0.5">Detective Conan Episode Index</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setDarkMode((v) => !v)}
              title="สลับโหมดสี"
              className={`w-10 h-10 rounded-xl border backdrop-blur-md flex items-center justify-center transition hover:scale-105 cursor-pointer ${glassCard}`}
            >
              <span className="material-symbols-rounded text-xl">
                {darkMode ? 'light_mode' : 'dark_mode'}
              </span>
            </button>

            {authLoading ? (
              <div className="h-10 px-4 rounded-xl bg-slate-500/15 animate-pulse w-24" />
            ) : user ? (
              <button
                onClick={handleLogout}
                className={`h-10 px-3 rounded-xl border backdrop-blur-md flex items-center gap-2 text-sm font-medium transition hover:border-[#E60012]/50 cursor-pointer ${glassCard}`}
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName ?? 'User'}
                    className="w-6 h-6 rounded-full object-cover"
                  />
                ) : (
                  <span className="material-symbols-rounded text-lg">account_circle</span>
                )}
                <span className="hidden sm:inline max-w-[120px] truncate">
                  {user.displayName ?? 'บัญชีผู้ใช้'}
                </span>
                <span className="material-symbols-rounded text-base opacity-60">logout</span>
              </button>
            ) : (
              <button
                onClick={handleLogin}
                className="h-10 px-4 rounded-xl bg-[#003DA5] hover:bg-[#002D72] text-white text-sm font-medium flex items-center gap-2 shadow-md transition cursor-pointer"
              >
                <span className="material-symbols-rounded text-lg">login</span>
                <span>เข้าสู่ระบบ</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl w-full mx-auto px-4 py-8 flex-1 space-y-6">
        {/* Hero & Progress Summary */}
        <section className={`rounded-3xl border backdrop-blur-xl p-6 md:p-8 ${glassCard}`}>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-widest uppercase text-[#E60012]">
                <span className="w-2 h-2 rounded-full bg-[#E60012]" />
                <span>Season {currentSeason.season} · {currentSeason.year}</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
                ยอดนักสืบจิ๋วโคนัน — ซีซัน {currentSeason.season}
              </h2>
              <p className="text-sm md:text-base opacity-75 max-w-2xl leading-relaxed">
                {currentSeason.description}
              </p>
            </div>

            <div className="min-w-[220px] space-y-2">
              <div className="flex items-baseline justify-between text-sm">
                <span className="opacity-70">ความคืบหน้าการดู</span>
                <span className="font-bold text-[#003DA5] dark:text-blue-400">
                  {watchedInSeason} / {totalCount} ตอน ({progressPercent}%)
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-500/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#003DA5] to-[#E60012] transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <p className="text-[11px] opacity-60 text-right">
                {user ? 'ซิงก์ข้อมูลกับ Firebase แล้ว' : 'เก็บข้อมูลชั่วคราวในเครื่อง (เข้าสู่ระบบเพื่อซิงก์)'}
              </p>
            </div>
          </div>
        </section>

        {/* Search & Filter Bar */}
        <section className={`rounded-2xl border backdrop-blur-xl p-4 flex flex-col md:flex-row gap-3 ${glassCard}`}>
          <div className="relative flex-1">
            <span className="material-symbols-rounded absolute left-3 top-1/2 -translate-y-1/2 text-lg opacity-50">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาเลขตอน หรือชื่อตอน (ไทย / อังกฤษ)..."
              className={`w-full h-10 pl-10 pr-4 rounded-xl border text-sm outline-none transition ${
                darkMode
                  ? 'bg-slate-800/70 border-white/10 focus:border-blue-400'
                  : 'bg-white/80 border-slate-200 focus:border-[#003DA5]'
              }`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Season Selector */}
            <select
              value={selectedSeason}
              onChange={(e) => setSelectedSeason(Number(e.target.value))}
              className={`h-10 px-3 rounded-xl border text-sm outline-none cursor-pointer ${
                darkMode
                  ? 'bg-slate-800/70 border-white/10'
                  : 'bg-white/80 border-slate-200'
              }`}
            >
              {SEASONS.map((s) => (
                <option key={s.season} value={s.season}>
                  Season {s.season} ({s.year})
                </option>
              ))}
            </select>

            {/* Type Filter */}
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'ALL' | EpisodeType)}
              className={`h-10 px-3 rounded-xl border text-sm outline-none cursor-pointer ${
                darkMode
                  ? 'bg-slate-800/70 border-white/10'
                  : 'bg-white/80 border-slate-200'
              }`}
            >
              <option value="ALL">ทุกประเภท</option>
              <option value="Manga-Adapted">Manga-Adapted</option>
              <option value="TV Original">TV Original</option>
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'ALL' | 'WATCHED' | 'UNWATCHED')
              }
              className={`h-10 px-3 rounded-xl border text-sm outline-none cursor-pointer ${
                darkMode
                  ? 'bg-slate-800/70 border-white/10'
                  : 'bg-white/80 border-slate-200'
              }`}
            >
              <option value="ALL">สถานะทั้งหมด</option>
              <option value="UNWATCHED">ยังไม่ได้ดู</option>
              <option value="WATCHED">ดูแล้ว</option>
            </select>
          </div>
        </section>

        {/* Episode Grid */}
        <section>
          {filteredEpisodes.length === 0 ? (
            <div className={`rounded-3xl border backdrop-blur-xl p-12 text-center ${glassCard}`}>
              <span className="material-symbols-rounded text-4xl opacity-40">search_off</span>
              <p className="mt-2 opacity-70">ไม่พบตอนที่ตรงกับเงื่อนไขการค้นหา</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredEpisodes.map((ep) => {
                const isWatched = watchedIds.includes(ep.id);
                return (
                  <article
                    key={ep.id}
                    onClick={() => setActiveEpisode(ep)}
                    className={`group rounded-2xl border backdrop-blur-xl overflow-hidden transition-all duration-300 hover:-translate-y-1 cursor-pointer flex flex-col ${glassCard}`}
                  >
                    {/* Gradient Cover */}
                    <div
                      className="h-36 p-4 flex flex-col justify-between text-white relative overflow-hidden"
                      style={{ background: ep.gradient }}
                    >
                      <span className="material-symbols-rounded text-8xl opacity-20 absolute -right-2 -bottom-3 transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6 select-none">
                        {ep.icon}
                      </span>

                      <div className="flex items-center justify-between relative z-10">
                        <span className="px-2.5 py-0.5 rounded-lg bg-black/35 backdrop-blur-md text-xs font-bold tracking-wider border border-white/15">
                          EP.{ep.ep}
                        </span>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleWatched(ep.id);
                          }}
                          title={isWatched ? 'ทำเครื่องหมายว่ายังไม่ได้ดู' : 'ทำเครื่องหมายว่าดูแล้ว'}
                          className={`w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md border transition cursor-pointer ${
                            isWatched
                              ? 'bg-emerald-500 border-emerald-300 text-white shadow'
                              : 'bg-black/30 border-white/25 text-white/80 hover:bg-black/50'
                          }`}
                        >
                          <span className="material-symbols-rounded text-lg">
                            {isWatched ? 'check' : 'visibility'}
                          </span>
                        </button>
                      </div>

                      <h3 className="text-lg font-bold leading-snug drop-shadow relative z-10 line-clamp-2">
                        {ep.titleTh}
                      </h3>
                    </div>

                    {/* Card Body */}
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <p className="text-sm opacity-70 truncate font-medium">{ep.titleEn}</p>

                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="opacity-60">{ep.airDate}</span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-medium border ${
                            ep.type === 'TV Original'
                              ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30'
                              : 'bg-[#003DA5]/10 text-[#003DA5] dark:text-blue-300 border-[#003DA5]/25'
                          }`}
                        >
                          {ep.type}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Episode Preview Modal (รอเชื่อมต่อข้อมูลรายตอน) */}
      {activeEpisode && (
        <div
          onClick={() => setActiveEpisode(null)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`max-w-lg w-full rounded-3xl border backdrop-blur-2xl overflow-hidden ${glassCard}`}
          >
            <div
              className="p-6 text-white relative"
              style={{ background: activeEpisode.gradient }}
            >
              <button
                onClick={() => setActiveEpisode(null)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-black/30 hover:bg-black/50 flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-rounded text-lg">close</span>
              </button>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-lg bg-black/35">
                Season {activeEpisode.season} · EP.{activeEpisode.ep}
              </span>
              <h3 className="text-2xl font-bold mt-2">{activeEpisode.titleTh}</h3>
              <p className="text-sm opacity-85 mt-1">{activeEpisode.titleEn}</p>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="opacity-65">วันออกอากาศ : {activeEpisode.airDate}</span>
                <span className="font-semibold text-[#003DA5] dark:text-blue-400">
                  {activeEpisode.type}
                </span>
              </div>

              <p className="text-sm opacity-75 leading-relaxed">
                ส่วนแฟ้มคดี ตัวละคร และรายละเอียดเต็มของตอนนี้พร้อมเชื่อมต่อเข้ากับหน้านี้ในขั้นตอนถัดไป
              </p>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => toggleWatched(activeEpisode.id)}
                  className={`h-10 px-4 rounded-xl text-sm font-medium flex items-center gap-1.5 transition cursor-pointer ${
                    watchedIds.includes(activeEpisode.id)
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#003DA5] text-white hover:bg-[#002D72]'
                  }`}
                >
                  <span className="material-symbols-rounded text-lg">
                    {watchedIds.includes(activeEpisode.id) ? 'check_circle' : 'visibility'}
                  </span>
                  <span>
                    {watchedIds.includes(activeEpisode.id) ? 'ดูตอนนี้แล้ว' : 'บันทึกว่าดูแล้ว'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="px-4 py-8 mt-8">
        <div
          className={`max-w-6xl mx-auto rounded-3xl border backdrop-blur-xl p-6 text-center space-y-3 ${glassCard}`}
        >
          <p className="text-sm md:text-base opacity-80 leading-relaxed max-w-2xl mx-auto">
            “ผมชื่อเอโดงาวะ โคนัน ตัวจริงก็คือคุโด้ ชินอิจิ ที่โดนยาพิษจนกลายเป็นเด็ก
            ถึงจะตัวเล็กแต่สมองยังคงเป็นของยอดนักสืบคนเดิม”
          </p>
          <div className="w-16 h-1 bg-[#E60012] mx-auto rounded-full" />
          <p className="text-xs font-bold tracking-widest uppercase text-[#003DA5] dark:text-blue-400">
            BY : 20nxskypqz
          </p>
          <p className="text-[11px] opacity-55">
            © Gosho Aoyama / Shogakukan / YTV / TMS Entertainment
          </p>
        </div>
      </footer>
    </div>
  );
}
