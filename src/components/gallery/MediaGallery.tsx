import React, { useState } from 'react';
import { useChat } from '../../context/ChatContext';
import { Image, Video, Mic, FileText, Sparkles, Download, CornerDownRight, Play, Pause, ExternalLink } from 'lucide-react';
import { MessageType } from '../../types';

interface MediaGalleryProps {
  onOpenLightbox: (url: string, type: 'image' | 'video', title?: string) => void;
  onJumpToMessage: (id: string) => void;
}

export function MediaGallery({ onOpenLightbox, onJumpToMessage }: MediaGalleryProps) {
  const { messages } = useChat();
  const [filter, setFilter] = useState<'all' | 'image' | 'video' | 'audio' | 'document' | 'sticker'>('all');

  const mediaMessages = messages.filter((m) => {
    if (m.isDeleted) return false;
    if (filter === 'all') return ['image', 'video', 'audio', 'document', 'sticker', 'gif'].includes(m.type);
    if (filter === 'sticker') return m.type === 'sticker' || m.type === 'gif';
    return m.type === filter;
  });

  return (
    <div className="flex-1 flex flex-col h-full bg-white/90 overflow-hidden">
      {/* Header with Filter Pills */}
      <div className="p-4 sm:p-6 border-b border-stone-100 flex flex-col gap-3">
        <div>
          <h2 className="text-xl font-bold text-stone-900 font-['Playfair_Display',serif]">Shared Memories & Media</h2>
          <p className="text-xs text-stone-500">Every sweet picture, voice note, and file shared between Honey & Bee.</p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
          {[
            { id: 'all', label: 'All Media', icon: Sparkles },
            { id: 'image', label: 'Photos', icon: Image },
            { id: 'video', label: 'Videos', icon: Video },
            { id: 'audio', label: 'Voice Notes', icon: Mic },
            { id: 'document', label: 'Documents', icon: FileText },
            { id: 'sticker', label: 'Stickers & GIFs', icon: Sparkles },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id as any)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                  filter === tab.id
                    ? 'bg-rose-500 text-white shadow-xs'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Media Grid */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        {mediaMessages.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-14 h-14 bg-rose-50 rounded-2xl flex items-center justify-center mx-auto mb-3 text-rose-500">
              <Image className="w-7 h-7" />
            </div>
            <h4 className="text-sm font-semibold text-stone-900 mb-1">No media shared yet</h4>
            <p className="text-xs text-stone-400">
              Send photos, voice notes, or sweet videos in your conversation to fill this space!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {mediaMessages.map((msg) => (
              <div
                key={msg.id}
                className="group relative rounded-2xl overflow-hidden bg-stone-50 border border-stone-200/60 aspect-square flex flex-col justify-between shadow-2xs hover:shadow-md transition"
              >
                {/* Visual Representation */}
                {msg.type === 'image' && msg.media ? (
                  <img
                    src={msg.media.url}
                    alt={msg.media.filename}
                    referrerPolicy="no-referrer"
                    onClick={() => onOpenLightbox(msg.media!.url, 'image', msg.content)}
                    className="w-full h-full object-cover cursor-pointer group-hover:scale-105 transition duration-300"
                  />
                ) : msg.type === 'video' && msg.media ? (
                  <div
                    onClick={() => onOpenLightbox(msg.media!.url, 'video', msg.content)}
                    className="w-full h-full bg-black flex items-center justify-center cursor-pointer relative"
                  >
                    <video
                      src={msg.media.url}
                      preload="metadata"
                      onError={(e) => {
                        e.preventDefault();
                      }}
                      className="w-full h-full object-cover opacity-80"
                    />
                    <div className="absolute w-10 h-10 rounded-full bg-white/30 backdrop-blur-xs flex items-center justify-center text-white">
                      <Play className="w-5 h-5 ml-0.5 fill-current" />
                    </div>
                  </div>
                ) : msg.type === 'audio' && msg.media ? (
                  <div className="w-full h-full p-4 bg-gradient-to-br from-rose-50 to-pink-50 flex flex-col items-center justify-center text-center gap-2">
                    <div className="w-10 h-10 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-xs">
                      <Mic className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-rose-900">Voice Note</span>
                    <audio
                      src={msg.media.url}
                      preload="none"
                      controls
                      onError={(e) => {
                        e.preventDefault();
                      }}
                      className="w-full h-7 mt-1"
                    />
                  </div>
                ) : msg.type === 'document' && msg.media ? (
                  <div className="w-full h-full p-4 bg-stone-100 flex flex-col items-center justify-center text-center gap-2">
                    <FileText className="w-8 h-8 text-amber-600" />
                    <span className="text-xs font-semibold text-stone-800 truncate max-w-full">{msg.media.filename}</span>
                    <a
                      href={msg.media.url}
                      download={msg.media.filename}
                      className="px-2.5 py-1 rounded-xl bg-white border border-stone-200 text-[10px] font-bold text-stone-700 hover:bg-stone-50 flex items-center gap-1 shadow-2xs"
                    >
                      <Download className="w-3 h-3" />
                      <span>Download</span>
                    </a>
                  </div>
                ) : (
                  <div className="w-full h-full p-4 bg-rose-50 flex flex-col items-center justify-center text-center gap-2">
                    <span className="text-3xl">🍯</span>
                    <span className="text-xs font-bold text-rose-900">{msg.type.toUpperCase()}</span>
                  </div>
                )}

                {/* Hover overlay with jump to message */}
                <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/70 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition flex items-center justify-between text-white">
                  <span className="text-[10px] truncate max-w-[80px]">
                    {new Date(msg.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                  </span>
                  <button
                    type="button"
                    onClick={() => onJumpToMessage(msg.id)}
                    className="p-1 rounded-lg bg-white/20 hover:bg-white/40 text-white text-[10px] flex items-center gap-1 backdrop-blur-xs font-semibold"
                  >
                    <CornerDownRight className="w-3 h-3" />
                    <span>View in chat</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
