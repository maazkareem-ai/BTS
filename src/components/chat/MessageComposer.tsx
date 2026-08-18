import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Paperclip,
  Smile,
  Mic,
  Camera,
  Image as ImageIcon,
  FileText,
  X,
  Sparkles,
  Heart,
  CornerDownRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { useTheme } from '../../context/ThemeContext';
import { VoiceRecorder } from './VoiceRecorder';
import { CameraModal } from './CameraModal';
import { MediaPreviewModal } from './MediaPreviewModal';
import { EmojiGifStickerPicker } from './EmojiGifStickerPicker';

export function MessageComposer() {
  const { user } = useAuth();
  const { sendMessage, sendStickerMessage, sendGifMessage, replyingTo, setReplyingTo, emitTyping } = useChat();
  const { themeClasses } = useTheme();

  const [text, setText] = useState('');
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isEmojiPickerOpen, setIsEmojiPickerOpen] = useState(false);
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [selectedFileForPreview, setSelectedFileForPreview] = useState<File | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Auto resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [text]);

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    if (e.target.value.length > 0) {
      emitTyping(true);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSend = async () => {
    if (!text.trim()) return;
    const content = text;
    setText('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    await sendMessage(content);
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFileForPreview(file);
      setShowAttachMenu(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSelectEmoji = (emoji: string) => {
    setText((prev) => prev + emoji);
    textareaRef.current?.focus();
  };

  const handleSelectSticker = async (sticker: any) => {
    setIsEmojiPickerOpen(false);
    await sendStickerMessage(sticker);
  };

  const handleSelectGif = async (gifUrl: string) => {
    setIsEmojiPickerOpen(false);
    await sendGifMessage(gifUrl);
  };

  return (
    <footer className="sticky bottom-0 z-20 px-4 py-3 sm:px-6 bg-gradient-to-t from-stone-100/90 via-white/80 to-transparent backdrop-blur-md">
      <div className="max-w-4xl mx-auto relative">
        {/* Quoted Reply Banner */}
        {replyingTo && (
          <div className="mb-2 p-2.5 rounded-2xl bg-white border border-rose-200/80 shadow-xs flex items-center justify-between gap-2 animate-slideUp">
            <div className="flex items-center gap-2 min-w-0">
              <div className="p-1 rounded-lg bg-rose-50 text-rose-600">
                <CornerDownRight className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-rose-600 truncate">
                  Replying to {replyingTo.senderId === 'bee' ? 'Bee 🐝' : 'Honey 🍯'}
                </p>
                <p className="text-xs text-stone-500 truncate font-normal">
                  {replyingTo.isDeleted ? 'This message was deleted' : replyingTo.content || `[${replyingTo.type}]`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setReplyingTo(null)}
              className="p-1 text-stone-400 hover:text-stone-700 rounded-full hover:bg-stone-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* VOICE RECORDER OVERLAY */}
        {isRecordingVoice ? (
          <VoiceRecorder
            onCancel={() => setIsRecordingVoice(false)}
            onSendComplete={() => setIsRecordingVoice(false)}
          />
        ) : (
          /* REGULAR MESSAGE COMPOSER */
          <div className="flex items-end gap-2">
            {/* Action Buttons Left */}
            <div className="flex items-center gap-0.5 pb-1">
              {/* Attachment Button */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowAttachMenu(!showAttachMenu)}
                  title="Attach media or files"
                  className="p-2.5 rounded-2xl bg-white shadow-xs border border-stone-200/80 text-stone-500 hover:text-stone-900 hover:bg-stone-50 transition active:scale-95"
                >
                  <Paperclip className="w-4.5 h-4.5" />
                </button>

                {/* Attachment Dropdown */}
                {showAttachMenu && (
                  <div className="absolute bottom-full mb-2 left-0 z-40 w-44 rounded-2xl bg-white shadow-xl border border-stone-100 p-1 text-xs font-medium text-stone-700 animate-slideUp">
                    <button
                      type="button"
                      onClick={() => {
                        fileInputRef.current?.click();
                        setShowAttachMenu(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-rose-50 hover:text-rose-600 transition"
                    >
                      <ImageIcon className="w-4 h-4 text-rose-500" />
                      <span>Photos & Videos</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        fileInputRef.current?.click();
                        setShowAttachMenu(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-amber-50 hover:text-amber-600 transition"
                    >
                      <FileText className="w-4 h-4 text-amber-500" />
                      <span>Document / File</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Camera Trigger */}
              <button
                type="button"
                onClick={() => setIsCameraOpen(true)}
                title="Live camera & photo"
                className="p-2.5 rounded-2xl bg-white shadow-xs border border-stone-200/80 text-stone-500 hover:text-rose-600 hover:bg-rose-50 transition active:scale-95 hidden sm:flex"
              >
                <Camera className="w-4.5 h-4.5" />
              </button>

              {/* Emoji / GIF / Sticker Drawer Trigger */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsEmojiPickerOpen(!isEmojiPickerOpen)}
                  title="Emojis, GIFs & Stickers"
                  className={`p-2.5 rounded-2xl shadow-xs border transition active:scale-95 ${
                    isEmojiPickerOpen
                      ? 'bg-rose-100 text-rose-700 border-rose-200'
                      : 'bg-white text-stone-500 border-stone-200/80 hover:text-rose-500 hover:bg-rose-50'
                  }`}
                >
                  <Smile className="w-4.5 h-4.5" />
                </button>

                <EmojiGifStickerPicker
                  isOpen={isEmojiPickerOpen}
                  onClose={() => setIsEmojiPickerOpen(false)}
                  onSelectEmoji={handleSelectEmoji}
                  onSelectSticker={handleSelectSticker}
                  onSelectGif={handleSelectGif}
                />
              </div>
            </div>

            {/* Center: Expandable Textarea */}
            <div className="flex-1 min-w-0 relative">
              <textarea
                ref={textareaRef}
                value={text}
                onChange={handleTextChange}
                onKeyDown={handleKeyDown}
                placeholder="Write a sweet message..."
                rows={1}
                className={`w-full py-2.5 px-4 rounded-3xl ${themeClasses.inputBg} text-[14px] leading-snug resize-none focus:outline-none transition font-normal shadow-xs max-h-[120px]`}
              />
            </div>

            {/* Action Buttons Right: Voice Memo or Send */}
            <div className="flex items-center gap-1 pb-1">
              {text.trim() ? (
                <button
                  type="button"
                  onClick={handleSend}
                  title="Send message"
                  className={`p-2.5 rounded-2xl ${themeClasses.primary} ${themeClasses.primaryHover} shadow-md shadow-rose-300/30 transition active:scale-95 flex items-center justify-center`}
                >
                  <Send className="w-4.5 h-4.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsRecordingVoice(true)}
                  title="Record voice message"
                  className="p-2.5 rounded-2xl bg-white shadow-xs border border-stone-200/80 text-stone-500 hover:text-rose-600 hover:bg-rose-50 transition active:scale-95"
                >
                  <Mic className="w-4.5 h-4.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        onChange={handleFileSelected}
        className="hidden"
        accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt,.zip"
      />

      {/* Camera Live Modal */}
      <CameraModal isOpen={isCameraOpen} onClose={() => setIsCameraOpen(false)} />

      {/* Media Pre-Send Preview Modal */}
      <MediaPreviewModal
        file={selectedFileForPreview}
        onClose={() => setSelectedFileForPreview(null)}
        onSendComplete={() => setSelectedFileForPreview(null)}
      />
    </footer>
  );
}
