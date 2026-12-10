import { useState, type FormEvent } from 'react';
import { GlassButton } from '@/components/liquid-glass';
import { APP_VERSION } from '@/lib/config';
import { loginWithEmail, loginWithGoogle, registerWithEmail } from '@/lib/firebase';

function mapAuthError(code?: string): string {
  const errors: Record<string, string> = {
    'auth/invalid-credential': 'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
    'auth/email-already-in-use': 'อีเมลนี้ถูกใช้งานแล้ว',
    'auth/weak-password': 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร',
    'auth/invalid-email': 'รูปแบบอีเมลไม่ถูกต้อง',
    'auth/operation-not-allowed': 'ยังไม่ได้เปิดใช้งาน Email/Password ใน Firebase',
    'auth/popup-closed-by-user': 'ยกเลิกการเข้าสู่ระบบด้วย Google'
  };
  return (code && errors[code]) || 'ไม่สามารถดำเนินการได้ กรุณาลองใหม่';
}

export function LoginScreen() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email.trim(), password);
      } else {
        await registerWithEmail(email.trim(), password);
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      setError(mapAuthError(code));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setBusy(true);
    try {
      await loginWithGoogle();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      setError(mapAuthError(code));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto app-safe-top">
      <div className="w-full max-w-md rounded-3xl bg-white/80 dark:bg-neutral-900/80 backdrop-blur-2xl border border-white/70 dark:border-white/15 shadow-2xl overflow-hidden my-auto">
        <div className="h-2 bg-brand" />

        <div className="p-6 sm:p-8">
          <div className="flex flex-col items-center text-center mb-6">
            <img
              src="./assets/icon.svg"
              alt="Vela"
              className="w-16 h-16 rounded-2xl object-cover mb-3 shadow-lg"
            />
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">เข้าสู่ระบบ Vela</h1>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
              ปฏิทิน ตารางเรียน และจัดการชีวิตส่วนตัว
            </p>
            <span className="text-[11px] text-neutral-400 mt-0.5">{APP_VERSION}</span>
          </div>

          <GlassButton
            type="button"
            disabled={busy}
            onClick={handleGoogle}
            className="w-full justify-center font-semibold text-sm sm:text-base"
          >
            <span className="flex items-center justify-center gap-2.5">
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z" />
                <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z" />
                <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
              </svg>
              <span>เข้าสู่ระบบด้วย Google</span>
            </span>
          </GlassButton>

          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 border-t border-neutral-300/70 dark:border-neutral-700/70" />
            <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">หรือ</span>
            <div className="flex-1 border-t border-neutral-300/70 dark:border-neutral-700/70" />
          </div>

          <div className="grid grid-cols-2 p-1 rounded-full bg-neutral-200/70 dark:bg-white/10 mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-1.5 rounded-full text-sm font-semibold transition ${
                mode === 'login' ? 'bg-brand text-white shadow-sm' : 'text-neutral-600 dark:text-neutral-300'
              }`}
            >
              เข้าสู่ระบบ
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`py-1.5 rounded-full text-sm font-semibold transition ${
                mode === 'register' ? 'bg-brand text-white shadow-sm' : 'text-neutral-600 dark:text-neutral-300'
              }`}
            >
              สร้างบัญชีใหม่
            </button>
          </div>

          <form onSubmit={handleEmailSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-1.5">
                อีเมล <span className="text-brand">*</span>
              </label>
              <div className="relative flex items-center">
                <span className="material-symbols-outlined text-[19px] text-neutral-500 absolute left-3.5">
                  person
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@gmail.com"
                  autoComplete="email"
                  className="w-full h-11 pl-10 pr-4 rounded-2xl bg-white/70 dark:bg-white/5 border border-neutral-300 dark:border-white/15 text-sm focus:outline-none focus:border-brand"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1.5">
                รหัสผ่าน (อย่างน้อย 6 ตัวอักษร) <span className="text-brand">*</span>
              </label>
              <div className="relative flex items-center">
                <span className="material-symbols-outlined text-[19px] text-neutral-500 absolute left-3.5">
                  key
                </span>
                <input
                  type={showPwd ? 'text' : 'password'}
                  minLength={6}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="กรอกรหัสผ่าน"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  className="w-full h-11 pl-10 pr-10 rounded-2xl bg-white/70 dark:bg-white/5 border border-neutral-300 dark:border-white/15 text-sm focus:outline-none focus:border-brand"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-3.5 text-neutral-500 hover:text-black dark:hover:text-white flex items-center"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {showPwd ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            {error && <p className="text-xs text-brand font-medium">{error}</p>}

            <GlassButton
              type="submit"
              disabled={busy}
              material="tinted"
              className="w-full justify-center bg-brand text-white font-semibold"
            >
              <span className="flex items-center justify-center gap-2">
                <span className="material-symbols-outlined text-[20px]">
                  {mode === 'login' ? 'login' : 'person_add'}
                </span>
                <span>{mode === 'login' ? 'เข้าสู่ระบบ' : 'สร้างบัญชีใหม่'}</span>
              </span>
            </GlassButton>
          </form>
        </div>
      </div>
    </section>
  );
}
