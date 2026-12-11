import React, {useEffect, useRef, useState} from 'react';
import {Pause, Play, Loader2} from 'lucide-react';
import {sanitizeHttpUrl} from '../../lib/sanitize';
import {isSupabaseConfigured, supabase} from '../../lib/supabase';

const VOICE_PLAY_EVENT = 'tswebo-voice-play';

interface VoiceMessagePlayerProps {
  messageId: string;
  audioUrl: string;
  initialDuration?: number;
  isOwn?: boolean;
  label?: string;
}

export function formatAudioSeconds(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) && totalSeconds > 0 ? Math.floor(totalSeconds) : 0;
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function extractVoiceObjectPath(rawUrl: string): string | null {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return null;
  const match = trimmed.match(
    /\/storage\/v1\/object\/(?:public|sign|authenticated)\/voice-messages\/([^?]+)/,
  );
  if (match?.[1]) {
    try {
      return decodeURIComponent(match[1]);
    } catch {
      return match[1];
    }
  }
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    return trimmed.replace(/^\/?(?:voice-messages\/)?/, '');
  }
  return null;
}

export const VoiceMessagePlayer: React.FC<VoiceMessagePlayerProps> = React.memo(
  ({messageId, audioUrl, initialDuration = 0, isOwn = false, label = 'Voice message'}) => {
    const safeFallbackUrl = sanitizeHttpUrl(audioUrl) || '';
    const objectPath = extractVoiceObjectPath(audioUrl);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const signedCacheRef = useRef<{url: string; expiresAt: number} | null>(null);

    const [activeSrc, setActiveSrc] = useState<string>(objectPath ? '' : safeFallbackUrl);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isBuffering, setIsBuffering] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState<number>(initialDuration > 0 ? initialDuration : 0);

    useEffect(() => {
      if (initialDuration > 0 && duration === 0) {
        setDuration(initialDuration);
      }
    }, [initialDuration, duration]);

    useEffect(() => {
      signedCacheRef.current = null;
      setActiveSrc(objectPath ? '' : safeFallbackUrl);
    }, [audioUrl, objectPath, safeFallbackUrl]);

    // Global mutual exclusion: pause this player when any other voice message starts
    useEffect(() => {
      const handleOtherPlay = (evt: Event) => {
        const customEvt = evt as CustomEvent<{id?: string}>;
        if (customEvt.detail?.id && customEvt.detail.id !== messageId) {
          const audio = audioRef.current;
          if (audio && !audio.paused) {
            audio.pause();
          }
          setIsPlaying(false);
          setIsBuffering(false);
        }
      };

      window.addEventListener(VOICE_PLAY_EVENT, handleOtherPlay);
      return () => {
        window.removeEventListener(VOICE_PLAY_EVENT, handleOtherPlay);
        const audio = audioRef.current;
        if (audio) {
          audio.pause();
        }
      };
    }, [messageId]);

    if (!safeFallbackUrl && !objectPath) return null;

    const resolvePlayableUrl = async (): Promise<string> => {
      if (objectPath && isSupabaseConfigured) {
        const cached = signedCacheRef.current;
        if (cached && cached.expiresAt > Date.now() + 30_000) {
          return cached.url;
        }
        const {data, error} = await supabase.storage
          .from('voice-messages')
          .createSignedUrl(objectPath, 3600);
        if (!error && data?.signedUrl) {
          signedCacheRef.current = {
            url: data.signedUrl,
            expiresAt: Date.now() + 3600 * 1000,
          };
          return data.signedUrl;
        }
      }
      return safeFallbackUrl;
    };

    const togglePlay = async (e: React.MouseEvent) => {
      e.stopPropagation();
      const audio = audioRef.current;
      if (!audio) return;

      if (isPlaying) {
        audio.pause();
        setIsPlaying(false);
        return;
      }

      window.dispatchEvent(new CustomEvent(VOICE_PLAY_EVENT, {detail: {id: messageId}}));

      try {
        setIsBuffering(true);
        const playableUrl = await resolvePlayableUrl();
        if (!playableUrl) {
          setIsBuffering(false);
          return;
        }
        if (audio.src !== playableUrl) {
          setActiveSrc(playableUrl);
          audio.src = playableUrl;
        }
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      } finally {
        setIsBuffering(false);
      }
    };

    const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
      e.stopPropagation();
      const nextTime = Number(e.target.value);
      const audio = audioRef.current;
      if (audio && Number.isFinite(nextTime)) {
        audio.currentTime = nextTime;
      }
      setCurrentTime(nextTime);
    };

    const effectiveDuration = duration > 0 ? duration : initialDuration > 0 ? initialDuration : 1;
    const progressPct = Math.min(100, Math.max(0, (currentTime / effectiveDuration) * 100));

    return (
      <div
        dir="ltr"
        onClick={(e) => e.stopPropagation()}
        className={`flex items-center gap-3 rounded-2xl px-3 py-2 min-w-[195px] sm:min-w-[250px] max-w-full border transition-colors ${
          isOwn
            ? 'bg-slate-950/32 border-white/24 backdrop-blur-md'
            : 'bg-[#FFFFFF]/90 dark:bg-[#090909]/75 border-black/10 dark:border-white/10'
        }`}
      >
        <audio
          ref={audioRef}
          src={activeSrc || undefined}
          preload="none"
          playsInline
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) {
              setDuration(d);
            }
          }}
          onTimeUpdate={(e) => {
            setCurrentTime(e.currentTarget.currentTime);
          }}
          onWaiting={() => setIsBuffering(true)}
          onPlaying={() => {
            setIsBuffering(false);
            setIsPlaying(true);
          }}
          onPause={() => {
            setIsPlaying(false);
            setIsBuffering(false);
          }}
          onEnded={() => {
            setIsPlaying(false);
            setIsBuffering(false);
            setCurrentTime(0);
          }}
        />

        <button
          type="button"
          onClick={togglePlay}
          aria-label={label}
          className={`min-h-[40px] min-w-[40px] h-10 w-10 rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer ${
            isOwn
              ? 'bg-white text-blue-600 shadow-sm hover:bg-blue-50'
              : 'bg-[#E6C200]/18 dark:bg-[#F5D900]/18 text-[#171717] dark:text-[#F5D900] border border-[#E6C200]/45 dark:border-[#F5D900]/40 hover:bg-[#E6C200]/28'
          }`}
        >
          {isBuffering ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isPlaying ? (
            <Pause className="h-4 w-4 fill-current" />
          ) : (
            <Play className="h-4 w-4 fill-current ms-0.5" />
          )}
        </button>

        <div className="flex-1 min-w-0 flex flex-col gap-1">
          <div className="relative h-5 flex items-center">
            <div
              className={`w-full h-1.5 rounded-full overflow-hidden ${
                isOwn ? 'bg-white/25' : 'bg-black/12 dark:bg-white/15'
              }`}
            >
              <div
                className={`h-full rounded-full transition-[width] duration-75 ${
                  isOwn ? 'bg-white' : 'bg-[#E6C200] dark:bg-[#F5D900]'
                }`}
                style={{width: `${progressPct}%`}}
              />
            </div>

            <input
              type="range"
              min={0}
              max={effectiveDuration}
              step={0.1}
              value={Math.min(currentTime, effectiveDuration)}
              onChange={handleSeek}
              aria-label={label}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>

          <div
            className={`flex items-center justify-between text-[10px] font-mono tabular-nums leading-none ${
              isOwn ? 'text-blue-50/90' : 'text-[#777777] dark:text-[#A3A3A3]'
            }`}
          >
            <span>{formatAudioSeconds(isPlaying || currentTime > 0 ? currentTime : duration)}</span>
            {duration > 0 && (isPlaying || currentTime > 0) && (
              <span className="opacity-75">{formatAudioSeconds(duration)}</span>
            )}
          </div>
        </div>
      </div>
    );
  },
);

VoiceMessagePlayer.displayName = 'VoiceMessagePlayer';
