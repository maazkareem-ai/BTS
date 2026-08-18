import React, { useState } from 'react';
import { useAuth } from './context/AuthContext';
import { useChat } from './context/ChatContext';
import { useTheme } from './context/ThemeContext';
import { AuthScreen } from './components/auth/AuthScreen';
import { AppNavigation } from './components/navigation/AppNavigation';
import { ChatHeader } from './components/chat/ChatHeader';
import { MessageList } from './components/chat/MessageList';
import { MessageComposer } from './components/chat/MessageComposer';
import { MediaGallery } from './components/gallery/MediaGallery';
import { FavoritesView } from './components/favorites/FavoritesView';
import { PinnedDrawer } from './components/chat/PinnedDrawer';
import { SettingsModal } from './components/settings/SettingsModal';
import { LightboxModal } from './components/chat/LightboxModal';
import { CallModal } from './components/call/CallModal';

export function App() {
  const { user, isLoading } = useAuth();
  const { themeClasses } = useTheme();
  const { setJumpToMessageId } = useChat();

  const [currentView, setCurrentView] = useState<'chat' | 'media' | 'favorites'>('chat');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isPinnedOpen, setIsPinnedOpen] = useState(false);
  const [lightboxMedia, setLightboxMedia] = useState<{ url: string; type: 'image' | 'video'; title?: string } | null>(null);

  // Loading indicator for authentication check
  if (isLoading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-stone-50 text-stone-600 gap-3">
        <div className="w-10 h-10 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-semibold tracking-wide">Opening Honey & Bee...</p>
      </div>
    );
  }

  // If not authenticated, render Auth/Onboarding/Login/Claim flow
  if (!user) {
    return <AuthScreen />;
  }

  const handleOpenLightbox = (url: string, type: 'image' | 'video', title?: string) => {
    setLightboxMedia({ url, type, title });
  };

  const handleJumpToMessage = (id: string) => {
    setCurrentView('chat');
    setJumpToMessageId(id);
  };

  return (
    <div className={`min-h-screen w-full ${themeClasses.bg} flex overflow-hidden font-sans text-stone-900`}>
      {/* Desktop Left Sidebar / Mobile Navigation */}
      <AppNavigation
        currentView={currentView}
        onSelectView={(v) => setCurrentView(v)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenPinned={() => setIsPinnedOpen(true)}
      />

      {/* Main Sanctuary Stage */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden pb-14 md:pb-0 relative">
        {/* VIEW 1: CHAT */}
        {currentView === 'chat' && (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            <ChatHeader
              onOpenSettings={() => setIsSettingsOpen(true)}
              onOpenPinned={() => setIsPinnedOpen(true)}
              onOpenMedia={() => setCurrentView('media')}
            />
            <MessageList onOpenLightbox={handleOpenLightbox} />
            <MessageComposer />
          </div>
        )}

        {/* VIEW 2: MEDIA GALLERY */}
        {currentView === 'media' && (
          <MediaGallery
            onOpenLightbox={handleOpenLightbox}
            onJumpToMessage={handleJumpToMessage}
          />
        )}

        {/* VIEW 3: FAVORITES / STARRED */}
        {currentView === 'favorites' && (
          <FavoritesView onJumpToMessage={handleJumpToMessage} />
        )}
      </main>

      {/* Modals & Slide-over Drawers */}
      <PinnedDrawer
        isOpen={isPinnedOpen}
        onClose={() => setIsPinnedOpen(false)}
        onJumpToMessage={handleJumpToMessage}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

      <LightboxModal
        media={lightboxMedia}
        onClose={() => setLightboxMedia(null)}
      />

      <CallModal />
    </div>
  );
}

export default App;
