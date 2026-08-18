import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { Message, MessageType, MediaMeta, CallState, UserId } from '../types';
import { api } from '../services/api';
import { realtime } from '../services/socket';
import { useAuth } from './AuthContext';
import { useTheme } from './ThemeContext';
import { sound } from '../utils/sound';

interface ChatContextType {
  messages: Message[];
  isLoadingMessages: boolean;
  partnerIsTyping: boolean;
  activeTab: 'chat' | 'media' | 'favorites' | 'pinned' | 'settings';
  setActiveTab: (tab: 'chat' | 'media' | 'favorites' | 'pinned' | 'settings') => void;
  replyingTo: Message | null;
  setReplyingTo: (msg: Message | null) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  callState: CallState;
  
  // Actions
  sendMessage: (content: string, replyToId?: string) => Promise<void>;
  sendMediaMessage: (type: MessageType, media: MediaMeta, caption?: string, replyToId?: string) => Promise<void>;
  sendStickerMessage: (sticker: { id: string; name: string; emoji: string; text: string; subtext?: string; bgColor: string; textColor: string }, replyToId?: string) => Promise<void>;
  sendGifMessage: (gifUrl: string, caption?: string, replyToId?: string) => Promise<void>;
  editMessage: (id: string, content: string) => Promise<void>;
  deleteMessage: (id: string, deleteForEveryone: boolean) => Promise<void>;
  toggleReaction: (id: string, emoji: string) => Promise<void>;
  togglePin: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  emitTyping: (isTyping: boolean) => void;
  jumpToMessageId: string | null;
  setJumpToMessageId: (id: string | null) => void;

  // Calls
  initiateCall: (type: 'audio' | 'video') => void;
  respondCall: (accepted: boolean) => void;
  endCall: () => void;
  toggleCallMute: () => void;
  toggleCallCamera: () => void;
}

