import React from 'react';
import { X, Download, ExternalLink } from 'lucide-react';

interface LightboxModalProps {
  media: { url: string; type: 'image' | 'video'; title?: string } | null;
  onClose: () => void;
}

export function LightboxModal({ media, onClose }: LightboxModalProps) {
  if (!media) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-fadeIn">
      {/* Top Bar */}
      <div className="w-full max-w-5xl flex items-center justify-between text-white pb-3">
        <span className="text-xs font-semibold truncate opacity-80">{media.title || 'Private Media'}</span>
        <div className="flex items-center gap-2">
          <a
            href={media.url}
            download="honey-bee-media"
            target="_blank"
            rel="noreferrer"
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition"
            title="Download full resolution"
          >
            <Download className="w-4.5 h-4.5" />
          </a>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Media Content */}
      <div className="relative max-w-5xl max-h-[85vh] flex items-center justify-center overflow-hidden rounded-2xl">
        {media.type === 'image' ? (
          <img
            src={media.url}
            alt={media.title || 'Media'}
            referrerPolicy="no-referrer"
            className="max-h-[85vh] max-w-full object-contain rounded-2xl shadow-2xl"
          />
        ) : (
          <video
            src={media.url}
            controls
            autoPlay
            playsInline
            onError={(e) => {
              e.preventDefault();
            }}
            className="max-h-[85vh] max-w-full rounded-2xl bg-black shadow-2xl"
          />
        )}
      </div>

      {media.title && (
        <p className="mt-3 text-sm text-white/90 font-medium text-center max-w-lg bg-black/40 px-4 py-1.5 rounded-full">
          {media.title}
        </p>
      )}
    </div>
  );
}
