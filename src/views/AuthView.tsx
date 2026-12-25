import { useState, type FormEvent } from 'react';
import { Loader2, LogOut, MailCheck, ShieldCheck } from 'lucide-react';
import { formatFirebaseUserMessage } from '../firebase/errors';
import type { RouteView, StudentUser } from '../types/campus';

interface AuthViewProps {
  currentUser: StudentUser | null;
  onSignInWithGoogle: () => Promise<void>;
  onSignInWithEmail: (email: string, password: string) => Promise<void>;
  onRegisterWithEmail: (params: {
    name: string;
    email: string;
    password: string;
    studentId: string;
    department: string;
    year: string;
  }) => Promise<void>;
  onResendVerification: () => Promise<void>;
  onRefreshVerification: () => Promise<boolean>;
  onSignOut: () => Promise<void>;
  onNavigate: (view: RouteView) => void;
}

export function AuthView({
  currentUser,
  onSignInWithGoogle,
  onSignInWithEmail,
  onRegisterWithEmail,
  onResendVerification,
  onRefreshVerification,
  onSignOut,
  onNavigate,
}: AuthViewProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [studentId, setStudentId] = useState('');
  const [department, setDepartment] = useState('');
  const [year, setYear] = useState('Undergraduate');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (currentUser) {
    return (
      <section className="max-w-lg mx-auto px-gutter-md sm:px-page-margin py-section">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[24px] p-8 shadow-sm flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-full bg-light-secondary-container text-light-secondary inline-flex items-center justify-center font-headline text-[16px] font-bold shrink-0">
              {currentUser.name
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </span>
            <div className="min-w-0">
              <h1 className="font-headline text-[22px] font-bold text-light-primary truncate">
                {currentUser.name}
              </h1>
              <p className="font-body text-[13px] text-light-on-surface-variant truncate">
                {currentUser.email}
                {currentUser.studentId ? ` · ${currentUser.studentId}` : ''}
              </p>
            </div>
          </div>

          {currentUser.emailVerified ? (
            <div className="rounded-[12px] bg-light-surface p-4 border border-light-surface-container font-body text-[13px] text-light-on-surface-variant flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
              <span>Verified Firebase Auth account active for reports and claims.</span>
            </div>
          ) : (
            <div className="rounded-[12px] bg-warning-container p-4 border border-warning/30 flex flex-col gap-3">
              <div className="flex items-start gap-2.5 text-on-warning-container font-body text-[13px]">
                <MailCheck className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  Please verify your email address from your inbox to unlock posting, editing, and claiming.
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void onResendVerification()}
                  className="px-3.5 py-1.5 rounded-full border border-warning/40 text-on-warning-container font-label text-[12px] font-semibold cursor-pointer"
                >
                  Resend Verification Email
                </button>
                <button
                  type="button"
                  onClick={() => void onRefreshVerification()}
                  className="px-3.5 py-1.5 rounded-full bg-warning text-on-warning font-label text-[12px] font-semibold cursor-pointer"
                >
                  I Verified — Refresh
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="flex-1 py-2.5 px-5 rounded-full bg-light-primary text-light-on-primary font-label text-[14px] font-semibold hover:bg-light-primary-container cursor-pointer whitespace-nowrap"
            >
              Open Student Portal
            </button>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-5 rounded-full border border-light-outline-variant text-light-primary font-label text-[14px] font-semibold hover:bg-light-surface-container-low cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>
      </section>
    );
  }

  const handleGoogle = async () => {
    setError('');
    setSubmitting(true);
    try {
      await onSignInWithGoogle();
      onNavigate('dashboard');
    } catch (err) {
      setError(formatFirebaseUserMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim().includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await onSignInWithEmail(email, password);
      } else {
        if (!name.trim()) {
          setError('Please enter your full name.');
          setSubmitting(false);
          return;
        }
        await onRegisterWithEmail({
          name,
          email,
          password,
          studentId,
          department,
          year,
        });
      }
      onNavigate('dashboard');
    } catch (err) {
      setError(formatFirebaseUserMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-md mx-auto px-gutter-md sm:px-page-margin py-section">
      <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[24px] p-7 sm:p-8 shadow-sm flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <span className="font-label text-[12px] font-semibold text-light-secondary">
            Firebase Authentication
          </span>
          <h1 className="font-headline text-[26px] font-bold text-light-primary">
            {mode === 'signin' ? 'Sign in to CampusConnect' : 'Create student account'}
          </h1>
          <p className="font-body text-[14px] text-light-on-surface-variant">
            Sign in with Google for instant verified access, or use email and password.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleGoogle()}
          disabled={submitting}
          className="w-full py-2.5 px-4 rounded-full border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low text-light-primary font-label text-[14px] font-semibold transition-colors flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.09 3.58-5.17 3.58-8.83z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.87-3c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.11A12 12 0 0 0 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58V6.6H1.27a12 12 0 0 0 0 10.8l4-3.11z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.6l4 3.11C6.22 6.86 8.87 4.75 12 4.75z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <div className="flex items-center gap-3 text-light-outline text-[12px] font-label">
          <div className="flex-1 h-px bg-light-outline-variant" />
          <span>or with email</span>
          <div className="flex-1 h-px bg-light-outline-variant" />
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-light-surface-container-low border border-light-outline-variant">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError('');
            }}
            className={`py-2 rounded-full font-label text-[13px] font-semibold transition-colors cursor-pointer ${
              mode === 'signin'
                ? 'bg-light-surface-container-lowest text-light-primary shadow-xs'
                : 'text-light-on-surface-variant'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError('');
            }}
            className={`py-2 rounded-full font-label text-[13px] font-semibold transition-colors cursor-pointer ${
              mode === 'signup'
                ? 'bg-light-surface-container-lowest text-light-primary shadow-xs'
                : 'text-light-on-surface-variant'
            }`}
          >
            Register
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-[10px] bg-light-error-container text-light-on-error-container px-3.5 py-2.5 font-body text-[13px]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {mode === 'signup' && (
            <>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[13px] font-semibold text-light-primary">
                  Full name *
                </span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="px-3.5 py-2.5 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px]"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-semibold text-light-primary">
                    Student ID
                  </span>
                  <input
                    type="text"
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="U-2049183"
                    className="px-3 py-2.5 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px]"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-semibold text-light-primary">
                    Department
                  </span>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="Computer Science"
                    className="px-3 py-2.5 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px]"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] font-semibold text-light-primary">
                  Standing
                </span>
                <select
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="px-3 py-2.5 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px]"
                >
                  <option>Undergraduate</option>
                  <option>Freshman</option>
                  <option>Sophomore</option>
                  <option>Junior</option>
                  <option>Senior</option>
                  <option>Graduate</option>
                  <option>Faculty / Staff</option>
                </select>
              </label>
            </>
          )}

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[13px] font-semibold text-light-primary">
              University email *
            </span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@university.edu"
              className="px-3.5 py-2.5 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px]"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[13px] font-semibold text-light-primary">
              Password *
            </span>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="px-3.5 py-2.5 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px]"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-full bg-light-primary text-light-on-primary font-label text-[14px] font-semibold hover:bg-light-primary-container disabled:opacity-60 transition-colors cursor-pointer mt-1"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>
              {mode === 'signin' ? 'Sign In' : 'Create Account'}
            </span>
          </button>
        </form>
      </div>
    </section>
  );
}
