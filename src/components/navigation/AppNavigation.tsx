import React from 'react';
import { MessageCircle, Image as ImageIcon, Star, Settings, Heart, Pin } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';

interface AppNavigationProps {
  currentView: 'chat' | 'media' | 'favorites';
  onSelectView: (view: 'chat' | 'media' | 'favorites') => void;
  onOpenSettings: () => void;
  onOpenPinned: () => void;
}

export function AppNavigation({ currentView, onSelectView, onOpenSettings, onOpenPinned }: AppNavigationProps) {
  const { user, partner } = useAuth();
  const { messages } = useChat();

  const userAvatar = user?.avatar === 'bee' ? '🐝' : user?.avatar === 'rose' ? '🌹' : user?.avatar === 'heart' ? '💖' : '🍯';
  const pinnedCount = messages.filter((m) => m.isPinned && !m.isDeleted).length;
  const favoriteCount = messages.filter((m) => user && m.favorites && m.favorites.includes(user.id) && !m.isDeleted).length;

  return (
    <>
      {/* DESKTOP LEFT SIDEBAR */}
      <aside className="hidden md:flex flex-col items-center justify-between w-20 py-6 bg-white/85 backdrop-blur-md border-r border-stone-200/70 z-20 shrink-0 select-none">
        {/* Top Logo / App Icon */}
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-rose-500 to-amber-400 flex items-center justify-center text-2xl shadow-md shadow-rose-300/30">
            🍯
          </div>

          <div className="w-8 h-px bg-stone-200/80 my-1" />
        </div>

        {/* Navigation Items */}
        <nav className="flex flex-col items-center gap-2">
          {/* Chat Tab */}
          <button
            type="button"
            onClick={() => onSelectView('chat')}
            title="Private Chat"
            className={`p-3 rounded-2xl transition active:scale-95 relative ${
              currentView === 'chat'
                ? 'bg-rose-500 text-white shadow-md shadow-rose-400/20'
                : 'text-stone-400 hover:text-stone-900 hover:bg-stone-100'
            }`}
          >
            <MessageCircle className="w-5 h-5" />
          </button>

          {/* Media Gallery Tab */}
          <button
            type="button"
            onClick={() => onSelectView('media')}
            title="Media Gallery"
            className={`p-3 rounded-2xl transition active:scale-95 ${
              currentView === 'media'
                ? 'bg-rose-500 text-white shadow-md shadow-rose-400/20'
                : 'text-stone-400 hover:text-stone-900 hover:bg-stone-100'
            }`}
          >
            <ImageIcon className="w-5 h-5" />
          </button>

          {/* Favorites Tab */}
          <button
            type="button"
            onClick={() => onSelectView('favorites')}
            title="Starred Love Notes"
            className={`p-3 rounded-2xl transition active:scale-95 relative ${
              currentView === 'favorites'
                ? 'bg-rose-500 text-white shadow-md shadow-rose-400/20'
                : 'text-stone-400 hover:text-amber-600 hover:bg-stone-100'
            }`}
          >
            <Star className="w-5 h-5" />
            {favoriteCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-400" />
            )}
          </button>

          {/* Pinned Quick Open */}
          <button
            type="button"
            onClick={onOpenPinned}
            title="Pinned Memories"
            className="p-3 rounded-2xl text-stone-400 hover:text-amber-600 hover:bg-stone-100 transition active:scale-95 relative"
          >
            <Pin className="w-5 h-5" />
            {pinnedCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-500" />
            )}
          </button>
        </nav>

        {/* Bottom Profile / Settings */}
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={onOpenSettings}
            title="Settings & Bee Admin"
            className="p-3 rounded-2xl text-stone-400 hover:text-stone-900 hover:bg-stone-100 transition active:scale-95"
          >
            <Settings className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            title={`${user?.displayName || 'You'} (${user?.role})`}
            className="w-10 h-10 rounded-2xl bg-stone-100 border border-stone-200 flex items-center justify-center text-lg hover:scale-105 transition"
          >
            {userAvatar}
          </button>
        </div>
      </aside>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-lg border-t border-stone-200/80 px-4 py-2 flex items-center justify-around shadow-lg select-none">
        <button
          type="button"
          onClick={() => onSelectView('chat')}
          className={`p-2.5 rounded-2xl flex flex-col items-center gap-0.5 text-xs transition ${
            currentView === 'chat' ? 'text-rose-600 font-bold' : 'text-stone-400'
          }`}
        >
          <MessageCircle className="w-5 h-5" />
          <span className="text-[10px]">Chat</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectView('media')}
          className={`p-2.5 rounded-2xl flex flex-col items-center gap-0.5 text-xs transition ${
            currentView === 'media' ? 'text-rose-600 font-bold' : 'text-stone-400'
          }`}
        >
          <ImageIcon className="w-5 h-5" />
          <span className="text-[10px]">Media</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectView('favorites')}
          className={`p-2.5 rounded-2xl flex flex-col items-center gap-0.5 text-xs transition ${
            currentView === 'favorites' ? 'text-amber-600 font-bold' : 'text-stone-400'
          }`}
        >
          <Star className="w-5 h-5" />
          <span className="text-[10px]">Starred</span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="p-2.5 rounded-2xl flex flex-col items-center gap-0.5 text-xs text-stone-400 hover:text-stone-800 transition"
        >
          <Settings className="w-5 h-5" />
          <span className="text-[10px]">Settings</span>
        </button>
      </div>
    </>
  );
}
