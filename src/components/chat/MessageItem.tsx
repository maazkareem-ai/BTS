import React, { useState, useRef, useEffect } from 'react';
import { Message, UserId } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { useTheme } from '../../context/ThemeContext';
import {
  Check,
  CheckCheck,
  Pin,
  Star,
  Reply,
  Copy,
  Pencil,
  Trash2,
  MoreVertical,
  Play,
  Pause,
  FileText,
  Download,
  Smile,
  CornerDownRight,
  ExternalLink,
} from 'lucide-react';

interface MessageItemProps {
  key?: string;
  message: Message;
  isHighlighted?: boolean;
  onOpenLightbox: (url: string, type: 'image' | 'video', title?: string) => void;
  onScrollToMessage: (id: string) => void;
}

const QUICK_REACTIONS = ['❤️', '😂', '👍', '😢', '😮', '🔥', '🍯', '🐝'];

export function MessageItem({ message, isHighlighted, onOpenLightbox, onScrollToMessage }: MessageItemProps) {
  const { user } = useAuth();
  const { setReplyingTo, editMessage, deleteMessage, toggleReaction, togglePin, toggleFavorite } = useChat();
  const { themeClasses } = useTheme();

  const isMe = message.senderId === user?.id;
  const isDeleted = message.isDeleted;
  const isPinned = message.isPinned;
  const isFavorited = user && message.favorites && message.favorites.includes(user.id);

  // States
  const [showMenu, setShowMenu] = useState(false);
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(message.content);
  const [copied, setCopied] = useState(false);

  // Audio Player State (for voice notes)
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [audioDuration, setAudioDuration] = useState(message.media?.duration || 0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Audio handling
  useEffect(() => {
    if (message.type !== 'audio' || !message.media?.url) return;

    const audio = new Audio();
    audio.onerror = () => {
      setIsPlayingAudio(false);
    };
    audio.src = message.media.url;
    audioRef.current = audio;

    audio.onloadedmetadata = () => {
      if (audio.duration && !isNaN(audio.duration)) {
        setAudioDuration(Math.round(audio.duration));
      }
    };

    audio.ontimeupdate = () => {
      if (audio.duration) {
        setAudioProgress((audio.currentTime / audio.duration) * 100);
      }
    };

    audio.onended = () => {
      setIsPlayingAudio(false);
      setAudioProgress(0);
    };

    return () => {
      audio.pause();
      audioRef.current = null;
    };
  }, [message.type, message.media?.url]);

  const togglePlayAudio = () => {
    if (!audioRef.current) return;
    if (isPlayingAudio) {
      audioRef.current.pause();
      setIsPlayingAudio(false);
    } else {
      audioRef.current.playbackRate = playbackRate;
      audioRef.current.play();
      setIsPlayingAudio(true);
    }
  };

  const handleSpeedChange = () => {
    const nextRate = playbackRate === 1 ? 1.5 : playbackRate === 1.5 ? 2 : 1;
    setPlaybackRate(nextRate);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextRate;
    }
  };

  // Actions
  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    setShowMenu(false);
  };

  const handleSaveEdit = async () => {
    if (!editContent.trim()) return;
    await editMessage(message.id, editContent.trim());
    setIsEditing(false);
  };

  const formatTime = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatAudioTime = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // Parse sticker content if type is sticker
  let parsedSticker: any = null;
  if (message.type === 'sticker' && message.content) {
    try {
      parsedSticker = JSON.parse(message.content);
    } catch {
      parsedSticker = null;
    }
  }

  return (
    <div
      id={`msg-${message.id}`}
      className={`group relative flex flex-col my-1.5 transition-all duration-300 ${
        isMe ? 'items-end' : 'items-start'
      } ${isHighlighted ? 'scale-[1.01] animate-pulse ring-2 ring-rose-300 rounded-3xl' : ''}`}
      onMouseLeave={() => {
        setShowMenu(false);
        setShowReactionPicker(false);
      }}
    >
      {/* Pinned Tag if Pinned */}
      {isPinned && !isDeleted && (
        <div className="flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50/90 border border-amber-200/80 px-2.5 py-0.5 rounded-full mb-1 shadow-2xs">
          <Pin className="w-3 h-3 fill-amber-500 text-amber-500" />
          <span>Pinned Memory</span>
        </div>
      )}

      {/* Message Bubble & Context Trigger Wrapper */}
      <div className={`relative max-w-[85%] sm:max-w-[72%] flex items-end gap-1.5 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
        {/* The Main Bubble */}
        <div
          className={`relative rounded-3xl px-4 py-2.5 shadow-xs transition-all ${
            isMe ? themeClasses.bubbleMe : themeClasses.bubblePartner
          } ${isDeleted ? 'opacity-70 italic' : ''}`}
        >
          {/* Quoted Reply Preview */}
          {message.replyPreview && !isDeleted && (
            <button
              type="button"
              onClick={() => message.replyToId && onScrollToMessage(message.replyToId)}
              className={`w-full text-left p-2 mb-2 rounded-2xl border flex flex-col gap-0.5 transition active:scale-98 ${
                isMe
                  ? 'bg-white/15 border-white/25 text-white'
                  : 'bg-stone-50 border-stone-200/80 text-stone-800'
              }`}
            >
              <div className="flex items-center gap-1 text-[11px] font-bold opacity-90">
                <CornerDownRight className="w-3 h-3 shrink-0" />
                <span>{message.replyPreview.senderId === 'bee' ? 'Bee 🐝' : 'Honey 🍯'}</span>
              </div>
              <p className="text-xs truncate opacity-85 font-normal">
                {message.replyPreview.content}
              </p>
            </button>
          )}

          {/* MESSAGE CONTENT BY TYPE */}
          {isDeleted ? (
            <p className="text-xs opacity-75 flex items-center gap-1.5">
              <Trash2 className="w-3.5 h-3.5" />
              <span>This message was deleted</span>
            </p>
          ) : isEditing ? (
            /* Inline Edit Form */
            <div className="flex flex-col gap-2 min-w-[200px]">
              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                className="w-full p-2 text-sm rounded-xl bg-white text-stone-900 border border-stone-300 focus:outline-none"
                rows={2}
                autoFocus
              />
              <div className="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-2.5 py-1 text-xs rounded-lg bg-white/20 text-white font-medium hover:bg-white/30"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="px-2.5 py-1 text-xs rounded-lg bg-white text-rose-600 font-bold hover:bg-rose-50 shadow-xs"
                >
                  Save
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Type: TEXT */}
              {message.type === 'text' && (
                <p className="text-[14px] leading-relaxed whitespace-pre-wrap break-words select-text">
                  {message.content}
                </p>
              )}

              {/* Type: AUDIO VOICE MESSAGE */}
              {message.type === 'audio' && message.media && (
                <div className="flex items-center gap-3 py-1 min-w-[220px] sm:min-w-[260px]">
                  <button
                    type="button"
                    onClick={togglePlayAudio}
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition active:scale-95 shadow-sm ${
                      isMe ? 'bg-white text-rose-600' : 'bg-rose-500 text-white'
                    }`}
                  >
                    {isPlayingAudio ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 ml-0.5 fill-current" />}
                  </button>

                  <div className="flex-1 flex flex-col gap-1">
                    {/* Visualizer Waveform Bar */}
                    <div className="relative w-full h-4 bg-black/10 rounded-full overflow-hidden flex items-center px-1">
                      <div
                        className={`h-full rounded-full transition-all duration-100 ${isMe ? 'bg-white' : 'bg-rose-500'}`}
                        style={{ width: `${audioProgress}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] opacity-85 font-mono">
                      <span>{formatAudioTime(audioDuration)}</span>
                      <button
                        type="button"
                        onClick={handleSpeedChange}
                        className="px-1.5 py-0.2 rounded-md bg-black/10 hover:bg-black/20 text-[10px] font-bold"
                      >
                        {playbackRate}x
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Type: IMAGE */}
              {message.type === 'image' && message.media && (
                <div className="flex flex-col gap-1.5">
                  <div
                    onClick={() => onOpenLightbox(message.media!.url, 'image', message.content)}
                    className="relative overflow-hidden rounded-2xl cursor-pointer group/img max-h-[360px]"
                  >
                    <img
                      src={message.media.url}
                      alt={message.media.filename}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover rounded-2xl transition-transform duration-300 group-hover/img:scale-102"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-black/20 opacity-0 group-hover/img:opacity-100 transition flex items-center justify-center">
                      <ExternalLink className="w-6 h-6 text-white drop-shadow-md" />
                    </div>
                  </div>
                  {message.content && (
                    <p className="text-[13px] leading-relaxed whitespace-pre-wrap break-words pt-1">
                      {message.content}
                    </p>
                  )}
                </div>
              )}

              {/* Type: VIDEO */}
              {message.type === 'video' && message.media && (
                <div className="flex flex-col gap-1.5">
                  <div className="relative rounded-2xl overflow-hidden max-h-[360px]">
                    <video
                      src={message.media.url}
                      controls
                      playsInline
                      preload="metadata"
                      onError={(e) => {
                        e.preventDefault();
                      }}
                      className="w-full rounded-2xl bg-black"
                    />
                  </div>
                  {message.content && (
                    <p className="text-[13px] leading-relaxed whitespace-pre-wrap break-words pt-1">
                      {message.content}
                    </p>
                  )}
                </div>
              )}

              {/* Type: DOCUMENT / FILE */}
              {message.type === 'document' && message.media && (
                <div className="flex items-center gap-3 p-2 rounded-2xl bg-black/5 min-w-[200px]">
                  <div className={`p-2.5 rounded-xl ${isMe ? 'bg-white/20' : 'bg-rose-100 text-rose-600'}`}>
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold truncate">{message.media.filename}</p>
                    <span className="text-[10px] opacity-75 font-mono">
                      {(message.media.size / 1024).toFixed(1)} KB
                    </span>
                  </div>
                  <a
                    href={message.media.url}
                    download={message.media.filename}
                    target="_blank"
                    rel="noreferrer"
                    className={`p-2 rounded-xl transition ${isMe ? 'hover:bg-white/20' : 'hover:bg-rose-50 text-rose-600'}`}
                  >
                    <Download className="w-4 h-4" />
                  </a>
                </div>
              )}

              {/* Type: STICKER */}
              {message.type === 'sticker' && parsedSticker && (
                <div className={`p-4 rounded-3xl border ${parsedSticker.bgColor} shadow-sm max-w-[240px]`}>
                  <div className="text-4xl mb-1 text-center">{parsedSticker.emoji}</div>
                  <p className={`text-sm font-bold text-center leading-snug ${parsedSticker.textColor}`}>
                    {parsedSticker.text}
                  </p>
                  {parsedSticker.subtext && (
                    <p className={`text-[11px] text-center font-medium mt-0.5 opacity-80 ${parsedSticker.textColor}`}>
                      {parsedSticker.subtext}
                    </p>
                  )}
                </div>
              )}

              {/* Type: GIF */}
              {message.type === 'gif' && message.media && (
                <div className="flex flex-col gap-1">
                  <div
                    onClick={() => onOpenLightbox(message.media!.url, 'image', message.content)}
                    className="rounded-2xl overflow-hidden cursor-pointer"
                  >
                    <img
                      src={message.media.url}
                      alt="Romantic GIF"
                      referrerPolicy="no-referrer"
                      className="w-full max-h-[260px] object-cover rounded-2xl"
                      loading="lazy"
                    />
                  </div>
                  {message.content && (
                    <p className="text-xs pt-1">{message.content}</p>
                  )}
                </div>
              )}
            </>
          )}

          {/* Bottom Metas: Timestamp, Edited Badge & Delivery Status */}
          <div className={`flex items-center justify-end gap-1 mt-1 text-[10px] select-none ${
            isMe ? 'text-white/80' : 'text-stone-400'
          }`}>
            {message.isEdited && !isDeleted && (
              <span className="italic font-light">edited</span>
            )}
            <span>{formatTime(message.createdAt)}</span>

            {/* Delivery indicators for messages sent by me */}
            {isMe && !isDeleted && (
              <span className="flex items-center ml-0.5">
                {message.deliveryStatus === 'read' ? (
                  <CheckCheck className="w-3.5 h-3.5 text-amber-200 drop-shadow-xs" />
                ) : message.deliveryStatus === 'delivered' ? (
                  <CheckCheck className="w-3.5 h-3.5 opacity-80" />
                ) : (
                  <Check className="w-3.5 h-3.5 opacity-80" />
                )}
              </span>
            )}
          </div>
        </div>

        {/* Floating Action Trigger Button (visible on hover or tap) */}
        {!isDeleted && (
          <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 shrink-0 pb-1">
            {/* Quick Reaction Button */}
            <button
              type="button"
              onClick={() => setShowReactionPicker(!showReactionPicker)}
              title="React"
              className="p-1.5 rounded-full bg-white shadow-xs border border-stone-200/80 text-stone-500 hover:text-rose-500 hover:bg-rose-50 transition active:scale-95"
            >
              <Smile className="w-3.5 h-3.5" />
            </button>

            {/* Context Menu Button */}
            <button
              type="button"
              onClick={() => setShowMenu(!showMenu)}
              title="Message options"
              className="p-1.5 rounded-full bg-white shadow-xs border border-stone-200/80 text-stone-500 hover:text-stone-900 transition active:scale-95"
            >
              <MoreVertical className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Quick Reaction Picker Popup */}
        {showReactionPicker && !isDeleted && (
          <div className={`absolute bottom-full mb-2 z-40 p-1.5 rounded-full bg-white shadow-xl border border-rose-100 flex items-center gap-1 animate-scaleIn ${
            isMe ? 'right-0' : 'left-0'
          }`}>
            {QUICK_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => {
                  toggleReaction(message.id, emoji);
                  setShowReactionPicker(false);
                }}
                className="w-7 h-7 rounded-full flex items-center justify-center text-sm hover:scale-125 transition active:scale-95 hover:bg-rose-50"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        {/* Dropdown Menu Popup */}
        {showMenu && !isDeleted && (
          <div className={`absolute top-full mt-1 z-40 w-44 rounded-2xl bg-white shadow-xl border border-stone-100 p-1 text-xs font-medium text-stone-700 animate-fadeIn ${
            isMe ? 'right-0' : 'left-0'
          }`}>
            <button
              type="button"
              onClick={() => {
                setReplyingTo(message);
                setShowMenu(false);
              }}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-rose-50 hover:text-rose-600 transition"
            >
              <Reply className="w-3.5 h-3.5" />
              <span>Reply</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-stone-50 transition"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copied ? 'Copied!' : 'Copy Text'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                togglePin(message.id);
                setShowMenu(false);
              }}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-amber-50 hover:text-amber-700 transition"
            >
              <Pin className="w-3.5 h-3.5" />
              <span>{isPinned ? 'Unpin' : 'Pin to Top'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                toggleFavorite(message.id);
                setShowMenu(false);
              }}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-pink-50 hover:text-pink-600 transition"
            >
              <Star className="w-3.5 h-3.5" />
              <span>{isFavorited ? 'Unfavorite' : 'Add to Favorites'}</span>
            </button>

            {isMe && message.type === 'text' && (
              <button
                type="button"
                onClick={() => {
                  setIsEditing(true);
                  setShowMenu(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-stone-50 transition"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Message</span>
              </button>
            )}

            <div className="h-px bg-stone-100 my-1" />

            <button
              type="button"
              onClick={() => {
                deleteMessage(message.id, false);
                setShowMenu(false);
              }}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-stone-600 hover:bg-rose-50 hover:text-rose-600 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete for Me</span>
            </button>

            {isMe && (
              <button
                type="button"
                onClick={() => {
                  deleteMessage(message.id, true);
                  setShowMenu(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete for Everyone</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Reactions Row beneath Bubble */}
      {message.reactions && Object.keys(message.reactions).length > 0 && !isDeleted && (
        <div className={`flex flex-wrap gap-1 mt-1 ${isMe ? 'justify-end mr-1' : 'justify-start ml-1'}`}>
          {Object.entries(message.reactions).map(([emoji, userIds]) => {
            const hasReacted = user && userIds.includes(user.id);
            return (
              <button
                key={emoji}
                type="button"
                onClick={() => toggleReaction(message.id, emoji)}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs transition active:scale-95 shadow-2xs border ${
                  hasReacted
                    ? 'bg-rose-50 border-rose-300 text-rose-800'
                    : 'bg-white/90 border-stone-200 text-stone-700 hover:bg-stone-50'
                }`}
              >
                <span>{emoji}</span>
                {userIds.length > 1 && <span className="font-semibold text-[10px]">{userIds.length}</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
