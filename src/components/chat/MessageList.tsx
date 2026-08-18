import React, { useEffect, useRef, useState } from 'react';
import { Message } from '../../types';
import { MessageItem } from './MessageItem';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { Heart, Sparkles, Lock, ArrowDown } from 'lucide-react';

interface MessageListProps {
  onOpenLightbox: (url: string, type: 'image' | 'video', title?: string) => void;
}

export function MessageList({ onOpenLightbox }: MessageListProps) {
  const { user } = useAuth();
  const { messages, isLoadingMessages, searchQuery, jumpToMessageId, setJumpToMessageId } = useChat();

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const bottomMarkerRef = useRef<HTMLDivElement | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  // Filter messages by search query if active
  const filteredMessages = searchQuery.trim()
    ? messages.filter((m) => {
        const q = searchQuery.toLowerCase().trim();
        return (
          !m.isDeleted &&
          (m.content.toLowerCase().includes(q) ||
            m.media?.filename.toLowerCase().includes(q) ||
            m.senderId.toLowerCase().includes(q))
        );
      })
    : messages;

  // Auto-scroll on new message if user is near bottom
  useEffect(() => {
    if (!scrollContainerRef.current) return;
    const container = scrollContainerRef.current;
    const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 200;

    if (isNearBottom || messages.length <= 1) {
      bottomMarkerRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length]);

  // Handle Jump to message ID
  const scrollToMessage = (id: string) => {
    const el = document.getElementById(`msg-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightedId(id);
      setTimeout(() => setHighlightedId(null), 2500);
    }
  };

  useEffect(() => {
    if (jumpToMessageId) {
      scrollToMessage(jumpToMessageId);
      setJumpToMessageId(null);
    }
  }, [jumpToMessageId, setJumpToMessageId]);

  // Track scroll position to show "scroll to bottom" button
  const handleScroll = () => {
    if (!scrollContainerRef.current) return;
    const container = scrollContainerRef.current;
    const isScrolledUp = container.scrollHeight - container.scrollTop - container.clientHeight > 300;
    setShowScrollBottom(isScrolledUp);
  };

  const scrollToBottom = () => {
    bottomMarkerRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Group messages by date
  const renderMessagesWithDateDividers = () => {
    const elements: React.ReactNode[] = [];
    let lastDate = '';

    filteredMessages.forEach((msg) => {
      const msgDate = new Date(msg.createdAt).toLocaleDateString([], {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      });

      if (msgDate !== lastDate) {
        lastDate = msgDate;
        elements.push(
          <div key={`date-${msgDate}`} className="flex items-center justify-center my-4 select-none">
            <div className="px-3 py-1 rounded-full bg-stone-200/60 backdrop-blur-xs text-[11px] font-semibold text-stone-600 shadow-2xs border border-stone-200/50">
              {msgDate}
            </div>
          </div>
        );
      }

      elements.push(
        <MessageItem
          key={msg.id}
          message={msg}
          isHighlighted={highlightedId === msg.id}
          onOpenLightbox={onOpenLightbox}
          onScrollToMessage={scrollToMessage}
        />
      );
    });

    return elements;
  };

  return (
    <div
      ref={scrollContainerRef}
      onScroll={handleScroll}
      className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 relative scroll-smooth"
    >
      <div className="max-w-4xl mx-auto flex flex-col min-h-full justify-end">
        {isLoadingMessages ? (
          <div className="flex-1 flex flex-col items-center justify-center py-12 gap-3 text-stone-400">
            <div className="w-8 h-8 border-2 border-rose-400 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-medium">Opening your private haven...</p>
          </div>
        ) : filteredMessages.length === 0 ? (
          /* Empty Chat State */
          <div className="flex-1 flex flex-col items-center justify-center text-center py-16 px-4">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-rose-100 via-pink-100 to-amber-100 border border-rose-200/60 flex items-center justify-center text-4xl shadow-md mb-4 animate-bounce duration-1000">
              🍯
            </div>
            <h3 className="text-xl font-bold text-stone-900 font-['Playfair_Display',serif] mb-1.5 flex items-center gap-1.5 justify-center">
              <span>Honey</span>
              <span className="text-rose-500 font-sans font-light">&</span>
              <span>Bee</span>
            </h3>
            <p className="text-xs text-stone-500 max-w-sm mb-6 leading-relaxed">
              {searchQuery
                ? `No messages found matching "${searchQuery}".`
                : "This is your private, protected sanctuary. Send the first love note, voice memo, or sweet photo to start your conversation."}
            </p>
            {!searchQuery && (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                <Lock className="w-3.5 h-3.5" />
                <span>Zero Third Parties • Just the Two of You</span>
              </div>
            )}
          </div>
        ) : (
          renderMessagesWithDateDividers()
        )}

        <div ref={bottomMarkerRef} className="h-2 shrink-0" />
      </div>

      {/* Floating Scroll to Bottom Button */}
      {showScrollBottom && (
        <button
          type="button"
          onClick={scrollToBottom}
          className="fixed bottom-24 right-6 z-20 w-10 h-10 rounded-full bg-white shadow-lg border border-stone-200/80 text-stone-700 hover:text-rose-600 flex items-center justify-center transition active:scale-95 animate-fadeIn"
        >
          <ArrowDown className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}
