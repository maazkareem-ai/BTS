import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme, ThemeType } from '../../context/ThemeContext';
import { api } from '../../services/api';
import { Invitation, Session } from '../../types';
import {
  X,
  User,
  Shield,
  Palette,
  Volume2,
  Lock,
  LogOut,
  Copy,
  Check,
  Trash2,
  Sparkles,
  Link,
  Clock,
  KeyRound,
  AlertTriangle,
} from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const { user, partner, settings, updateProfile, updateSettings, logout } = useAuth();
  const { theme, setTheme, soundEnabled, setSoundEnabled } = useTheme();

  const isBee = user?.role === 'owner';

  // Profile Form State
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [customStatus, setCustomStatus] = useState(user?.customStatus || '');
  const [avatar, setAvatar] = useState(user?.avatar || 'honey');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);

  // Bee Invitation Generator State
  const [expiresInHours, setExpiresInHours] = useState(168);
  const [generatedInviteUrl, setGeneratedInviteUrl] = useState<string | null>(null);
  const [invitesList, setInvitesList] = useState<Invitation[]>([]);
  const [sessionsList, setSessionsList] = useState<Session[]>([]);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isLoadingAdmin, setIsLoadingAdmin] = useState(false);

  // Settings Toggles
  const [readReceipts, setReadReceipts] = useState(settings?.readReceiptsEnabled ?? true);
  const [onlinePresence, setOnlinePresence] = useState(settings?.onlineStatusEnabled ?? true);
  const [lastSeen, setLastSeen] = useState(settings?.lastSeenEnabled ?? true);

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName);
      setCustomStatus(user.customStatus || '');
      setAvatar(user.avatar);
    }
  }, [user]);

  // Load Bee Admin Data
  useEffect(() => {
    if (isOpen && isBee) {
      loadAdminData();
    }
  }, [isOpen, isBee]);

  const loadAdminData = async () => {
    setIsLoadingAdmin(true);
    try {
      const [invRes, sessRes] = await Promise.all([api.getInvites(), api.getSessions()]);
      setInvitesList(invRes.invites || []);
      setSessionsList(sessRes.sessions || []);
    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setIsLoadingAdmin(false);
    }
  };

  if (!isOpen) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      await updateProfile({ displayName, customStatus, avatar });
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 2000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleGenerateInvite = async () => {
    try {
      const res = await api.generateInvite(expiresInHours);
      const fullUrl = `${window.location.origin}${res.inviteUrl}`;
      setGeneratedInviteUrl(fullUrl);
      loadAdminData();
    } catch (err) {
      console.error('Failed to generate invite:', err);
    }
  };

  const handleCopyInviteLink = () => {
    if (!generatedInviteUrl) return;
    navigator.clipboard.writeText(generatedInviteUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleRevokeInvite = async (id: string) => {
    try {
      await api.revokeInvite(id);
      loadAdminData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleRevokeSession = async (id: string) => {
    try {
      await api.revokeSession(id);
      loadAdminData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleRevokeHoneyAccess = async () => {
    if (confirm("Revoke Honey's active sessions? Honey will need a new invitation link to rejoin.")) {
      try {
        await api.revokeHoneyAccess();
        loadAdminData();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleToggleSetting = async (key: 'readReceiptsEnabled' | 'onlineStatusEnabled' | 'lastSeenEnabled', val: boolean) => {
    if (key === 'readReceiptsEnabled') setReadReceipts(val);
    if (key === 'onlineStatusEnabled') setOnlinePresence(val);
    if (key === 'lastSeenEnabled') setLastSeen(val);
    await updateSettings({ [key]: val });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
      <div className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-stone-100 max-h-[90vh] flex flex-col overflow-hidden animate-scaleIn">
        {/* Modal Header */}
        <div className="p-5 border-b border-stone-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-2xl bg-rose-50 text-rose-600">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-stone-900">Sanctuary Settings</h3>
              <p className="text-xs text-stone-400">Honey & Bee Private Space Controls</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-stone-100 text-stone-400 hover:text-stone-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* SECTION 1: PROFILE */}
          <div className="p-5 rounded-3xl bg-stone-50/80 border border-stone-200/60 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
              <User className="w-4 h-4 text-rose-500" />
              <span>Your Identity</span>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-stone-500 uppercase tracking-wider mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-white border border-stone-200 text-sm focus:outline-none focus:border-rose-400 font-medium"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-500 uppercase tracking-wider mb-1">
                  Romantic Custom Status
                </label>
                <input
                  type="text"
                  value={customStatus}
                  onChange={(e) => setCustomStatus(e.target.value)}
                  placeholder="e.g. Always thinking of you"
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-white border border-stone-200 text-sm focus:outline-none focus:border-rose-400"
                />
              </div>

              {/* Motif selector */}
              <div>
                <label className="block text-[11px] font-semibold text-stone-500 uppercase tracking-wider mb-1.5">
                  Motif Avatar
                </label>
                <div className="flex items-center gap-2">
                  {[
                    { id: 'bee', emoji: '🐝' },
                    { id: 'honey', emoji: '🍯' },
                    { id: 'rose', emoji: '🌹' },
                    { id: 'heart', emoji: '💖' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setAvatar(m.id)}
                      className={`w-11 h-11 rounded-2xl border text-xl flex items-center justify-center transition ${
                        avatar === m.id
                          ? 'border-rose-500 bg-rose-50 scale-105 shadow-2xs'
                          : 'border-stone-200 bg-white hover:bg-stone-50'
                      }`}
                    >
                      {m.emoji}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                {profileSuccess && (
                  <span className="text-xs text-emerald-600 font-bold flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Saved!
                  </span>
                )}
                <button
                  type="submit"
                  disabled={isSavingProfile}
                  className="ml-auto px-4 py-2 rounded-2xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold transition"
                >
                  {isSavingProfile ? 'Saving...' : 'Update Profile'}
                </button>
              </div>
            </form>
          </div>

          {/* SECTION 2: BEE INVITATION SYSTEM (BEE ONLY) */}
          {isBee && (
            <div className="p-5 rounded-3xl bg-amber-50/70 border border-amber-200/80 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-amber-950">
                  <Shield className="w-4 h-4 text-amber-600" />
                  <span>Bee Owner Administration & Honey Invite</span>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-200 text-amber-900">
                  Owner
                </span>
              </div>

              <p className="text-xs text-amber-900/80 leading-relaxed">
                Honey does not need an email or phone number. Generate a secure, single-use cryptographic invitation link and send it directly to Honey.
              </p>

              {/* Generate New Invite */}
              <div className="flex flex-col sm:flex-row items-center gap-2 pt-1">
                <select
                  value={expiresInHours}
                  onChange={(e) => setExpiresInHours(parseInt(e.target.value))}
                  className="w-full sm:w-auto px-3.5 py-2 rounded-2xl bg-white border border-amber-300 text-xs font-semibold text-stone-800 focus:outline-none"
                >
                  <option value={24}>Expires in 24 Hours</option>
                  <option value={168}>Expires in 7 Days</option>
                  <option value={720}>Expires in 30 Days</option>
                  <option value={8760}>Expires in 1 Year</option>
                </select>

                <button
                  type="button"
                  onClick={handleGenerateInvite}
                  className="w-full sm:w-auto px-4 py-2 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <Link className="w-3.5 h-3.5" />
                  <span>Generate Invitation Link</span>
                </button>
              </div>

              {/* Generated Invite Box */}
              {generatedInviteUrl && (
                <div className="p-3.5 rounded-2xl bg-white border border-amber-300/80 space-y-2 animate-fadeIn">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-amber-900">Honey's Private Invitation Link:</span>
                    <span className="text-[10px] text-amber-600 font-mono">Ready to Send</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={generatedInviteUrl}
                      className="flex-1 px-3 py-1.5 rounded-xl bg-stone-50 border border-stone-200 text-xs font-mono text-stone-700 select-all"
                    />
                    <button
                      type="button"
                      onClick={handleCopyInviteLink}
                      className="px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold transition flex items-center gap-1 shrink-0"
                    >
                      {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedLink ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Active Invitations List */}
              {invitesList.length > 0 && (
                <div className="space-y-2 pt-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-900">
                    Existing Invitations ({invitesList.length})
                  </span>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                    {invitesList.map((inv) => (
                      <div
                        key={inv.id}
                        className="p-2.5 rounded-xl bg-white border border-amber-200/80 text-xs flex items-center justify-between"
                      >
                        <div>
                          <span
                            className={`font-semibold px-1.5 py-0.2 rounded-md text-[10px] uppercase ${
                              inv.status === 'active'
                                ? 'bg-emerald-100 text-emerald-800'
                                : inv.status === 'used'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {inv.status}
                          </span>
                          <span className="text-[11px] text-stone-400 ml-2 font-mono">
                            Expires: {new Date(inv.expiresAt).toLocaleDateString()}
                          </span>
                        </div>
                        {inv.status === 'active' && (
                          <button
                            type="button"
                            onClick={() => handleRevokeInvite(inv.id)}
                            className="text-[11px] text-rose-600 hover:underline font-semibold"
                          >
                            Revoke
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Emergency Access Control */}
              <div className="pt-2 border-t border-amber-200/60 flex items-center justify-between">
                <span className="text-xs text-amber-900">Emergency Access Revocation</span>
                <button
                  type="button"
                  onClick={handleRevokeHoneyAccess}
                  className="px-3 py-1.5 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-700 text-xs font-bold transition flex items-center gap-1"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Revoke Honey Sessions</span>
                </button>
              </div>
            </div>
          )}

          {/* SECTION 3: THEMES & APPEARANCE */}
          <div className="p-5 rounded-3xl bg-stone-50/80 border border-stone-200/60 space-y-3.5">
            <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
              <Palette className="w-4 h-4 text-pink-500" />
              <span>Theme & Ambiance</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {[
                { id: 'honey-rose', name: 'Honey Rose', desc: 'Warm cream & romantic pink', preview: 'from-rose-400 to-amber-300' },
                { id: 'soft-blush', name: 'Soft Blush', desc: 'Delicate floral pink tones', preview: 'from-pink-400 to-rose-300' },
                { id: 'warm-cream', name: 'Warm Cream', desc: 'Cozy golden honey aesthetic', preview: 'from-amber-500 to-yellow-300' },
                { id: 'midnight-love', name: 'Midnight Love', desc: 'Romantic deep dark mode', preview: 'from-purple-900 to-rose-900' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTheme(t.id as ThemeType)}
                  className={`p-3 rounded-2xl border text-left flex flex-col gap-1 transition ${
                    theme === t.id
                      ? 'border-rose-500 bg-white ring-2 ring-rose-200 shadow-xs'
                      : 'border-stone-200 bg-white/60 hover:bg-white'
                  }`}
                >
                  <div className={`w-full h-3 rounded-full bg-gradient-to-r ${t.preview} mb-1`} />
                  <span className="text-xs font-bold text-stone-900">{t.name}</span>
                  <span className="text-[10px] text-stone-400 leading-tight">{t.desc}</span>
                </button>
              ))}
            </div>

            {/* Sound Toggle */}
            <div className="flex items-center justify-between pt-2 border-t border-stone-200/40">
              <div className="flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-stone-500" />
                <span className="text-xs font-semibold text-stone-800">Pleasant Sound Chimes</span>
              </div>
              <button
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`w-11 h-6 rounded-full transition-colors relative ${
                  soundEnabled ? 'bg-rose-500' : 'bg-stone-300'
                }`}
              >
                <span
                  className={`block w-4 h-4 bg-white rounded-full transition-transform absolute top-1 ${
                    soundEnabled ? 'right-1' : 'left-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* SECTION 4: PRIVACY */}
          <div className="p-5 rounded-3xl bg-stone-50/80 border border-stone-200/60 space-y-3.5">
            <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
              <Lock className="w-4 h-4 text-teal-600" />
              <span>Privacy Controls</span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-stone-800">Read Receipts (✓✓)</p>
                  <p className="text-[11px] text-stone-400">Let each other know when messages are read</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleSetting('readReceiptsEnabled', !readReceipts)}
                  className={`w-11 h-6 rounded-full transition-colors relative ${
                    readReceipts ? 'bg-rose-500' : 'bg-stone-300'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 bg-white rounded-full transition-transform absolute top-1 ${
                      readReceipts ? 'right-1' : 'left-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-stone-800">Live Presence</p>
                  <p className="text-[11px] text-stone-400">Display online green indicator</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleSetting('onlineStatusEnabled', !onlinePresence)}
                  className={`w-11 h-6 rounded-full transition-colors relative ${
                    onlinePresence ? 'bg-rose-500' : 'bg-stone-300'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 bg-white rounded-full transition-transform absolute top-1 ${
                      onlinePresence ? 'right-1' : 'left-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* SECTION 5: SIGN OUT */}
          <div className="pt-2 flex justify-between items-center">
            <span className="text-[11px] text-stone-400">Honey & Bee • Two-Person Space</span>
            <button
              type="button"
              onClick={logout}
              className="px-4 py-2 rounded-2xl bg-stone-100 hover:bg-rose-50 text-stone-700 hover:text-rose-600 text-xs font-bold transition flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