const ChatContext = createContext<ChatContextType | null>(null);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const { user, partner } = useAuth();
  const { soundEnabled } = useTheme();

  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState(true);
  const [partnerIsTyping, setPartnerIsTyping] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'media' | 'favorites' | 'pinned' | 'settings'>('chat');
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [jumpToMessageId, setJumpToMessageId] = useState<string | null>(null);

  const [callState, setCallState] = useState<CallState>({
    isActive: false,
    isIncoming: false,
    isCalling: false,
    callType: 'audio',
    partnerId: 'honey',
    partnerName: 'Honey 🍯',
    isMuted: false,
    isCameraOff: false,
    durationSeconds: 0,
  });

  const typingTimerRef = useRef<any>(null);
  const lastTypingEmitRef = useRef<number>(0);
  const callTimerRef = useRef<any>(null);

  // Load initial messages
  const loadMessages = useCallback(async () => {
    if (!user) return;
    try {
      setIsLoadingMessages(true);
      const res = await api.getMessages({ limit: 100 });
      setMessages(res.messages);

      // Mark unread messages from partner as read
      const unreadIds = res.messages
        .filter(m => m.senderId !== user.id && (!m.readBy || !m.readBy[user.id]))
        .map(m => m.id);

      if (unreadIds.length > 0) {
        api.markRead(unreadIds).catch(console.error);
        realtime.send('message:read', { messageIds: unreadIds });
      }
    } catch (err) {
      console.error('Failed to load messages:', err);
    } finally {
      setIsLoadingMessages(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      loadMessages();
    } else {
      setMessages([]);
    }
  }, [user, loadMessages]);

  // Realtime Socket listener
  useEffect(() => {
    if (!user) return;

    const unsubscribe = realtime.subscribe(({ type, payload }) => {
      if (type === 'message:new') {
        const newMsg: Message = payload.message;
        setMessages((prev) => {
          // Guard against duplicate message events
          if (prev.some((m) => m.id === newMsg.id)) {
            return prev.map((m) => (m.id === newMsg.id ? newMsg : m));
          }
          return [...prev, newMsg];
        });

        // Sound feedback
        if (soundEnabled) {
          if (newMsg.senderId === user.id) {
            sound.playSend();
          } else {
            sound.playReceive();
          }
        }

        // Auto mark read if from partner and chat is in focus
        if (newMsg.senderId !== user.id) {
          api.markRead([newMsg.id]).catch(console.error);
          realtime.send('message:read', { messageIds: [newMsg.id] });
        }
      } else if (type === 'message:updated') {
        const updatedMsg: Message = payload.message;
        setMessages((prev) => prev.map((m) => (m.id === updatedMsg.id ? updatedMsg : m)));
      } else if (type === 'message:read_receipts') {
        const { readBy, messageIds, timestamp } = payload;
        setMessages((prev) =>
          prev.map((m) => {
            if (messageIds.includes(m.id)) {
              return {
                ...m,
                deliveryStatus: 'read',
                readBy: {
                  ...(m.readBy || {}),
                  [readBy]: timestamp,
                },
              };
            }
            return m;
          })
        );
      } else if (type === 'message:delivered_receipts') {
        const { messageIds } = payload;
        setMessages((prev) =>
          prev.map((m) => {
            if (messageIds.includes(m.id) && m.deliveryStatus === 'sent') {
              return {
                ...m,
                deliveryStatus: 'delivered',
              };
            }
            return m;
          })
        );
      } else if (type === 'typing:update') {
        const { isTyping } = payload;
        setPartnerIsTyping(isTyping);

        if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
        if (isTyping) {
          typingTimerRef.current = setTimeout(() => {
            setPartnerIsTyping(false);
          }, 3500);
        }
      } else if (type === 'call:incoming') {
        setCallState({
          isActive: true,
          isIncoming: true,
          isCalling: false,
          callType: payload.callType || 'audio',
          partnerId: payload.from,
          partnerName: payload.callerName || (payload.from === 'bee' ? 'Bee 🐝' : 'Honey 🍯'),
          isMuted: false,
          isCameraOff: false,
          durationSeconds: 0,
        });
      } else if (type === 'call:response') {
        if (payload.accepted) {
          setCallState((prev) => ({
            ...prev,
            isCalling: false,
            isActive: true,
            isIncoming: false,
          }));
          // Start timer
          if (callTimerRef.current) clearInterval(callTimerRef.current);
          callTimerRef.current = setInterval(() => {
            setCallState((prev) => ({ ...prev, durationSeconds: prev.durationSeconds + 1 }));
          }, 1000);
        } else {
          // Rejected
          endCall();
        }
      } else if (type === 'call:ended') {
        endCall();
      }
    });

    return () => {
      unsubscribe();
    };
  }, [user, soundEnabled]);

  // Actions
  const sendMessage = async (content: string, replyToId?: string) => {
    if (!content.trim()) return;
    emitTyping(false);
    const res = await api.sendMessage({
      type: 'text',
      content: content.trim(),
      replyToId: replyToId || replyingTo?.id,
    });
    setReplyingTo(null);
  };

  const sendMediaMessage = async (type: MessageType, media: MediaMeta, caption?: string, replyToId?: string) => {
    emitTyping(false);
    await api.sendMessage({
      type,
      media,
      content: caption || '',
      replyToId: replyToId || replyingTo?.id,
    });
    setReplyingTo(null);
  };

  const sendStickerMessage = async (
    sticker: { id: string; name: string; emoji: string; text: string; subtext?: string; bgColor: string; textColor: string },
    replyToId?: string
  ) => {
    emitTyping(false);
    await api.sendMessage({
      type: 'sticker',
      content: JSON.stringify(sticker),
      replyToId: replyToId || replyingTo?.id,
    });
    setReplyingTo(null);
  };

  const sendGifMessage = async (gifUrl: string, caption?: string, replyToId?: string) => {
    emitTyping(false);
    await api.sendMessage({
      type: 'gif',
      content: caption || '',
      media: {
        url: gifUrl,
        filename: 'romantic.gif',
        size: 0,
        mimeType: 'image/gif',
      },
      replyToId: replyToId || replyingTo?.id,
    });
    setReplyingTo(null);
  };

  const editMessage = async (id: string, content: string) => {
    await api.editMessage(id, content);
  };

  const deleteMessage = async (id: string, deleteForEveryone: boolean) => {
    await api.deleteMessage(id, deleteForEveryone);
  };

  const toggleReaction = async (id: string, emoji: string) => {
    if (soundEnabled) sound.playReaction();
    await api.toggleReaction(id, emoji);
  };

  const togglePin = async (id: string) => {
    await api.togglePin(id);
  };

  const toggleFavorite = async (id: string) => {
    await api.toggleFavorite(id);
  };

  const emitTyping = (isTyping: boolean) => {
    const now = Date.now();
    if (isTyping && now - lastTypingEmitRef.current < 2000) {
      return; // throttle
    }
    lastTypingEmitRef.current = now;
    realtime.send('typing', { isTyping });
  };

  // Calling
  const initiateCall = (type: 'audio' | 'video') => {
    const partnerName = partner?.displayName || (user?.id === 'bee' ? 'Honey 🍯' : 'Bee 🐝');
    setCallState({
      isActive: true,
      isIncoming: false,
      isCalling: true,
      callType: type,
      partnerId: partner?.id || 'honey',
      partnerName,
      isMuted: false,
      isCameraOff: false,
      durationSeconds: 0,
    });

    realtime.send('call:initiate', { callType: type });
  };

  const respondCall = (accepted: boolean) => {
    if (accepted) {
      setCallState((prev) => ({
        ...prev,
        isIncoming: false,
        isActive: true,
      }));
      realtime.send('call:respond', { accepted: true, callType: callState.callType });

      if (callTimerRef.current) clearInterval(callTimerRef.current);
      callTimerRef.current = setInterval(() => {
        setCallState((prev) => ({ ...prev, durationSeconds: prev.durationSeconds + 1 }));
      }, 1000);
    } else {
      realtime.send('call:respond', { accepted: false });
      endCall();
    }
  };

  const endCall = () => {
    if (callTimerRef.current) {
      clearInterval(callTimerRef.current);
      callTimerRef.current = null;
    }
    realtime.send('call:end', { reason: 'user_hungup' });
    setCallState({
      isActive: false,
      isIncoming: false,
      isCalling: false,
      callType: 'audio',
      partnerId: 'honey',
      partnerName: 'Honey 🍯',
      isMuted: false,
      isCameraOff: false,
      durationSeconds: 0,
    });
  };

  const toggleCallMute = () => {
    setCallState((prev) => ({ ...prev, isMuted: !prev.isMuted }));
  };

  const toggleCallCamera = () => {
    setCallState((prev) => ({ ...prev, isCameraOff: !prev.isCameraOff }));
  };

  return (
    <ChatContext.Provider
      value={{
        messages,
        isLoadingMessages,
        partnerIsTyping,
        activeTab,
        setActiveTab,
        replyingTo,
        setReplyingTo,
        searchQuery,
        setSearchQuery,
        isSearchOpen,
        setIsSearchOpen,
        callState,
        sendMessage,
        sendMediaMessage,
        sendStickerMessage,
        sendGifMessage,
        editMessage,
        deleteMessage,
        toggleReaction,
        togglePin,
        toggleFavorite,
        emitTyping,
        jumpToMessageId,
        setJumpToMessageId,
        initiateCall,
        respondCall,
        endCall,
        toggleCallMute,
        toggleCallCamera,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
}
