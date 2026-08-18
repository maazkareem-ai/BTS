export interface GifItem {
  id: string;
  title: string;
  url: string;
  previewUrl: string;
  category: string;
}

export const GIF_CATEGORIES = ['All', 'Love', 'Hugs', 'Kisses', 'Cute', 'Miss You', 'Morning', 'Night'];

export const CURATED_GIFS: GifItem[] = [
  {
    id: 'gif-love-1',
    title: 'Cute Love Heart',
    url: 'https://images.unsplash.com/photo-1518199266791-5375a83190b7?w=600&auto=format&fit=crop&q=80',
    previewUrl: 'https://images.unsplash.com/photo-1518199266791-5375a83190b7?w=300&auto=format&fit=crop&q=60',
    category: 'Love',
  },
  {
    id: 'gif-love-2',
    title: 'Golden Honey Jar Sparkles',
    url: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=600&auto=format&fit=crop&q=80',
    previewUrl: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=300&auto=format&fit=crop&q=60',
    category: 'Love',
  },
  {
    id: 'gif-hug-1',
    title: 'Warm Sunset Embrace',
    url: 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?w=600&auto=format&fit=crop&q=80',
    previewUrl: 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?w=300&auto=format&fit=crop&q=60',
    category: 'Hugs',
  },
  {
    id: 'gif-kiss-1',
    title: 'Sweet Rose Bouquet',
    url: 'https://images.unsplash.com/photo-1526047932273-341f2a7631f9?w=600&auto=format&fit=crop&q=80',
    previewUrl: 'https://images.unsplash.com/photo-1526047932273-341f2a7631f9?w=300&auto=format&fit=crop&q=60',
    category: 'Kisses',
  },
  {
    id: 'gif-cute-1',
    title: 'Cozy Morning Coffee',
    url: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600&auto=format&fit=crop&q=80',
    previewUrl: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=300&auto=format&fit=crop&q=60',
    category: 'Morning',
  },
  {
    id: 'gif-night-1',
    title: 'Romantic Starlit Sky',
    url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=600&auto=format&fit=crop&q=80',
    previewUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=300&auto=format&fit=crop&q=60',
    category: 'Night',
  },
  {
    id: 'gif-miss-1',
    title: 'Rainy Window Thoughtful',
    url: 'https://images.unsplash.com/photo-1519692933481-e162a57d6721?w=600&auto=format&fit=crop&q=80',
    previewUrl: 'https://images.unsplash.com/photo-1519692933481-e162a57d6721?w=300&auto=format&fit=crop&q=60',
    category: 'Miss You',
  },
  {
    id: 'gif-cute-2',
    title: 'Sweet Honeycomb Pattern',
    url: 'https://images.unsplash.com/photo-1587049352851-8d4e89133924?w=600&auto=format&fit=crop&q=80',
    previewUrl: 'https://images.unsplash.com/photo-1587049352851-8d4e89133924?w=300&auto=format&fit=crop&q=60',
    category: 'Cute',
  },
];
