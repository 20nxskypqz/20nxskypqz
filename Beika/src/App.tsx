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

  useEffect(() => {
    localStorage.setItem(STORAGE_THEME, darkMode ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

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

  const glassSurface = darkMode ? 'liquid-glass-dark' : 'liquid-glass-light';

  return (
    <div
      className={`min-h-screen flex flex-col antialiased transition-colors duration-300 ${
        darkMode ? 'dotted-bg-dark text-slate-100' : 'dotted-bg-light text-gray-800'
      }`}
    >
      <header className="bg-[#002D72]/95 text-white shadow-xl sticky top-0 z-50 border-b-4 border-[#E60012] backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="bg-white p-1.5 rounded-full shadow-lg border-2 border-blue-200">
              <div className="bowtie-icon w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg md:text-xl font-extrabold tracking-wider leading-none">
                  BEIKA
                </h1>
                <span className="text-[10px] bg-[#E60012] px-2 py-0.5 rounded-full font-bold tracking-widest">
                  CONAN
                </span>
              </div>
              <span className="text-[10px] text-blue-200 tracking-[0.2em] font-light block mt-0.5">
                DETECTIVE CONAN ARCHIVE
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDarkMode((v) => !v)}
              title="สลับโหมดสี"
              className="w-9 h-9 rounded-xl liquid-glass-dark-pill flex items-center justify-center text-white hover:bg-white/20 transition cursor-pointer"
            >
              <span className="material-symbols-rounded text-lg">
                {darkMode ? 'light_mode' : 'dark_mode'}
              </span>
            </button>

            {authLoading ? (
              <div className="h-9 w-24 rounded-xl bg-white/15 animate-pulse" />
            ) : user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="h-9 px-3 rounded-xl liquid-glass-dark-pill flex items-center gap-2 text-xs md:text-sm font-medium text-white hover:bg-white/20 transition cursor-pointer"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName ?? 'User'}
                    className="w-5 h-5 rounded-full object-cover border border-white/40"
                  />
                ) : (
                  <span className="material-symbols-rounded text-base">account_circle</span>
                )}
                <span className="hidden sm:inline max-w-[110px] truncate">
                  {user.displayName ?? 'บัญชีผู้ใช้'}
                </span>
                <span className="material-symbols-rounded text-sm opacity-75">logout</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleLogin}
                className="h-9 px-3.5 rounded-xl bg-[#E60012] hover:bg-red-700 text-white text-xs md:text-sm font-semibold flex items-center gap-1.5 shadow-md border border-red-400/50 transition cursor-pointer"
              >
                <span className="material-symbols-rounded text-base">login</span>
                <span>เข้าสู่ระบบ</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <section className="brick-pattern text-white py-14 md:py-20 shadow-2xl relative overflow-hidden flex flex-col items-center justify-center">
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 to-black/60" />
        <div className="max-w-4xl mx-auto px-4 relative z-10 text-center w-full">
          <span className="inline-block px-4 py-1.5 bg-[#E60012] text-white text-[10px] font-black rounded-full mb-5 shadow-xl tracking-widest border border-red-400">
            UNOFFICIAL ARCHIVE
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

          <div className="max-w-md mx-auto mt-8 rounded-2xl liquid-glass-dark-pill px-5 py-3.5 text-left">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-blue-100 font-medium">ความคืบหน้าการดู</span>
              <span className="font-bold text-yellow-300">
                {watchedInSeason} / {totalCount} ตอน ({progressPercent}%)
              </span>
            </div>
            <div className="h-2 rounded-full bg-black/40 overflow-hidden p-[1px]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#3b82f6] via-white to-[#E60012] transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <p className="text-[10px] text-gray-300/80 mt-1.5 text-right">
              {user ? 'ซิงก์ข้อมูลกับ Firebase แล้ว' : 'บันทึกในเครื่อง (เข้าสู่ระบบเพื่อซิงก์ข้ามเครื่อง)'}
            </p>
          </div>
        </div>
      </section>

      <main className="max-w-6xl w-full mx-auto px-4 py-12 md:py-16 flex-grow">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <h2
            className={`text-2xl font-bold border-l-4 pl-4 ${
              darkMode
                ? 'text-white border-blue-400'
                : 'text-gray-800 border-[#002D72]'
            }`}
          >
            Episodes List
          </h2>
          <span className="text-xs opacity-65">
            แสดง {filteredEpisodes.length} จาก {totalCount} ตอน
          </span>
        </div>

        <div className={`rounded-2xl p-3.5 mb-8 flex flex-col md:flex-row gap-3 ${glassSurface}`}>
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
                  ? 'bg-slate-900/60 border-white/10 text-white focus:border-blue-400'
                  : 'bg-white/75 border-white text-gray-800 focus:border-[#002D72]'
              }`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedSeason}
              onChange={(e) => setSelectedSeason(Number(e.target.value))}
              className={`h-10 px-3 rounded-xl border text-sm outline-none cursor-pointer ${
                darkMode
                  ? 'bg-slate-900/60 border-white/10 text-white'
                  : 'bg-white/75 border-white text-gray-800'
              }`}
            >
              {SEASONS.map((s) => (
                <option key={s.season} value={s.season}>
                  Season {s.season} ({s.year})
                </option>
              ))}
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'ALL' | EpisodeType)}
              className={`h-10 px-3 rounded-xl border text-sm outline-none cursor-pointer ${
                darkMode
                  ? 'bg-slate-900/60 border-white/10 text-white'
                  : 'bg-white/75 border-white text-gray-800'
              }`}
            >
              <option value="ALL">ทุกประเภท</option>
              <option value="Manga-Adapted">Manga-Adapted</option>
              <option value="TV Original">TV Original</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'ALL' | 'WATCHED' | 'UNWATCHED')
              }
              className={`h-10 px-3 rounded-xl border text-sm outline-none cursor-pointer ${
                darkMode
                  ? 'bg-slate-900/60 border-white/10 text-white'
                  : 'bg-white/75 border-white text-gray-800'
              }`}
            >
              <option value="ALL">สถานะทั้งหมด</option>
              <option value="UNWATCHED">ยังไม่ได้ดู</option>
              <option value="WATCHED">ดูแล้ว</option>
            </select>
          </div>
        </div>

        {filteredEpisodes.length === 0 ? (
          <div className={`rounded-2xl p-12 text-center ${glassSurface}`}>
            <span className="material-symbols-rounded text-4xl opacity-40">search_off</span>
            <p className="mt-2 opacity-70">ไม่พบตอนที่ตรงกับเงื่อนไขการค้นหา</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredEpisodes.map((ep) => {
              const isWatched = watchedIds.includes(ep.id);
              const badgeColor =
                ep.ep === 1
                  ? 'bg-[#E60012]'
                  : ep.ep === 2
                    ? 'bg-[#002D72]'
                    : 'bg-black/25 backdrop-blur-md border border-white/20';

              return (
                <article
                  key={ep.id}
                  onClick={() => setActiveEpisode(ep)}
                  className={`episode-card-classic rounded-2xl overflow-hidden cursor-pointer flex flex-col ${glassSurface}`}
                >
                  <div
                    className="h-40 flex items-center justify-center text-white relative overflow-hidden"
                    style={{ background: ep.gradient }}
                  >
                    <span className="material-symbols-rounded text-8xl opacity-20 absolute right-2 bottom-[-10px] art-icon select-none">
                      {ep.icon}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleWatched(ep.id);
                      }}
                      title={isWatched ? 'ทำเครื่องหมายว่ายังไม่ได้ดู' : 'ทำเครื่องหมายว่าดูแล้ว'}
                      className={`absolute top-3 right-3 z-20 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md border transition cursor-pointer ${
                        isWatched
                          ? 'bg-emerald-500 border-emerald-200 text-white shadow-md'
                          : 'bg-black/25 border-white/25 text-white/80 hover:bg-black/45'
                      }`}
                    >
                      <span className="material-symbols-rounded text-base">
                        {isWatched ? 'check' : 'visibility'}
                      </span>
                    </button>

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
                          <span className="bg-blue-50/90 text-blue-800 px-2.5 py-1 rounded border border-blue-200">
                            Manga-Adapted
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {activeEpisode && (
        <div
          onClick={() => setActiveEpisode(null)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`max-w-lg w-full rounded-2xl overflow-hidden ${glassSurface}`}
          >
            <div
              className="p-6 text-white relative"
              style={{ background: activeEpisode.gradient }}
            >
              <button
                type="button"
                onClick={() => setActiveEpisode(null)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-black/30 hover:bg-black/50 flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-rounded text-lg">close</span>
              </button>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded bg-black/35">
                Season {activeEpisode.season} · EP.{activeEpisode.ep}
              </span>
              <h3 className="text-2xl font-bold mt-2 drop-shadow">{activeEpisode.titleTh}</h3>
              <p className="text-sm opacity-90 mt-1">{activeEpisode.titleEn}</p>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="opacity-70">วันออกอากาศ : {activeEpisode.airDate}</span>
                <span className="font-bold text-[#002D72] dark:text-blue-400">
                  {activeEpisode.type}
                </span>
              </div>

              <p className="text-sm opacity-80 leading-relaxed">
                ส่วนรายละเอียดคดี ตัวละคร และข้อมูลเต็มของตอนนี้พร้อมเชื่อมต่อเข้ากับหน้านี้ในขั้นตอนถัดไป
              </p>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => toggleWatched(activeEpisode.id)}
                  className={`h-10 px-4 rounded-xl text-sm font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                    watchedIds.includes(activeEpisode.id)
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#002D72] text-white hover:bg-blue-900'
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

      <footer className="brick-pattern text-white py-16 mt-auto border-t-8 border-white shadow-2xl relative">
        <div className="absolute inset-0 bg-black/40" />
        <div className="max-w-4xl mx-auto px-4 text-center relative z-10">
          <div className="bg-white p-3 rounded-full w-14 h-14 flex items-center justify-center mx-auto mb-8 shadow-xl transform hover:scale-110 transition-transform cursor-pointer border-2 border-gray-100">
            <div className="bowtie-icon w-9 h-9" />
          </div>

          <div className="space-y-6 mb-10 max-w-2xl mx-auto">
            <p className="text-lg md:text-xl font-medium leading-relaxed tracking-wide text-gray-100 drop-shadow-md">
              "ผมชื่อเอโดงาวะ โคนัน ตัวจริงก็คือคุโด้ ชินอิจิ ที่โดนยาพิษจนกลายเป็นเด็ก
              <br className="hidden md:block" /> ถึงจะตัวเล็กแต่สมองยังคงเป็นของยอดนักสืบคนเดิม"
            </p>
            <p className="text-lg md:text-xl font-medium leading-relaxed tracking-wide text-gray-100 mt-4 drop-shadow-md">
              "กาลเวลายิ่งผ่านไป คดีปริศนาที่ท้าทายก็ยิ่งเพิ่มขึ้นทุกที"
            </p>
          </div>

          <div className="w-24 h-1 bg-[#E60012] mx-auto mb-8 rounded-full shadow-md" />

          <p className="text-yellow-400 text-sm font-bold tracking-widest uppercase mb-4 drop-shadow-md">
            BY : 20nxskypqz
          </p>
          <p className="text-gray-400 text-xs opacity-70">
            © Gosho Aoyama / Shogakukan / YTV / TMS Entertainment
          </p>
        </div>
      </footer>
    </div>
  );
}
