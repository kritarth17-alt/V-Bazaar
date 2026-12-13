import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  KeyRound,
  LogOut,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  BATCH_YEARS,
  type BatchYear,
  BRAND_LOGO_IMAGE,
  BRAND_NAME,
  HERO_CAMPUS_IMAGE,
  HOSTEL_BLOCKS,
  type HostelBlock,
} from '../types';

type AuthMode = 'login' | 'signup' | 'reset';

export const AuthGate: React.FC = () => {
  const {
    user,
    status,
    authError,
    clearAuthError,
    signUpWithEmail,
    signInWithEmail,
    signInWithVitapGoogle,
    requestPasswordReset,
    resendVerificationEmail,
    refreshVerificationStatus,
    completeProfile,
    logout,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [hostelBlock, setHostelBlock] = useState<HostelBlock>('MH-1');
  const [batchYear, setBatchYear] = useState<BatchYear>('2027');

  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);

  const activeError = localError || authError;

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setLocalError(null);
    setInfoNotice(null);
    clearAuthError();
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setInfoNotice(null);
    setBusy(true);
    try {
      await signInWithEmail(email, password);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setInfoNotice(null);
    setBusy(true);
    try {
      await signUpWithEmail({ email, password, displayName, hostelBlock, batchYear });
      setInfoNotice(
        'Verification email sent! Please open your @vitapstudent.ac.in inbox and click the verification link.',
      );
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setInfoNotice(null);
    setBusy(true);
    try {
      await requestPasswordReset(email);
      setInfoNotice(
        'Password reset link sent to your @vitapstudent.ac.in email. Check your inbox and spam folder.',
      );
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to send reset email.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLocalError(null);
    setInfoNotice(null);
    setBusy(true);
    try {
      await signInWithVitapGoogle();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleResendVerification = async () => {
    setLocalError(null);
    setInfoNotice(null);
    setBusy(true);
    try {
      await resendVerificationEmail();
      setInfoNotice('A fresh verification link has been sent to your VIT-AP inbox.');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Could not resend verification email.');
    } finally {
      setBusy(false);
    }
  };

  const handleCheckVerified = async () => {
    setLocalError(null);
    setInfoNotice(null);
    setBusy(true);
    try {
      const verified = await refreshVerificationStatus();
      if (!verified) {
        setLocalError(
          'Your email is not verified yet. Click the link in your @vitapstudent.ac.in inbox, then try again.',
        );
      }
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Could not refresh status.');
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setBusy(true);
    try {
      await completeProfile(displayName || user?.displayName || '', hostelBlock, batchYear);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Could not save campus profile.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#E8EBE5] grid grid-cols-1 lg:grid-cols-12 items-stretch p-3 sm:p-5 gap-5">
      {/* Botanical Forest-to-Moss Showcase Column */}
      <div className="relative lg:col-span-6 xl:col-span-7 bg-botanical-hero rounded-[32px] min-h-[280px] lg:min-h-[calc(100vh-2.5rem)] overflow-hidden flex flex-col justify-between shadow-[0_20px_56px_rgba(16,28,19,0.22)]">
        <img
          src={HERO_CAMPUS_IMAGE}
          alt="VIT-AP University sunlit campus courtyard and academic walkways"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-20 mix-blend-luminosity"
        />
        <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-1/4 w-[28rem] h-[28rem] rounded-full bg-[#9AB86E]/20 blur-3xl" />

        <div className="relative z-10 p-6 sm:p-10 lg:p-12">
          <div className="inline-flex items-center gap-3">
            <img
              src={BRAND_LOGO_IMAGE}
              alt={`${BRAND_NAME} emblem`}
              className="w-10 h-10 rounded-2xl object-cover border border-white/25 shadow-md"
            />
            <div className="leading-tight">
              <p className="font-display text-lg font-bold text-white tracking-tight">
                {BRAND_NAME}
              </p>
              <p className="text-[11px] font-medium text-white/75 tracking-wide">
                VIT-AP Student Exchange
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 p-6 sm:p-10 lg:p-12 max-w-xl space-y-5">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/12 text-xs font-medium text-white/90 backdrop-blur-xs">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Exclusive · @vitapstudent.ac.in</span>
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-white leading-[1.08] tracking-tight">
            Make Space For Something Better.
          </h1>
          <p className="text-sm sm:text-base text-white/80 leading-relaxed">
            Textbooks, calculators, hostel gear, cycles, and lab kits — shared exclusively inside
            the VIT-AP student community. Coordinate handoffs at MH-5, AB-1, or Rock Plaza
            privately without exposing your student email.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-2 text-xs text-white/85">
            <span className="px-3 py-1 rounded-full bg-white/10">Verified VIT-AP only</span>
            <span className="px-3 py-1 rounded-full bg-white/10">Private 1-to-1 chats</span>
            <span className="px-3 py-1 rounded-full bg-white/10">Campus handoff</span>
          </div>
        </div>
      </div>

      {/* Sculptural White Auth Card Column */}
      <div className="lg:col-span-6 xl:col-span-5 flex items-center justify-center p-2 sm:p-6">
        <div className="w-full max-w-md space-y-6">
          {status === 'unverified_email' && user ? (
            <div className="bg-white rounded-[32px] p-7 sm:p-9 space-y-6 shadow-[0_14px_40px_rgba(12,14,12,0.06)]">
              <div className="w-12 h-12 rounded-full bg-[#F3F5F0] text-[#2D4728] flex items-center justify-center">
                <MailCheck className="w-5 h-5" />
              </div>
              <div className="space-y-2">
                <h2 className="font-display text-2xl font-bold text-[#0C0E0C]">
                  Verify your VIT-AP email
                </h2>
                <p className="text-sm text-[#676F66] leading-relaxed">
                  We sent a verification link to{' '}
                  <span className="font-semibold text-[#0C0E0C]">{user.email}</span>. Email
                  verification is required before browsing listings or messaging sellers.
                </p>
              </div>

              {activeError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-2xl bg-[#B42318]/8 border border-[#B42318]/20 text-xs sm:text-sm text-[#912018]"
                >
                  {activeError}
                </div>
              )}

              {infoNotice && (
                <div
                  role="status"
                  className="p-3.5 rounded-2xl bg-[#2D5A27]/10 border border-[#2D5A27]/20 text-xs sm:text-sm text-[#244A1F]"
                >
                  {infoNotice}
                </div>
              )}

              <div className="space-y-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCheckVerified}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-[#0C0E0C] text-white text-sm font-semibold hover:bg-[#23381F] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
                  I&apos;ve verified my email
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleResendVerification}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-[#F3F5F0] text-[#0C0E0C] text-sm font-semibold hover:bg-[#E4E7E0] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  Resend verification email
                </button>
              </div>

              <div className="pt-4 border-t border-[#ECEFE9] flex items-center justify-between text-xs text-[#676F66]">
                <span>Wrong account?</span>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#0C0E0C] hover:text-[#2D4728] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign out
                </button>
              </div>
            </div>
          ) : status === 'needs_profile' && user ? (
            <form
              onSubmit={handleCompleteProfile}
              className="bg-white rounded-[32px] p-7 sm:p-9 space-y-5 shadow-[0_14px_40px_rgba(12,14,12,0.06)]"
            >
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#244A1F] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  VIT-AP account verified
                </p>
                <h2 className="font-display text-2xl font-bold text-[#0C0E0C]">
                  Set up your campus profile
                </h2>
                <p className="text-sm text-[#676F66]">
                  Only your name, hostel/block, and batch year appear on listings. Your email stays
                  private.
                </p>
              </div>

              {activeError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-2xl bg-[#B42318]/8 border border-[#B42318]/20 text-xs sm:text-sm text-[#912018]"
                >
                  {activeError}
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="onboard-name"
                    className="block text-xs font-semibold text-[#0C0E0C] mb-1.5"
                  >
                    Display name
                  </label>
                  <input
                    id="onboard-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g., Ananya Reddy"
                    className="w-full px-4 py-3 rounded-2xl bg-[#F3F5F0] text-sm text-[#0C0E0C] placeholder:text-[#8E968D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="onboard-hostel"
                      className="block text-xs font-semibold text-[#0C0E0C] mb-1.5"
                    >
                      Hostel / Block
                    </label>
                    <select
                      id="onboard-hostel"
                      value={hostelBlock}
                      onChange={(e) => setHostelBlock(e.target.value as HostelBlock)}
                      className="w-full px-3.5 py-3 rounded-2xl bg-[#F3F5F0] text-sm text-[#0C0E0C] focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
                    >
                      {HOSTEL_BLOCKS.map((block) => (
                        <option key={block} value={block}>
                          {block}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="onboard-batch"
                      className="block text-xs font-semibold text-[#0C0E0C] mb-1.5"
                    >
                      Batch year
                    </label>
                    <select
                      id="onboard-batch"
                      value={batchYear}
                      onChange={(e) => setBatchYear(e.target.value as BatchYear)}
                      className="w-full px-3.5 py-3 rounded-2xl bg-[#F3F5F0] text-sm text-[#0C0E0C] focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
                    >
                      {BATCH_YEARS.map((yr) => (
                        <option key={yr} value={yr}>
                          {yr}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-[#0C0E0C] text-white text-sm font-semibold hover:bg-[#23381F] disabled:opacity-60 transition-colors cursor-pointer"
              >
                Enter {BRAND_NAME}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <div className="bg-white rounded-[32px] p-7 sm:p-9 space-y-6 shadow-[0_14px_40px_rgba(12,14,12,0.06)]">
              <div className="space-y-1.5">
                <h2 className="font-display text-2xl font-bold text-[#0C0E0C]">
                  {mode === 'login'
                    ? 'Student sign in'
                    : mode === 'signup'
                      ? 'Create student account'
                      : 'Reset password'}
                </h2>
                <p className="text-sm text-[#676F66]">
                  Restricted strictly to verified{' '}
                  <span className="font-mono text-xs text-[#0C0E0C]">@vitapstudent.ac.in</span>{' '}
                  emails.
                </p>
              </div>

              {/* Pill Mode Switcher */}
              {mode !== 'reset' && (
                <div className="grid grid-cols-2 p-1.5 rounded-full bg-[#F3F5F0]">
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className={`py-2 text-xs font-semibold rounded-full transition-all cursor-pointer ${
                      mode === 'login'
                        ? 'bg-[#0C0E0C] text-white shadow-xs'
                        : 'text-[#676F66] hover:text-[#0C0E0C]'
                    }`}
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className={`py-2 text-xs font-semibold rounded-full transition-all cursor-pointer ${
                      mode === 'signup'
                        ? 'bg-[#0C0E0C] text-white shadow-xs'
                        : 'text-[#676F66] hover:text-[#0C0E0C]'
                    }`}
                  >
                    Register
                  </button>
                </div>
              )}

              {activeError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-2xl bg-[#B42318]/8 border border-[#B42318]/20 text-xs sm:text-sm text-[#912018] leading-relaxed"
                >
                  {activeError}
                </div>
              )}

              {infoNotice && (
                <div
                  role="status"
                  className="p-3.5 rounded-2xl bg-[#2D5A27]/10 border border-[#2D5A27]/20 text-xs sm:text-sm text-[#244A1F] leading-relaxed"
                >
                  {infoNotice}
                </div>
              )}

              {mode !== 'reset' && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleGoogleLogin}
                    className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-full bg-[#F3F5F0] text-sm font-semibold text-[#0C0E0C] hover:bg-[#E4E7E0] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                      />
                      <path
                        fill="#34A853"
                        d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                      />
                    </svg>
                    Continue with VIT-AP Google
                  </button>

                  <div className="relative flex items-center py-0.5">
                    <div className="flex-grow border-t border-[#ECEFE9]" />
                    <span className="shrink mx-3 text-xs text-[#676F66]">or use email</span>
                    <div className="flex-grow border-t border-[#ECEFE9]" />
                  </div>
                </>
              )}

              {mode === 'login' && (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="login-email"
                      className="block text-xs font-semibold text-[#0C0E0C] mb-1.5"
                    >
                      VIT-AP student email
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name.22bce1234@vitapstudent.ac.in"
                      className="w-full px-4 py-3 rounded-2xl bg-[#F3F5F0] text-sm text-[#0C0E0C] placeholder:text-[#8E968D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-semibold text-[#0C0E0C]"
                      >
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => switchMode('reset')}
                        className="text-xs font-semibold text-[#2D4728] hover:underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <input
                      id="login-password"
                      type="password"
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full px-4 py-3 rounded-2xl bg-[#F3F5F0] text-sm text-[#0C0E0C] placeholder:text-[#8E968D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-[#0C0E0C] text-white text-sm font-semibold hover:bg-[#23381F] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {busy ? 'Verifying...' : 'Sign in'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}

              {mode === 'signup' && (
                <form onSubmit={handleSignUpSubmit} className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="signup-name"
                      className="block text-xs font-semibold text-[#0C0E0C] mb-1.5"
                    >
                      Display name (public on listings)
                    </label>
                    <input
                      id="signup-name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={60}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g., Rohan Kulkarni"
                      className="w-full px-4 py-3 rounded-2xl bg-[#F3F5F0] text-sm text-[#0C0E0C] placeholder:text-[#8E968D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="signup-hostel"
                        className="block text-xs font-semibold text-[#0C0E0C] mb-1.5"
                      >
                        Hostel / Block
                      </label>
                      <select
                        id="signup-hostel"
                        value={hostelBlock}
                        onChange={(e) => setHostelBlock(e.target.value as HostelBlock)}
                        className="w-full px-3.5 py-3 rounded-2xl bg-[#F3F5F0] text-sm text-[#0C0E0C] focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
                      >
                        {HOSTEL_BLOCKS.map((block) => (
                          <option key={block} value={block}>
                            {block}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="signup-batch"
                        className="block text-xs font-semibold text-[#0C0E0C] mb-1.5"
                      >
                        Batch year
                      </label>
                      <select
                        id="signup-batch"
                        value={batchYear}
                        onChange={(e) => setBatchYear(e.target.value as BatchYear)}
                        className="w-full px-3.5 py-3 rounded-2xl bg-[#F3F5F0] text-sm text-[#0C0E0C] focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
                      >
                        {BATCH_YEARS.map((yr) => (
                          <option key={yr} value={yr}>
                            {yr}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="signup-email"
                      className="block text-xs font-semibold text-[#0C0E0C] mb-1.5"
                    >
                      VIT-AP student email
                    </label>
                    <input
                      id="signup-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name.23bce1234@vitapstudent.ac.in"
                      className="w-full px-4 py-3 rounded-2xl bg-[#F3F5F0] text-sm text-[#0C0E0C] placeholder:text-[#8E968D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="signup-password"
                      className="block text-xs font-semibold text-[#0C0E0C] mb-1.5"
                    >
                      Password (min. 8 characters)
                    </label>
                    <input
                      id="signup-password"
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a secure password"
                      className="w-full px-4 py-3 rounded-2xl bg-[#F3F5F0] text-sm text-[#0C0E0C] placeholder:text-[#8E968D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-[#0C0E0C] text-white text-sm font-semibold hover:bg-[#23381F] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {busy ? 'Creating account...' : 'Create account'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}

              {mode === 'reset' && (
                <form onSubmit={handleResetSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="reset-email"
                      className="block text-xs font-semibold text-[#0C0E0C] mb-1.5"
                    >
                      Your VIT-AP student email
                    </label>
                    <input
                      id="reset-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name.22bce1234@vitapstudent.ac.in"
                      className="w-full px-4 py-3 rounded-2xl bg-[#F3F5F0] text-sm text-[#0C0E0C] placeholder:text-[#8E968D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-[#0C0E0C] text-white text-sm font-semibold hover:bg-[#23381F] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4" />
                    {busy ? 'Sending link...' : 'Send password reset link'}
                  </button>

                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="w-full text-center text-xs font-semibold text-[#676F66] hover:text-[#0C0E0C] cursor-pointer"
                  >
                    Back to sign in
                  </button>
                </form>
              )}

              <div className="pt-4 border-t border-[#ECEFE9] flex items-start gap-2.5 text-xs text-[#676F66]">
                <ShieldCheck className="w-4 h-4 text-[#2D4728] shrink-0 mt-0.5" />
                <span>
                  Domain checks run on the server and database layer. Non-VIT-AP accounts are
                  automatically rejected and student emails are never displayed publicly.
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
