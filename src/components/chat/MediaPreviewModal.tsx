import React, { useState } from 'react';
import { X, Send, FileText, Check, AlertCircle } from 'lucide-react';
import { api } from '../../services/api';
import { useChat } from '../../context/ChatContext';

interface MediaPreviewModalProps {
  file: File | null;
  onClose: () => void;
  onSendComplete: () => void;
}

export function MediaPreviewModal({ file, onClose, onSendComplete }: MediaPreviewModalProps) {
  const { sendMediaMessage } = useChat();

  const [caption, setCaption] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!file) return null;

  const isImage = file.type.startsWith('image/');
  const isVideo = file.type.startsWith('video/');
  const isAudio = file.type.startsWith('audio/');
  const previewUrl = URL.createObjectURL(file);

  const handleSend = async () => {
    setIsUploading(true);
    setError(null);
    try {
      const uploadRes = await api.uploadMedia(file, file.name);
      let mediaType: 'image' | 'video' | 'audio' | 'document' = 'document';
      if (isImage) mediaType = 'image';
      else if (isVideo) mediaType = 'video';
      else if (isAudio) mediaType = 'audio';

      await sendMediaMessage(mediaType, uploadRes.media, caption);
      onSendComplete();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to upload and send file.');
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-3xl overflow-hidden shadow-2xl flex flex-col border border-rose-100">
        {/* Header */}
        <div className="p-4 border-b border-stone-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-stone-900 truncate">
            {isImage ? 'Preview Photo' : isVideo ? 'Preview Video' : 'Send File'}
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-stone-100 text-stone-500 hover:text-stone-900 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Media Preview Area */}
        <div className="p-4 bg-stone-50 flex items-center justify-center min-h-[220px] max-h-[360px] overflow-hidden">
          {isImage ? (
            <img src={previewUrl} alt="Preview" className="max-h-[320px] object-contain rounded-2xl shadow-xs" />
          ) : isVideo ? (
            <video
              src={previewUrl}
              controls
              onError={(e) => {
                e.preventDefault();
              }}
              className="max-h-[320px] rounded-2xl bg-black"
            />
          ) : isAudio ? (
            <div className="p-6 bg-white rounded-2xl border border-stone-200 text-center">
              <audio
                src={previewUrl}
                controls
                onError={(e) => {
                  e.preventDefault();
                }}
                className="w-full"
              />
              <p className="text-xs text-stone-500 mt-2 font-mono">{file.name}</p>
            </div>
          ) : (
            <div className="p-6 bg-white rounded-2xl border border-stone-200 flex flex-col items-center gap-2 text-center max-w-xs shadow-xs">
              <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl">
                <FileText className="w-8 h-8" />
              </div>
              <p className="text-sm font-semibold text-stone-900 truncate max-w-full">{file.name}</p>
              <p className="text-xs text-stone-400 font-mono">{(file.size / 1024).toFixed(1)} KB</p>
            </div>
          )}
        </div>

        {/* Caption & Controls */}
        <div className="p-4 space-y-3">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Add an optional sweet note or caption..."
            className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-sm focus:outline-none focus:border-rose-300 focus:bg-white transition"
          />

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-2xl text-xs font-semibold text-stone-600 hover:bg-stone-100 transition"
            >
              Cancel
            </button>
            <button
              onClick={handleSend}
              disabled={isUploading}
              className="px-5 py-2 rounded-2xl bg-gradient-to-r from-rose-500 to-pink-500 text-white text-xs font-bold hover:from-rose-600 hover:to-pink-600 transition flex items-center gap-1.5 shadow-sm disabled:opacity-50"
            >
              {isUploading ? (
                <span>Sending...</span>
              ) : (
                <>
                  <span>Send</span>
                  <Send className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
