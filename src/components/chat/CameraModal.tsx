import React, { useState, useRef, useEffect } from 'react';
import { Camera, Video, X, RefreshCw, Check, AlertCircle, Circle, Square } from 'lucide-react';
import { api } from '../../services/api';
import { useChat } from '../../context/ChatContext';

interface CameraModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CameraModal({ isOpen, onClose }: CameraModalProps) {
  const { sendMediaMessage } = useChat();

  const [mode, setMode] = useState<'photo' | 'video'>('photo');
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [isVideoRecording, setIsVideoRecording] = useState(false);
  const [videoDuration, setVideoDuration] = useState(0);
  const [caption, setCaption] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const videoChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);

  // Initialize camera stream
  useEffect(() => {
    if (!isOpen || capturedPhoto || capturedBlob) return;

    let activeStream: MediaStream | null = null;

    async function initCamera() {
      setError(null);
      try {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode },
          audio: mode === 'video',
        });

        activeStream = stream;
        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(console.error);
        }
      } catch (err: any) {
        setError(err.message || 'Camera permission is required.');
      }
    }

    initCamera();

    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [isOpen, facingMode, mode, capturedPhoto, capturedBlob]);

  if (!isOpen) return null;

  const handleFlipCamera = () => {
    setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'));
  };

  // Take photo
  const handleTakePhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob((blob) => {
      if (blob) {
        setCapturedBlob(blob);
        setCapturedPhoto(canvas.toDataURL('image/jpeg', 0.9));
      }
    }, 'image/jpeg', 0.9);
  };

  // Record video
  const handleStartVideoRecording = () => {
    if (!streamRef.current) return;
    try {
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';

      const recorder = new MediaRecorder(streamRef.current, { mimeType });
      mediaRecorderRef.current = recorder;
      videoChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          videoChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(videoChunksRef.current, { type: mimeType });
        setCapturedBlob(blob);
        const url = URL.createObjectURL(blob);
        setCapturedPhoto(url);
      };

      recorder.start(100);
      setIsVideoRecording(true);
      setVideoDuration(0);

      timerRef.current = setInterval(() => {
        setVideoDuration((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      setError(err.message || 'Failed to start video recording.');
    }
  };

  const handleStopVideoRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    if (timerRef.current) clearInterval(timerRef.current);
    setIsVideoRecording(false);
  };

  const handleRetake = () => {
    setCapturedPhoto(null);
    setCapturedBlob(null);
    setCaption('');
  };

  const handleSend = async () => {
    if (!capturedBlob) return;
    setIsUploading(true);
    setError(null);
    try {
      const filename = mode === 'photo' ? `photo-${Date.now()}.jpg` : `video-${Date.now()}.webm`;
      const uploadRes = await api.uploadMedia(capturedBlob, filename, mode === 'video' ? videoDuration : undefined);
      await sendMediaMessage(mode === 'photo' ? 'image' : 'video', uploadRes.media, caption);
      onClose();
      handleRetake();
    } catch (err: any) {
      setError(err.message || 'Failed to send media.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-4">
      {/* Top Header */}
      <div className="w-full max-w-lg flex items-center justify-between text-white p-3">
        <span className="text-sm font-semibold flex items-center gap-1.5">
          <Camera className="w-4 h-4 text-rose-400" />
          Camera
        </span>
        <button
          onClick={onClose}
          className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Viewport Container */}
      <div className="relative w-full max-w-lg aspect-4/3 bg-stone-900 rounded-3xl overflow-hidden shadow-2xl flex items-center justify-center">
        {error ? (
          <div className="p-6 text-center text-rose-300">
            <AlertCircle className="w-8 h-8 mx-auto mb-2 text-rose-400" />
            <p className="text-xs">{error}</p>
          </div>
        ) : capturedPhoto ? (
          /* Preview State */
          mode === 'photo' ? (
            <img src={capturedPhoto} alt="Captured" className="w-full h-full object-cover" />
          ) : (
            <video
              src={capturedPhoto}
              controls
              autoPlay
              playsInline
              onError={(e) => {
                e.preventDefault();
              }}
              className="w-full h-full object-cover"
            />
          )
        ) : (
          /* Live Stream */
          <video
            ref={videoRef}
            playsInline
            autoPlay
            muted
            onError={(e) => {
              e.preventDefault();
            }}
            className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
          />
        )}

        {/* Recording Timer Badge */}
        {isVideoRecording && (
          <div className="absolute top-4 left-4 px-3 py-1 bg-red-600/90 backdrop-blur-xs rounded-full text-white text-xs font-mono font-bold flex items-center gap-1.5 animate-pulse">
            <span className="w-2.5 h-2.5 bg-white rounded-full" />
            <span>00:{videoDuration < 10 ? '0' : ''}{videoDuration}</span>
          </div>
        )}
      </div>

      {/* Caption & Confirmation when Captured */}
      {capturedPhoto ? (
        <div className="w-full max-w-lg mt-3 space-y-3">
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Add a romantic note or caption..."
            className="w-full px-4 py-3 rounded-2xl bg-white/15 text-white placeholder-white/50 border border-white/20 focus:outline-none focus:border-rose-400 text-sm"
          />
          <div className="flex items-center justify-between gap-3">
            <button
              onClick={handleRetake}
              className="px-5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition"
            >
              Retake
            </button>
            <button
              onClick={handleSend}
              disabled={isUploading}
              className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-lg disabled:opacity-50"
            >
              {isUploading ? <span>Sending...</span> : <><span>Send to Love</span><Check className="w-4 h-4" /></>}
            </button>
          </div>
        </div>
      ) : (
        /* Capture Controls */
        <div className="w-full max-w-lg mt-4 flex items-center justify-between px-6">
          {/* Mode Switcher */}
          <div className="flex items-center p-1 rounded-2xl bg-white/10 backdrop-blur-xs">
            <button
              onClick={() => setMode('photo')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                mode === 'photo' ? 'bg-white text-stone-900 shadow-xs' : 'text-white/70 hover:text-white'
              }`}
            >
              Photo
            </button>
            <button
              onClick={() => setMode('video')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                mode === 'video' ? 'bg-white text-stone-900 shadow-xs' : 'text-white/70 hover:text-white'
              }`}
            >
              Video
            </button>
          </div>

          {/* Trigger Button */}
          {mode === 'photo' ? (
            <button
              onClick={handleTakePhoto}
              className="w-16 h-16 rounded-full border-4 border-white flex items-center justify-center hover:scale-105 active:scale-95 transition"
            >
              <div className="w-12 h-12 bg-white rounded-full" />
            </button>
          ) : isVideoRecording ? (
            <button
              onClick={handleStopVideoRecording}
              className="w-16 h-16 rounded-full border-4 border-red-500 flex items-center justify-center hover:scale-105 active:scale-95 transition"
            >
              <div className="w-7 h-7 bg-red-500 rounded-lg" />
            </button>
          ) : (
            <button
              onClick={handleStartVideoRecording}
              className="w-16 h-16 rounded-full border-4 border-white flex items-center justify-center hover:scale-105 active:scale-95 transition"
            >
              <div className="w-12 h-12 bg-red-500 rounded-full" />
            </button>
          )}

          {/* Flip Camera */}
          <button
            onClick={handleFlipCamera}
            className="p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition active:rotate-180"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
}
