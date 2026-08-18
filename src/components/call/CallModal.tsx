import React from 'react';
import { useChat } from '../../context/ChatContext';
import { Phone, PhoneOff, Mic, MicOff, Video, VideoOff, Volume2, Sparkles } from 'lucide-react';

export function CallModal() {
  const { callState, respondCall, endCall, toggleCallMute, toggleCallCamera } = useChat();

  if (!callState.isActive) return null;

  const isVideo = callState.callType === 'video';
  const partnerAvatar = callState.partnerId === 'bee' ? '🐝' : '🍯';

  const formatCallDuration = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/95 backdrop-blur-xl flex flex-col items-center justify-between p-6 sm:p-10 animate-fadeIn">
      {/* Top Bar */}
      <div className="w-full max-w-md flex items-center justify-between text-white/80">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-rose-400" />
          <span className="text-xs font-semibold uppercase tracking-wider">
            Private {isVideo ? 'Video' : 'Voice'} Call
          </span>
        </div>
        <span className="text-xs font-mono bg-white/10 px-2.5 py-1 rounded-full text-white/90">
          {callState.isIncoming
            ? 'Incoming...'
            : callState.isCalling
            ? 'Calling...'
            : formatCallDuration(callState.durationSeconds)}
        </span>
      </div>

      {/* Center Avatar & Status */}
      <div className="flex flex-col items-center justify-center text-center my-auto">
        {/* Pulsing Avatar */}
        <div className="relative mb-6">
          <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-gradient-to-tr from-rose-500 via-pink-500 to-amber-400 flex items-center justify-center text-5xl sm:text-6xl shadow-2xl ring-8 ring-rose-500/20 animate-pulse">
            {partnerAvatar}
          </div>
          <div className="absolute -inset-4 rounded-full border border-rose-400/30 animate-ping duration-1000 pointer-events-none" />
        </div>

        <h2 className="text-2xl sm:text-3xl font-bold text-white font-['Playfair_Display',serif] mb-1">
          {callState.partnerName}
        </h2>

        <p className="text-xs sm:text-sm text-rose-200/80">
          {callState.isIncoming
            ? 'is inviting you to a private romantic call...'
            : callState.isCalling
            ? 'Waiting for partner to answer...'
            : 'Private Encrypted Audio Connection Active'}
        </p>
      </div>

      {/* Bottom Controls */}
      <div className="w-full max-w-md flex items-center justify-center gap-4">
        {callState.isIncoming ? (
          /* Incoming Accept or Reject */
          <div className="flex items-center gap-8">
            <button
              type="button"
              onClick={() => respondCall(false)}
              className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center shadow-lg transition active:scale-95"
            >
              <PhoneOff className="w-7 h-7" />
            </button>

            <button
              type="button"
              onClick={() => respondCall(true)}
              className="w-16 h-16 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center shadow-lg transition active:scale-95 animate-bounce"
            >
              <Phone className="w-7 h-7" />
            </button>
          </div>
        ) : (
          /* Active Call Controls */
          <div className="flex items-center gap-4">
            {/* Mute Button */}
            <button
              type="button"
              onClick={toggleCallMute}
              className={`p-4 rounded-full transition active:scale-95 ${
                callState.isMuted ? 'bg-rose-600 text-white' : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              {callState.isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
            </button>

            {/* Camera Toggle */}
            {isVideo && (
              <button
                type="button"
                onClick={toggleCallCamera}
                className={`p-4 rounded-full transition active:scale-95 ${
                  callState.isCameraOff ? 'bg-rose-600 text-white' : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                {callState.isCameraOff ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
              </button>
            )}

            {/* End Call Button */}
            <button
              type="button"
              onClick={endCall}
              className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center shadow-xl transition active:scale-95"
            >
              <PhoneOff className="w-7 h-7" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
