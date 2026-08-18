import React, { useState } from 'react';
import { Smile, Image as ImageIcon, Sparkles, Search, X, Heart } from 'lucide-react';
import { STICKER_PACKS, StickerPack } from '../../utils/stickers';
import { CURATED_GIFS, GIF_CATEGORIES, GifItem } from '../../utils/gifs';

interface EmojiGifStickerPickerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectEmoji: (emoji: string) => void;
  onSelectSticker: (sticker: any) => void;
  onSelectGif: (gifUrl: string) => void;
}

const EMOJI_CATEGORIES = [
  {
    name: 'Love & Romance',
    icon: '💖',
    emojis: ['❤️', '💖', '💕', '💞', '💓', '💗', '💘', '💝', '💟', '😍', '🥰', '😘', '😚', '😙', '😋', '🍯', '🐝', '🌹', '💐', '🌸', '✨', '💍', '💌', '🧸', '💋', '👩‍❤️‍👨', '👩‍❤️‍👩', '👨‍❤️‍👨', '🫂'],
  },
  {
    name: 'Smileys & Expressions',
    icon: '😊',
    emojis: ['😀', '😃', '😄', '😁', '😆', '🥹', '😅', '😂', '🤣', '🙂', '😉', '😌', '😇', '😊', '🤗', '🤭', '🤫', '🤔', '🫡', '🤤', '😴', '😮', '🤩', '🥳', '😎', '🥺', '😢', '😭'],
  },
  {
    name: 'Gestures & Sweet',
    icon: '🙌',
    emojis: ['👋', '🤚', '🖐️', '✋', '🖖', '👌', '🤌', '🤏', '✌️', '🤞', '🫰', '🤟', '🤘', '🤙', '👈', '👉', '👆', '👇', '☝️', '👍', '👎', '✊', '👊', '👏', '🙌', '🫶', '👐', '🤲', '🤝', '🙏'],
  },
  {
    name: 'Food & Treats',
    icon: '🍰',
    emojis: ['🍓', '🍒', '🍎', '🍑', '🥐', '🥞', '🧇', '🧀', '🍔', '🍕', '🍝', '🍣', '🍦', '🍧', '🍨', '🍩', '🍪', '🎂', '🍰', '🧁', '🍫', '🍬', '🍭', '☕', '🍵', '🧃', '🍷', '🥂', '🍾'],
  },
];

export function EmojiGifStickerPicker({
  isOpen,
  onClose,
  onSelectEmoji,
  onSelectSticker,
  onSelectGif,
}: EmojiGifStickerPickerProps) {
  const [activeTab, setActiveTab] = useState<'emoji' | 'gif' | 'sticker'>('emoji');
  const [search, setSearch] = useState('');
  const [selectedGifCategory, setSelectedGifCategory] = useState('All');
  const [selectedStickerPackId, setSelectedStickerPackId] = useState(STICKER_PACKS[0].id);

  if (!isOpen) return null;

  const currentStickerPack = STICKER_PACKS.find((p) => p.id === selectedStickerPackId) || STICKER_PACKS[0];

  // Filter GIFs
  const filteredGifs = CURATED_GIFS.filter((g) => {
    const matchesCategory = selectedGifCategory === 'All' || g.category === selectedGifCategory;
    const matchesSearch = !search.trim() || g.title.toLowerCase().includes(search.toLowerCase().trim());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="absolute bottom-full mb-3 left-0 right-0 sm:left-auto sm:right-6 sm:w-96 h-96 bg-white/95 backdrop-blur-xl rounded-3xl border border-rose-100 shadow-2xl z-40 flex flex-col overflow-hidden animate-slideUp">
      {/* Top Header Tabs */}
      <div className="p-3 border-b border-stone-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-2xl">
          <button
            type="button"
            onClick={() => setActiveTab('emoji')}
            className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
              activeTab === 'emoji' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500 hover:text-stone-900'
            }`}
          >
            Emojis
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('gif')}
            className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
              activeTab === 'gif' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500 hover:text-stone-900'
            }`}
          >
            GIFs
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('sticker')}
            className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
              activeTab === 'sticker' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500 hover:text-stone-900'
            }`}
          >
            Stickers
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-full hover:bg-stone-100 text-stone-400 hover:text-stone-700 transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* TAB 1: EMOJIS */}
      {activeTab === 'emoji' && (
        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {EMOJI_CATEGORIES.map((cat) => (
            <div key={cat.name}>
              <div className="text-[11px] font-bold text-stone-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <span>{cat.icon}</span>
                <span>{cat.name}</span>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {cat.emojis.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => onSelectEmoji(emoji)}
                    className="w-10 h-10 rounded-2xl flex items-center justify-center text-xl hover:bg-rose-50 hover:scale-120 active:scale-95 transition"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: GIFS */}
      {activeTab === 'gif' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Category Chips */}
          <div className="p-2 border-b border-stone-100 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {GIF_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedGifCategory(cat)}
                className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                  selectedGifCategory === cat
                    ? 'bg-rose-500 text-white shadow-2xs'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3 grid grid-cols-2 gap-2">
            {filteredGifs.map((gif) => (
              <div
                key={gif.id}
                onClick={() => onSelectGif(gif.url)}
                className="group relative rounded-2xl overflow-hidden cursor-pointer aspect-video bg-stone-100 hover:ring-2 hover:ring-rose-400 transition"
              >
                <img
                  src={gif.previewUrl}
                  alt={gif.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition"
                  loading="lazy"
                />
                <span className="absolute bottom-1 left-1.5 text-[10px] text-white font-medium bg-black/50 px-1.5 py-0.2 rounded-md backdrop-blur-xs">
                  {gif.title}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: STICKERS */}
      {activeTab === 'sticker' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Sticker Pack Selector */}
          <div className="p-2 border-b border-stone-100 flex items-center gap-2">
            {STICKER_PACKS.map((pack) => (
              <button
                key={pack.id}
                type="button"
                onClick={() => setSelectedStickerPackId(pack.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-2xl text-xs font-bold transition ${
                  selectedStickerPackId === pack.id
                    ? 'bg-rose-50 text-rose-700 border border-rose-200 shadow-2xs'
                    : 'bg-stone-50 text-stone-600 hover:bg-stone-100 border border-transparent'
                }`}
              >
                <span>{pack.icon}</span>
                <span>{pack.name}</span>
              </button>
            ))}
          </div>

          {/* Sticker Items Grid */}
          <div className="flex-1 overflow-y-auto p-3 grid grid-cols-2 gap-2.5">
            {currentStickerPack.stickers.map((sticker) => (
              <button
                key={sticker.id}
                type="button"
                onClick={() => onSelectSticker(sticker)}
                className={`p-3 rounded-2xl border ${sticker.bgColor} hover:scale-102 active:scale-95 transition text-left flex flex-col items-center justify-center shadow-xs`}
              >
                <span className="text-3xl mb-1">{sticker.emoji}</span>
                <p className={`text-xs font-bold text-center leading-tight ${sticker.textColor}`}>
                  {sticker.text}
                </p>
                {sticker.subtext && (
                  <span className={`text-[10px] opacity-75 mt-0.5 ${sticker.textColor}`}>
                    {sticker.subtext}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
