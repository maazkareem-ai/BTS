import React from 'react';
import { X, Pin, CornerDownRight, Trash2 } from 'lucide-react';
import { useChat } from '../../context/ChatContext';
import { useAuth } from '../../context/AuthContext';

interface PinnedDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onJumpToMessage: (id: string) => void;
}

export function PinnedDrawer({ isOpen, onClose, onJumpToMessage }: PinnedDrawerProps) {
  const { messages, togglePin } = useChat();
  const { user } = useAuth();

  if (!isOpen) return null;

  const pinnedList = messages.filter((m) => m.isPinned && !m.isDeleted);

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex justify-end animate-fadeIn">
      <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-stone-200/80 animate-slideLeft">
        {/* Header */}
        <div className="p-4 border-b border-stone-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-2xl bg-amber-50 text-amber-600">
              <Pin className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-stone-900">Pinned Memories</h3>
              <p className="text-xs text-stone-400">{pinnedList.length} saved moments</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-stone-100 text-stone-400 hover:text-stone-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pinned List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {pinnedList.length === 0 ? (
            <div className="text-center py-16 px-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-3">
                <Pin className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-semibold text-stone-900 mb-1">No Pinned Messages</h4>
              <p className="text-xs text-stone-400">
                Pin special love notes, important reminders, or sweet memories to keep them here.
              </p>
            </div>
          ) : (
            pinnedList.map((msg) => (
              <div
                key={msg.id}
                className="p-3.5 rounded-2xl bg-stone-50/80 border border-stone-200/60 hover:border-amber-300 transition flex flex-col gap-2 group"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-stone-800">
                    {msg.senderId === 'bee' ? 'Bee 🐝' : 'Honey 🍯'}
                  </span>
                  <span className="text-[10px] text-stone-400">
                    {new Date(msg.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                  </span>
                </div>

                <p className="text-xs text-stone-600 line-clamp-3 leading-relaxed">
                  {msg.content || `[${msg.type.toUpperCase()}]`}
                </p>

                <div className="flex items-center justify-between pt-1 border-t border-stone-200/40">
                  <button
                    type="button"
                    onClick={() => {
                      onJumpToMessage(msg.id);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 transition"
                  >
                    <CornerDownRight className="w-3 h-3" />
                    <span>Jump to chat</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => togglePin(msg.id)}
                    className="p-1 rounded-lg text-stone-400 hover:text-rose-600 transition"
                    title="Unpin"
                  >
                    <Pin className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
