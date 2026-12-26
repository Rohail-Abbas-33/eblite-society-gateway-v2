import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Mail,
  MailCheck,
  RefreshCw,
  Send,
  User,
  X,
} from 'lucide-react';
import { useGateway } from '../context/GatewayContext';
import { EBLITE_LOGO_URL } from '../data/societyData';

export const AuthModal: React.FC = () => {
  const {
    authModalOpen,
    authModalTab,
    closeAuthModal,
    authLoading,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    sendPasswordReset,
  } = useGateway();

  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>(authModalTab);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (authModalOpen) {
      setMode(authModalTab);
      setErrorMsg(null);
      setInfoMsg(null);
    }
  }, [authModalOpen, authModalTab]);

  useEffect(() => {
    if (!authModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authModalOpen, closeAuthModal]);

  if (!authModalOpen) return null;

  const handleGoogleClick = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    const ok = await signInWithGoogle();
    if (ok) {
      closeAuthModal();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg('Please enter your email address.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'reset') {
        const res = await sendPasswordReset(trimmedEmail);
        if (res.ok) {
          setInfoMsg(
            `Password reset email sent to ${trimmedEmail}. Check your inbox (and Spam/Junk folder) to set a new password.`
          );
        } else {
          setErrorMsg(res.error || 'Could not send password reset email.');
        }
        return;
      }

      if (mode === 'signup') {
        if (fullName.trim().length < 2) {
          setErrorMsg('Please enter your full name (at least 2 characters).');
          return;
        }
        if (password.length < 6) {
          setErrorMsg('Password must be at least 6 characters long.');
          return;
        }
        const res = await signUpWithEmail(fullName.trim(), trimmedEmail, password);
        if (res.ok) {
          setFullName('');
          setPassword('');
          closeAuthModal();
        } else {
          setErrorMsg(res.error || 'Could not create your account.');
        }
        return;
      }

      if (!password) {
        setErrorMsg('Please enter your password.');
        return;
      }
      const res = await signInWithEmail(trimmedEmail, password);
      if (res.ok) {
        setPassword('');
        closeAuthModal();
      } else {
        setErrorMsg(res.error || 'Could not sign in.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const busy = authLoading || submitting;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050B18]/80 backdrop-blur-md overflow-y-auto"
    >
      <div className="glass-executive relative w-full max-w-md rounded-3xl p-6 sm:p-7 space-y-5 my-auto">
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="Close sign in dialog"
          className="absolute top-4 right-4 min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-700 dark:text-[#E2E8F0] hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Brand Header */}
        <div className="flex items-center gap-3.5 pr-10">
          <img
            src={EBLITE_LOGO_URL}
            alt="EBLITE Society Crest"
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-xl object-cover bg-[#050B18] ring-2 ring-[#E5C67E]/60 shrink-0"
          />
          <div>
            <p className="text-xs font-semibold text-[#9A6B16] dark:text-[#E5C67E]">
              UAJK · EBLITE Society Gateway
            </p>
            <h2
              id="auth-modal-title"
              className="text-xl sm:text-2xl font-display font-bold text-[#050B18] dark:text-white leading-tight"
            >
              {mode === 'signup'
                ? 'Create Account'
                : mode === 'reset'
                  ? 'Reset Password'
                  : 'Member Sign In'}
            </h2>
          </div>
        </div>

        {/* Primary Button: Continue with Google */}
        {mode !== 'reset' && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleGoogleClick()}
              className="w-full min-h-[50px] inline-flex items-center justify-center gap-3 rounded-xl bg-[#050B18] dark:bg-white text-white dark:text-[#050B18] px-5 py-3 text-base font-bold hover:opacity-90 disabled:opacity-55 transition-opacity shadow-lg"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.88z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.01c-1.08.72-2.45 1.15-4.05 1.15-3.12 0-5.77-2.11-6.72-4.96H1.29v3.1A12 12 0 0 0 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.27a7.18 7.18 0 0 1 0-4.54V6.63H1.29a12 12 0 0 0 0 10.74l3.99-3.1z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.77c1.76 0 3.35.61 4.6 1.8l3.45-3.45C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.69 1.29 6.63l3.99 3.1C6.23 6.88 8.88 4.77 12 4.77z"
                />
              </svg>
              {authLoading ? 'Connecting...' : 'Continue with Google'}
            </button>

            <div className="relative flex items-center justify-center">
              <div className="w-full border-t border-slate-300 dark:border-white/15" />
              <span className="px-3 text-xs font-semibold text-slate-700 dark:text-[#E2E8F0] bg-white dark:bg-[#0F1D3A] whitespace-nowrap">
                or use Email &amp; Password
              </span>
              <div className="w-full border-t border-slate-300 dark:border-white/15" />
            </div>

            {/* Clean Tab Toggle: Sign In with Email | Create Account (Sign Up) */}
            <div
              role="tablist"
              aria-label="Email authentication mode"
              className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 dark:bg-[#050B18]/85 p-1 border border-slate-200 dark:border-white/12"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                onClick={() => {
                  setMode('signin');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`min-h-[42px] rounded-lg px-3 text-sm font-semibold transition-colors ${
                  mode === 'signin'
                    ? 'bg-[#050B18] dark:bg-[#E5C67E] text-white dark:text-[#050B18] shadow-sm'
                    : 'text-slate-700 dark:text-[#E2E8F0] hover:text-[#050B18] dark:hover:text-white'
                }`}
              >
                Sign In with Email
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => {
                  setMode('signup');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`min-h-[42px] rounded-lg px-3 text-sm font-semibold transition-colors ${
                  mode === 'signup'
                    ? 'bg-[#050B18] dark:bg-[#E5C67E] text-white dark:text-[#050B18] shadow-sm'
                    : 'text-slate-700 dark:text-[#E2E8F0] hover:text-[#050B18] dark:hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>
          </>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl bg-[#E11D48]/12 border border-[#E11D48]/40 px-4 py-3 text-sm font-medium text-[#BE123C] dark:text-[#FDA4AF] flex items-start gap-2.5"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {infoMsg && (
          <div
            role="status"
            className="rounded-xl bg-emerald-500/12 border border-emerald-500/40 px-4 py-3 text-sm font-medium text-emerald-800 dark:text-emerald-200 flex items-start gap-2.5"
          >
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{infoMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label
                htmlFor="auth-fullname"
                className="block text-sm font-semibold text-[#050B18] dark:text-[#F8FAFC] mb-1.5"
              >
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 dark:text-[#E2E8F0] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-fullname"
                  type="text"
                  required
                  autoComplete="name"
                  maxLength={100}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Muhammad Ali"
                  className="w-full min-h-[48px] rounded-xl bg-white dark:bg-[#050B18]/90 border border-slate-300 dark:border-white/20 pl-10 pr-4 text-base text-[#050B18] dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-300/75 focus:outline-none focus:ring-2 focus:ring-[#E5C67E]"
                />
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-sm font-semibold text-[#050B18] dark:text-[#F8FAFC] mb-1.5"
            >
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 dark:text-[#E2E8F0] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full min-h-[48px] rounded-xl bg-white dark:bg-[#050B18]/90 border border-slate-300 dark:border-white/20 pl-10 pr-4 text-base text-[#050B18] dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-300/75 focus:outline-none focus:ring-2 focus:ring-[#E5C67E]"
              />
            </div>
          </div>

          {mode !== 'reset' && (
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="auth-password"
                  className="block text-sm font-semibold text-[#050B18] dark:text-[#F8FAFC]"
                >
                  Password
                </label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('reset');
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className="text-sm font-semibold text-[#9A6B16] dark:text-[#E5C67E] hover:underline"
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 dark:text-[#E2E8F0] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                  className="w-full min-h-[48px] rounded-xl bg-white dark:bg-[#050B18]/90 border border-slate-300 dark:border-white/20 pl-10 pr-12 text-base text-[#050B18] dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-300/75 focus:outline-none focus:ring-2 focus:ring-[#E5C67E]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-white/10"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {mode === 'signup' && (
            <p className="text-xs font-medium text-slate-700 dark:text-[#E2E8F0] leading-relaxed">
              After creating your account, we will send a quick verification link to your email to unlock your 3D Digital ID and event passes.
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-5 py-3 text-base font-bold disabled:opacity-55 transition-colors shadow-lg"
          >
            {mode === 'reset' && <Send className="w-4 h-4" />}
            {submitting
              ? mode === 'signup'
                ? 'Creating Account...'
                : mode === 'reset'
                  ? 'Sending Reset Link...'
                  : 'Signing In...'
              : mode === 'signup'
                ? 'Create Account (Sign Up)'
                : mode === 'reset'
                  ? 'Send Password Reset Link'
                  : 'Sign In with Email'}
          </button>

          {mode === 'reset' && (
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold text-slate-700 dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Sign In
            </button>
          )}
        </form>
      </div>
    </div>
  );
};

export const VerifyEmailGate: React.FC = () => {
  const { user, resendVerificationEmail, refreshEmailVerification, signOutUser } = useGateway();
  const [resending, setResending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!user || user.emailVerified) return null;

  const handleResend = async () => {
    setResending(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const res = await resendVerificationEmail();
      if (res.ok) {
        setStatusMsg('Verification email sent! Please check your inbox and Spam/Junk folder.');
      } else {
        setErrorMsg(res.error || 'Could not resend verification email right now.');
      }
    } finally {
      setResending(false);
    }
  };

  const handleRefresh = async () => {
    setChecking(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const verified = await refreshEmailVerification();
      if (!verified) {
        setErrorMsg(
          'Your email is still pending verification. Please open the link in your email first, then tap Refresh again.'
        );
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <section className="mx-auto max-w-xl px-4 sm:px-6 py-10 sm:py-16">
      <div className="glass-executive rounded-3xl p-6 sm:p-9 space-y-6 text-center">
        <div className="flex flex-col items-center gap-3">
          <div className="relative">
            <img
              src={EBLITE_LOGO_URL}
              alt="EBLITE Society Crest"
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-2xl object-cover bg-[#050B18] ring-2 ring-[#E5C67E]/60"
            />
            <span className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-xl bg-[#2563EB] text-white flex items-center justify-center shadow-lg">
              <MailCheck className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xs font-semibold text-[#9A6B16] dark:text-[#E5C67E]">
            Email Verification Required
          </p>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#050B18] dark:text-white">
            Verify Your Email
          </h1>
        </div>

        <p className="text-base text-slate-700 dark:text-[#E2E8F0] leading-relaxed">
          We sent a verification link to{' '}
          <span className="font-mono font-semibold text-[#050B18] dark:text-white break-all">
            {user.email}
          </span>
          . Please click that link to confirm your account and unlock your 3D Digital ID, live event passes, and EBLITE Society features.
        </p>

        {statusMsg && (
          <div
            role="status"
            className="rounded-xl bg-emerald-500/12 border border-emerald-500/40 px-4 py-3 text-sm font-medium text-emerald-800 dark:text-emerald-200 text-left flex items-start gap-2.5"
          >
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{statusMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl bg-[#E11D48]/12 border border-[#E11D48]/40 px-4 py-3 text-sm font-medium text-[#BE123C] dark:text-[#FDA4AF] text-left flex items-start gap-2.5"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex flex-col gap-3 pt-1">
          <button
            type="button"
            disabled={checking}
            onClick={() => void handleRefresh()}
            className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#050B18] dark:bg-[#E5C67E] text-white dark:text-[#050B18] px-5 py-3 text-base font-bold hover:opacity-90 disabled:opacity-55 transition-opacity shadow-lg"
          >
            <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
            {checking ? 'Checking Verification Status...' : "I've Verified — Refresh"}
          </button>

          <button
            type="button"
            disabled={resending}
            onClick={() => void handleResend()}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-slate-100 dark:bg-white/10 border border-slate-300 dark:border-white/20 text-[#050B18] dark:text-white px-5 py-3 text-sm font-semibold hover:bg-slate-200 dark:hover:bg-white/15 disabled:opacity-55 transition-colors"
          >
            <Send className="w-4 h-4" />
            {resending ? 'Sending Email...' : 'Resend Verification Email'}
          </button>

          <button
            type="button"
            onClick={() => void signOutUser()}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold text-slate-700 dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-white/10 transition-colors mt-1"
          >
            <LogOut className="w-4 h-4" />
            Sign Out &amp; Use a Different Account
          </button>
        </div>
      </div>
    </section>
  );
};
