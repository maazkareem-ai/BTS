export interface StickerPack {
  id: string;
  name: string;
  icon: string;
  stickers: {
    id: string;
    name: string;
    emoji: string;
    text: string;
    bgColor: string;
    textColor: string;
    subtext?: string;
  }[];
}

export const STICKER_PACKS: StickerPack[] = [
  {
    id: 'honey-and-bee',
    name: 'Honey & Bee Sweetness',
    icon: '🍯',
    stickers: [
      { id: 'hb-1', name: 'My Honey', emoji: '🍯', text: 'You are my sweetest honey', bgColor: 'bg-amber-100/90 border-amber-300', textColor: 'text-amber-900', subtext: 'Always & Forever' },
      { id: 'hb-2', name: 'Buzzing Bee', emoji: '🐝', text: 'Buzzing with love for you', bgColor: 'bg-yellow-100/90 border-yellow-300', textColor: 'text-yellow-900', subtext: 'Always thinking of you' },
      { id: 'hb-3', name: 'Sweet Hug', emoji: '🫂', text: 'Sending you the biggest hug', bgColor: 'bg-rose-100/90 border-rose-300', textColor: 'text-rose-900', subtext: 'Hold on tight' },
      { id: 'hb-4', name: 'Forever Us', emoji: '💍', text: 'It was always you', bgColor: 'bg-pink-100/90 border-pink-300', textColor: 'text-pink-900', subtext: 'My whole heart' },
      { id: 'hb-5', name: 'Miss You', emoji: '🥺', text: 'Missing my favorite person', bgColor: 'bg-violet-100/90 border-violet-300', textColor: 'text-violet-900', subtext: 'Come back soon' },
      { id: 'hb-6', name: 'Good Morning', emoji: '☀️', text: 'Good morning my sunshine', bgColor: 'bg-orange-100/90 border-orange-300', textColor: 'text-orange-900', subtext: 'Have a magical day' },
      { id: 'hb-7', name: 'Sweet Dreams', emoji: '🌙', text: 'Sweet dreams my love', bgColor: 'bg-indigo-100/90 border-indigo-300', textColor: 'text-indigo-900', subtext: 'Sleep peacefully' },
      { id: 'hb-8', name: 'Kisses', emoji: '💋', text: 'Million kisses for you', bgColor: 'bg-red-100/90 border-red-300', textColor: 'text-red-900', subtext: 'Muah!' },
    ],
  },
  {
    id: 'love-notes',
    name: 'Love Notes & Dates',
    icon: '💌',
    stickers: [
      { id: 'ln-1', name: 'Date Night', emoji: '🍷', text: 'Date night countdown!', bgColor: 'bg-red-50 border-red-200', textColor: 'text-red-950', subtext: 'Just you & me' },
      { id: 'ln-2', name: 'Coffee Together', emoji: '☕', text: 'Coffee + Cuddles please', bgColor: 'bg-stone-100 border-stone-300', textColor: 'text-stone-800', subtext: 'Warm & cozy' },
      { id: 'ln-3', name: 'Proud of You', emoji: '🌟', text: 'So endlessly proud of you', bgColor: 'bg-emerald-50 border-emerald-200', textColor: 'text-emerald-950', subtext: 'You shine so bright' },
      { id: 'ln-4', name: 'Safe Haven', emoji: '🏡', text: 'You are my safe home', bgColor: 'bg-teal-50 border-teal-200', textColor: 'text-teal-950', subtext: 'Every single day' },
      { id: 'ln-5', name: 'My Favorite', emoji: '💖', text: 'You make everything better', bgColor: 'bg-rose-50 border-rose-200', textColor: 'text-rose-950', subtext: 'Soulmate vibes' },
      { id: 'ln-6', name: 'Movie Night', emoji: '🍿', text: 'Blanket + movie tonight?', bgColor: 'bg-sky-50 border-sky-200', textColor: 'text-sky-950', subtext: 'Ready for snacks' },
    ],
  },
];
