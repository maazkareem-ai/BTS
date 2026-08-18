import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Lock, Mail, Sparkles, Heart, Shield, ArrowRight, UserCheck, KeyRound, AlertCircle, Copy, Check } from 'lucide-react';

export function AuthScreen() {
  const { isInitialized, setupBee, loginBee, claimHoneyInvite, inviteTokenFromUrl, inviteInfo } = useAuth();
  const { themeClasses } = useTheme();

  // Mode: 'bee-setup' | 'bee-login' | 'honey-onboarding'
  const isHoneyInvite = Boolean(inviteTokenFromUrl);
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('Honey 🍯');
  const [avatar, setAvatar] = useState('honey');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Handle Bee Setup
  const handleBeeSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      await setupBee(password, email || 'bee@honeyandbee.local');
    } catch (err: any) {
      setError(err.message || 'Failed to complete initial setup.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Bee Login
  const handleBeeLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      await loginBee(password);
    } catch (err: any) {
      setError(err.message || 'Invalid password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Honey Onboarding Claim
  const handleHoneyClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await claimHoneyInvite(displayName, avatar);
    } catch (err: any) {
      setError(err.message || 'Failed to claim invitation.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`min-h-screen ${themeClasses.bg} flex flex-col justify-center items-center p-4 sm:p-6 transition-colors duration-300`}>
      {/* Ambient background decoration */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden flex items-center justify-center">
        <div className="w-[500px] h-[500px] bg-rose-200/30 rounded-full blur-3xl -top-24 -left-24 absolute" />
        <div className="w-[450px] h-[450px] bg-amber-200/25 rounded-full blur-3xl -bottom-20 -right-20 absolute" />
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Logo and Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-tr from-amber-400 via-rose-400 to-pink-500 shadow-xl shadow-rose-300/30 mb-4 transform hover:scale-105 transition-transform duration-300">
            <span className="text-4xl select-none">🍯</span>
          </div>
          <h1 className="text-3xl font-bold font-['Playfair_Display',serif] tracking-tight text-stone-900 mb-1.5 flex items-center justify-center gap-2">
            <span>Honey</span>
            <span className="text-rose-500 font-sans font-light">&</span>
            <span>Bee</span>
          </h1>
          <p className="text-sm text-stone-500 max-w-xs mx-auto">
            A private, romantic digital sanctuary created exclusively for two.
          </p>
        </div>

        {/* Card Container */}
        <div className={`${themeClasses.card} rounded-3xl p-6 sm:p-8 shadow-xl shadow-stone-200/40 border ${themeClasses.border} backdrop-blur-xl`}>
          {error && (
            <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200/80 flex items-start gap-3 text-rose-800 text-sm animate-shake">
              <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
              <p className="flex-1">{error}</p>
            </div>
          )}

          {/* MODE 1: Honey Private Invitation Onboarding */}
          {isHoneyInvite ? (
            <div>
              {inviteInfo && !inviteInfo.valid ? (
                <div className="text-center py-4">
                  <div className="w-14 h-14 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-4 text-rose-600">
                    <AlertCircle className="w-7 h-7" />
                  </div>
                  <h2 className="text-lg font-semibold text-stone-900 mb-2">Invitation Unavailable</h2>
                  <p className="text-sm text-stone-500 mb-6">{inviteInfo.error || 'This invitation link is invalid or has expired.'}</p>
                  <a
                    href="/"
                    className="inline-flex items-center justify-center px-5 py-2.5 rounded-2xl bg-stone-900 text-white text-sm font-medium hover:bg-stone-800 transition"
                  >
                    Return to Login
                  </a>
                </div>
              ) : (
                <form onSubmit={handleHoneyClaim} className="space-y-5">
                  <div className="text-center pb-2">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold uppercase tracking-wider mb-2">
                      <Sparkles className="w-3.5 h-3.5" />
                      Special Partner Invite
                    </div>
                    <h2 className="text-xl font-bold text-stone-900">Welcome, Honey 🍯</h2>
                    <p className="text-sm text-stone-500 mt-1">
                      Bee 🐝 has invited you into your private communication haven. No email or phone number required.
                    </p>
                  </div>

                  {/* Name field */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                      Your Display Name
                    </label>
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Honey 🍯"
                      className={`w-full px-4 py-3 rounded-2xl ${themeClasses.inputBg} text-sm focus:outline-none transition font-medium`}
                      required
                    />
                  </div>

                  {/* Avatar selection */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-2">
                      Choose Your Motif
                    </label>
                    <div className="grid grid-cols-4 gap-2.5">
                      {[
                        { id: 'honey', emoji: '🍯', label: 'Honey' },
                        { id: 'rose', emoji: '🌹', label: 'Rose' },
                        { id: 'sparkles', emoji: '✨', label: 'Sparkle' },
                        { id: 'heart', emoji: '💖', label: 'Heart' },
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setAvatar(item.id)}
                          className={`p-3 rounded-2xl border flex flex-col items-center gap-1 transition ${
                            avatar === item.id
                              ? 'border-rose-400 bg-rose-50 shadow-sm scale-105'
                              : 'border-stone-100 bg-stone-50/50 hover:bg-stone-50'
                          }`}
                        >
                          <span className="text-2xl">{item.emoji}</span>
                          <span className="text-[11px] font-medium text-stone-600">{item.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className={`w-full py-3.5 px-6 rounded-2xl ${themeClasses.primary} ${themeClasses.primaryHover} font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-50`}
                    >
                      {isSubmitting ? (
                        <span>Entering our haven...</span>
                      ) : (
                        <>
                          <span>Enter Our Private Space</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : !isInitialized ? (
            /* MODE 2: Bee Initial Setup (First time launch) */
            <form onSubmit={handleBeeSetup} className="space-y-4">
              <div className="text-center pb-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold uppercase tracking-wider mb-2">
                  <Shield className="w-3.5 h-3.5" />
                  Owner Setup (Bee)
                </div>
                <h2 className="text-xl font-bold text-stone-900">Welcome Bee 🐝</h2>
                <p className="text-sm text-stone-500 mt-1">
                  Initialize your private application and set your master password.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                  Owner Email (Private)
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="bee@honeyandbee.local"
                    className={`w-full pl-10 pr-4 py-3 rounded-2xl ${themeClasses.inputBg} text-sm focus:outline-none transition font-medium`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                  Create Master Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className={`w-full pl-10 pr-4 py-3 rounded-2xl ${themeClasses.inputBg} text-sm focus:outline-none transition font-medium`}
                    required
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`w-full py-3.5 px-6 rounded-2xl ${themeClasses.primary} ${themeClasses.primaryHover} font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-50`}
                >
                  {isSubmitting ? (
                    <span>Securing Space...</span>
                  ) : (
                    <>
                      <span>Initialize Honey & Bee</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            /* MODE 3: Bee Login */
            <form onSubmit={handleBeeLogin} className="space-y-4">
              <div className="text-center pb-2">
                <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center mx-auto mb-2 text-2xl">
                  🐝
                </div>
                <h2 className="text-xl font-bold text-stone-900">Welcome Back, Bee</h2>
                <p className="text-sm text-stone-500 mt-1">
                  Enter your password to unlock the private conversation with Honey 🍯.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className={`w-full pl-10 pr-4 py-3 rounded-2xl ${themeClasses.inputBg} text-sm focus:outline-none transition font-medium`}
                    required
                    autoFocus
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`w-full py-3.5 px-6 rounded-2xl ${themeClasses.primary} ${themeClasses.primaryHover} font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-50`}
                >
                  {isSubmitting ? (
                    <span>Unlocking...</span>
                  ) : (
                    <>
                      <span>Unlock Conversation</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Security and privacy guarantee footer */}
        <div className="mt-8 text-center text-xs text-stone-400 flex items-center justify-center gap-4">
          <span className="flex items-center gap-1">
            <Lock className="w-3.5 h-3.5 text-stone-400" />
            Zero Public Directory
          </span>
          <span>•</span>
          <span className="flex items-center gap-1">
            <Heart className="w-3.5 h-3.5 text-rose-400" />
            Exactly 2 Users
          </span>
        </div>
      </div>
    </div>
  );
}
