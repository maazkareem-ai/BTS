import React from 'react';
import { useChat } from '../../context/ChatContext';
import { useAuth } from '../../context/AuthContext';
import { Star, CornerDownRight, Trash2 } from 'lucide-react';

interface FavoritesViewProps {
  onJumpToMessage: (id: string) => void;
}

export function FavoritesView({ onJumpToMessage }: FavoritesViewProps) {
  const { messages, toggleFavorite } = useChat();
  const { user } = useAuth();

  const favoriteMessages = messages.filter((m) => {
    if (m.isDeleted) return false;
    return user && m.favorites && m.favorites.includes(user.id);
  });

  return (
    <div className="flex-1 flex flex-col h-full bg-white/90 overflow-hidden">
      {/* Header */}
      <div className="p-4 sm:p-6 border-b border-stone-100">
        <div className="flex items-center gap-2 mb-1">
          <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
          <h2 className="text-xl font-bold text-stone-900 font-['Playfair_Display',serif]">Starred Love Notes</h2>
        </div>
        <p className="text-xs text-stone-500">Your personal collection of cherished messages from your private haven.</p>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3">
        {favoriteMessages.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-14 h-14 bg-amber-50 rounded-2xl flex items-center justify-center mx-auto mb-3 text-amber-500">
              <Star className="w-7 h-7" />
            </div>
            <h4 className="text-sm font-semibold text-stone-900 mb-1">No Starred Messages</h4>
            <p className="text-xs text-stone-400">
              Star your favorite words, photos, and moments in chat to save them right here.
            </p>
          </div>
        ) : (
          favoriteMessages.map((msg) => (
            <div
              key={msg.id}
              className="p-4 rounded-3xl bg-stone-50/80 border border-stone-200/70 hover:border-rose-300 transition flex flex-col gap-2.5 shadow-2xs group"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-stone-900">
                  {msg.senderId === 'bee' ? 'Bee 🐝' : 'Honey 🍯'}
                </span>
                <span className="text-[11px] text-stone-400 font-mono">
                  {new Date(msg.createdAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>

              <p className="text-sm text-stone-700 leading-relaxed whitespace-pre-wrap">
                {msg.content || `[${msg.type.toUpperCase()}]`}
              </p>

              <div className="flex items-center justify-between pt-2 border-t border-stone-200/50">
                <button
                  type="button"
                  onClick={() => onJumpToMessage(msg.id)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:text-rose-700 transition"
                >
                  <CornerDownRight className="w-3.5 h-3.5" />
                  <span>Jump to message</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleFavorite(msg.id)}
                  className="px-2.5 py-1 rounded-xl text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition text-xs font-semibold flex items-center gap-1"
                >
                  <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                  <span>Unstar</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
