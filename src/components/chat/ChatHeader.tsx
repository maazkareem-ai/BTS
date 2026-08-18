import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { useTheme } from '../../context/ThemeContext';
import { Phone, Video, Search, Pin, Image as ImageIcon, Settings, Heart, Sparkles } from 'lucide-react';

interface ChatHeaderProps {
  onOpenSettings: () => void;
  onOpenPinned: () => void;
  onOpenMedia: () => void;
}

export function ChatHeader({ onOpenSettings, onOpenPinned, onOpenMedia }: ChatHeaderProps) {
  const { user, partner } = useAuth();
  const { partnerIsTyping, isSearchOpen, setIsSearchOpen, searchQuery, setSearchQuery, messages, initiateCall } = useChat();
  const { themeClasses } = useTheme();

  const partnerName = partner?.displayName || (user?.id === 'bee' ? 'Honey 🍯' : 'Bee 🐝');
  const partnerAvatar = partner?.avatar === 'bee' ? '🐝' : partner?.avatar === 'rose' ? '🌹' : partner?.avatar === 'heart' ? '💖' : '🍯';
  const pinnedCount = messages.filter((m) => m.isPinned && !m.isDeleted).length;

  const formatLastSeen = (isoString?: string) => {
    if (!isoString) return 'Offline';
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMinutes = Math.floor(diffMs / 60000);

    if (diffMinutes < 1) return 'Active just now';
    if (diffMinutes < 60) return `Active ${diffMinutes}m ago`;
    const hours = Math.floor(diffMinutes / 60);
    if (hours < 24) return `Active ${hours}h ago`;
    return `Last seen ${date.toLocaleDateString([], { month: 'short', day: 'numeric' })}`;
  };

  return (
    <header className={`sticky top-0 z-30 ${themeClasses.headerBg} px-4 py-3 sm:px-6 shadow-xs`}>
      <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
        {/* Left: Partner Profile Info */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative shrink-0">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-rose-100 to-amber-100 border border-rose-200/60 flex items-center justify-center text-xl shadow-xs">
              {partnerAvatar}
            </div>
            {partner?.isOnline && (
              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full ring-2 ring-emerald-400/20" />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="text-base font-bold text-stone-900 truncate tracking-tight">{partnerName}</h2>
              <span className="inline-flex items-center px-1.5 py-0.2 rounded-full bg-rose-50 text-rose-600 text-[10px] font-semibold tracking-wide">
                Private
              </span>
            </div>

            <p className="text-xs truncate transition-all">
              {partnerIsTyping ? (
                <span className="text-rose-500 font-semibold flex items-center gap-1 animate-pulse">
                  <Sparkles className="w-3 h-3 shrink-0" />
                  typing love note...
                </span>
              ) : partner?.isOnline ? (
                <span className="text-emerald-600 font-medium flex items-center gap-1">
                  Online
                </span>
              ) : (
                <span className="text-stone-400">
                  {partner?.lastSeen ? formatLastSeen(partner.lastSeen) : 'Last seen recently'}
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Right: Quick Action Controls */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          {/* Audio Call */}
          <button
            type="button"
            onClick={() => initiateCall('audio')}
            title="Start Private Voice Call (WebRTC 1-to-1)"
            className="p-2.5 rounded-2xl text-stone-600 hover:text-rose-600 hover:bg-rose-50/80 transition active:scale-95"
          >
            <Phone className="w-4.5 h-4.5" />
          </button>

          {/* Video Call */}
          <button
            type="button"
            onClick={() => initiateCall('video')}
            title="Start Private Video Call (WebRTC 1-to-1)"
            className="p-2.5 rounded-2xl text-stone-600 hover:text-rose-600 hover:bg-rose-50/80 transition active:scale-95"
          >
            <Video className="w-4.5 h-4.5" />
          </button>

          {/* Pinned Messages Button */}
          <button
            type="button"
            onClick={onOpenPinned}
            title="Pinned Memories"
            className="relative p-2.5 rounded-2xl text-stone-600 hover:text-amber-600 hover:bg-amber-50/80 transition active:scale-95"
          >
            <Pin className="w-4.5 h-4.5" />
            {pinnedCount > 0 && (
              <span className="absolute 1 top-1.5 right-1.5 px-1.2 py-0.2 min-w-[16px] h-4 bg-amber-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-xs">
                {pinnedCount}
              </span>
            )}
          </button>

          {/* Search Toggle */}
          <button
            type="button"
            onClick={() => setIsSearchOpen(!isSearchOpen)}
            title="Search Messages"
            className={`p-2.5 rounded-2xl transition active:scale-95 ${
              isSearchOpen ? 'bg-rose-100 text-rose-700' : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
          >
            <Search className="w-4.5 h-4.5" />
          </button>

          {/* Media Browser */}
          <button
            type="button"
            onClick={onOpenMedia}
            title="Shared Media & Files"
            className="p-2.5 rounded-2xl text-stone-600 hover:text-pink-600 hover:bg-pink-50/80 transition active:scale-95"
          >
            <ImageIcon className="w-4.5 h-4.5" />
          </button>

          {/* Settings */}
          <button
            type="button"
            onClick={onOpenSettings}
            title="Settings & Bee Administration"
            className="p-2.5 rounded-2xl text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition active:scale-95"
          >
            <Settings className="w-4.5 h-4.5" />
          </button>
        </div>
      </div>

      {/* Expandable Search Input Bar */}
      {isSearchOpen && (
        <div className="max-w-4xl mx-auto mt-2.5 pt-2.5 border-t border-rose-100/60 flex items-center gap-2 animate-fadeIn">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search romantic notes, words, media filenames..."
              className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-2xl bg-stone-50 border border-stone-200 focus:outline-none focus:border-rose-300 focus:bg-white transition"
              autoFocus
            />
          </div>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="px-3 py-2 text-xs font-semibold text-stone-500 hover:text-stone-800"
            >
              Clear
            </button>
          )}
        </div>
      )}
    </header>
  );
}
