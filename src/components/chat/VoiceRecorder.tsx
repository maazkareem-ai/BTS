import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Trash2, Send, Play, Pause, AlertCircle } from 'lucide-react';
import { api } from '../../services/api';
import { useChat } from '../../context/ChatContext';

interface VoiceRecorderProps {
  onCancel: () => void;
  onSendComplete: () => void;
}

export function VoiceRecorder({ onCancel, onSendComplete }: VoiceRecorderProps) {
  const { sendMediaMessage } = useChat();

  const [isRecording, setIsRecording] = useState(true);
  const [duration, setDuration] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<any>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  // Start recording on mount
  useEffect(() => {
    async function startRecording() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;

        const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : 'audio/webm';

        const recorder = new MediaRecorder(stream, { mimeType });
        mediaRecorderRef.current = recorder;
        audioChunksRef.current = [];

        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) {
            audioChunksRef.current.push(e.data);
          }
        };

        recorder.onstop = () => {
          const blob = new Blob(audioChunksRef.current, { type: mimeType });
          setAudioBlob(blob);
          const url = URL.createObjectURL(blob);
          setAudioUrl(url);
        };

        recorder.start(100);
        setIsRecording(true);

        timerRef.current = setInterval(() => {
          setDuration((prev) => prev + 1);
        }, 1000);
      } catch (err: any) {
        setError(err.message || 'Microphone access is required to record voice notes.');
        setIsRecording(false);
      }
    }

    startRecording();

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, []);

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    if (timerRef.current) clearInterval(timerRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }
    setIsRecording(false);
  };

  const handleTogglePreview = () => {
    if (!audioUrl) return;
    if (!previewAudioRef.current) {
      const audio = new Audio();
      audio.onerror = () => {
        setIsPlayingPreview(false);
      };
      audio.src = audioUrl;
      previewAudioRef.current = audio;
      audio.onended = () => setIsPlayingPreview(false);
    }

    if (isPlayingPreview) {
      previewAudioRef.current.pause();
      setIsPlayingPreview(false);
    } else {
      previewAudioRef.current.play();
      setIsPlayingPreview(true);
    }
  };

  const handleDiscard = () => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }
    onCancel();
  };

  const handleSend = async () => {
    if (!audioBlob) return;
    setIsUploading(true);
    setError(null);
    try {
      const uploadRes = await api.uploadMedia(audioBlob, 'voice-note.webm', duration);
      await sendMediaMessage('audio', uploadRes.media);
      onSendComplete();
    } catch (err: any) {
      setError(err.message || 'Failed to upload voice note.');
      setIsUploading(false);
    }
  };

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className="p-3 bg-white/95 backdrop-blur-md rounded-3xl border border-rose-200/80 shadow-lg flex items-center justify-between gap-3 animate-slideUp">
      {error ? (
        <div className="flex items-center gap-2 text-rose-600 text-xs flex-1">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="truncate">{error}</span>
          <button onClick={handleDiscard} className="ml-auto text-stone-500 font-semibold hover:text-stone-800">
            Dismiss
          </button>
        </div>
      ) : (
        <>
          {/* Left: Discard Action */}
          <button
            type="button"
            onClick={handleDiscard}
            title="Discard Recording"
            className="p-2 rounded-2xl text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition active:scale-95"
          >
            <Trash2 className="w-5 h-5" />
          </button>

          {/* Center: Live Waveform / Duration Display */}
          <div className="flex-1 flex items-center gap-3">
            {isRecording ? (
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 bg-rose-500 rounded-full animate-ping" />
                <span className="text-xs font-mono font-bold text-rose-600">Recording {formatTimer(duration)}</span>
                {/* Simulated live mic bars */}
                <div className="flex items-center gap-0.5 h-5 ml-2">
                  <span className="w-1 h-3 bg-rose-400 rounded-full animate-pulse" />
                  <span className="w-1 h-5 bg-rose-500 rounded-full animate-pulse delay-75" />
                  <span className="w-1 h-2 bg-rose-400 rounded-full animate-pulse delay-150" />
                  <span className="w-1 h-4 bg-rose-500 rounded-full animate-pulse delay-100" />
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 flex-1">
                <button
                  type="button"
                  onClick={handleTogglePreview}
                  className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 transition"
                >
                  {isPlayingPreview ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
                <div className="text-xs font-mono text-stone-600">Voice Note ({formatTimer(duration)})</div>
              </div>
            )}
          </div>

          {/* Right: Stop or Send */}
          <div className="flex items-center gap-1.5">
            {isRecording ? (
              <button
                type="button"
                onClick={handleStopRecording}
                className="px-3.5 py-2 rounded-2xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 flex items-center gap-1.5 transition active:scale-95"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSend}
                disabled={isUploading}
                className="px-4 py-2 rounded-2xl bg-gradient-to-r from-rose-500 to-pink-500 text-white text-xs font-bold hover:from-rose-600 hover:to-pink-600 flex items-center gap-1.5 transition active:scale-95 disabled:opacity-50 shadow-sm"
              >
                {isUploading ? (
                  <span>Sending...</span>
                ) : (
                  <>
                    <span>Send Voice Note</span>
                    <Send className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
