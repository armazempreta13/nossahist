import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Play, Pause, Volume2, VolumeX, Minimize2, Maximize2, Repeat } from 'lucide-react';

interface MusicPlayerProps {
    title: string;
    artist: string;
    lyric: string;
    syncedLyrics?: string;
    soundcloudUrl?: string;
    youtubeUrl?: string;
    shouldPlay?: boolean;
    inline?: boolean;
}

interface ParsedLyricLine {
    timeMs: number;
    text: string;
}

const parseLrc = (lrc?: string): ParsedLyricLine[] => {
    if (!lrc) return [];
    const lines: ParsedLyricLine[] = [];
    for (const rawLine of lrc.split('\n')) {
        const match = rawLine.match(/^\[(\d{2}):(\d{2})(?:\.(\d{2,3}))?\]\s*(.*)$/);
        if (!match) continue;
        const min = Number(match[1]);
        const sec = Number(match[2]);
        const fracStr = match[3] || '0';
        const msPart = fracStr.length === 2 ? Number(fracStr) * 10 : Number(fracStr);
        const timeMs = min * 60000 + sec * 1000 + msPart;
        const text = match[4].trim();
        if (text) {
            lines.push({ timeMs, text });
        }
    }
    return lines.sort((a, b) => a.timeMs - b.timeMs);
};

declare global {
    interface Window {
        SC: any;
        YT: any;
        onYouTubeIframeAPIReady?: () => void;
    }
}

const formatTime = (ms: number): string => {
    if (!ms || ms <= 0 || Number.isNaN(ms)) return '0:00';
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
};

const extractYouTubeId = (url?: string): string | null => {
    if (!url) return null;
    const trimmed = url.trim();
    if (!trimmed) return null;
    const match = trimmed.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
    if (match?.[1]) return match[1];
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
    return null;
};

const MusicPlayer: React.FC<MusicPlayerProps> = ({
    title,
    artist,
    lyric,
    syncedLyrics,
    soundcloudUrl,
    youtubeUrl,
    shouldPlay = false,
    inline = false,
}) => {
    const youtubeId = useMemo(() => extractYouTubeId(youtubeUrl), [youtubeUrl]);
    const useYouTube = Boolean(youtubeId);
    const parsedLyrics = useMemo(() => parseLrc(syncedLyrics), [syncedLyrics]);

    const [isPlaying, setIsPlaying] = useState(false);
    const [isBuffering, setIsBuffering] = useState(false);
    const [isLooping, setIsLooping] = useState(true);
    const [progress, setProgress] = useState(0);
    const [duration, setDuration] = useState(0);
    const [position, setPosition] = useState(0);
    const [volume, setVolume] = useState(85);
    const [isMuted, setIsMuted] = useState(false);
    const [isMinimized, setIsMinimized] = useState(false);
    const [widgetReady, setWidgetReady] = useState(false);
    const [loadError, setLoadError] = useState(false);

    const scIframeRef = useRef<HTMLIFrameElement>(null);
    const scWidgetRef = useRef<any>(null);
    const ytHostRef = useRef<HTMLDivElement>(null);
    const ytPlayerRef = useRef<any>(null);
    const progressInterval = useRef<ReturnType<typeof setInterval> | null>(null);
    const hasAutoStarted = useRef(false);
    const isFinished = useRef(false);
    const isLoopRestarting = useRef(false);
    const volumeRef = useRef({ volume: 85, isMuted: false });
    const loopRef = useRef(isLooping);

    volumeRef.current = { volume, isMuted };
    loopRef.current = isLooping;

    const clearProgress = useCallback(() => {
        if (progressInterval.current) {
            clearInterval(progressInterval.current);
            progressInterval.current = null;
        }
    }, []);

    // YouTube Player Initialization (StrictMode-safe + unoccluded portal on document.body)
    useEffect(() => {
        if (!useYouTube || !youtubeId) return;

        let cancelled = false;
        setWidgetReady(false);
        setLoadError(false);
        setIsPlaying(false);
        setIsBuffering(false);
        setProgress(0);
        setPosition(0);
        setDuration(0);

        const mountPlayer = () => {
            if (cancelled || !ytHostRef.current || !window.YT?.Player) return;

            if (ytPlayerRef.current?.destroy) {
                try {
                    ytPlayerRef.current.destroy();
                } catch {
                    // ignore cleanup error
                }
                ytPlayerRef.current = null;
            }

            ytHostRef.current.innerHTML = '';
            const mountNode = document.createElement('div');
            mountNode.className = 'w-full h-full';
            ytHostRef.current.appendChild(mountNode);

            ytPlayerRef.current = new window.YT.Player(mountNode, {
                videoId: youtubeId,
                width: '200',
                height: '113',
                playerVars: {
                    autoplay: shouldPlay ? 1 : 0,
                    controls: 0,
                    disablekb: 1,
                    fs: 0,
                    iv_load_policy: 3,
                    modestbranding: 1,
                    playsinline: 1,
                    rel: 0,
                    origin: window.location.origin,
                },
                events: {
                    onReady: (event: any) => {
                        if (cancelled) {
                            event.target?.destroy?.();
                            return;
                        }
                        setWidgetReady(true);
                        const { volume: v, isMuted: m } = volumeRef.current;
                        event.target.setVolume(m ? 0 : v);
                        const durSec = event.target.getDuration?.() || 0;
                        if (durSec > 0) setDuration(durSec * 1000);
                        if (shouldPlay && !hasAutoStarted.current) {
                            hasAutoStarted.current = true;
                            try {
                                event.target.playVideo?.();
                            } catch {
                                // fallback gesture listener handles strict autoplay browsers
                            }
                        }
                    },
                    onStateChange: (event: any) => {
                        if (cancelled || !window.YT?.PlayerState) return;
                        const state = event.data;
                        if (state === window.YT.PlayerState.BUFFERING) {
                            setIsBuffering(true);
                        } else if (state === window.YT.PlayerState.PLAYING) {
                            isLoopRestarting.current = false;
                            setIsBuffering(false);
                            setIsPlaying(true);
                            isFinished.current = false;
                            clearProgress();
                            progressInterval.current = setInterval(() => {
                                const p = ytPlayerRef.current;
                                if (!p?.getDuration || !p?.getCurrentTime) return;
                                const durMs = (p.getDuration() || 0) * 1000;
                                const posMs = (p.getCurrentTime() || 0) * 1000;
                                if (durMs > 0) {
                                    setDuration(prev => (Math.abs(prev - durMs) > 500 ? durMs : prev));
                                    setPosition(posMs);
                                    setProgress((posMs / durMs) * 100);
                                }
                            }, 200);
                        } else if (state === window.YT.PlayerState.PAUSED) {
                            if (isLoopRestarting.current) return;
                            setIsBuffering(false);
                            setIsPlaying(false);
                            clearProgress();
                        } else if (state === window.YT.PlayerState.ENDED) {
                            setIsBuffering(false);
                            clearProgress();
                            if (loopRef.current) {
                                isLoopRestarting.current = true;
                                isFinished.current = false;
                                setProgress(0);
                                setPosition(0);
                                ytPlayerRef.current?.seekTo?.(0, true);
                                setTimeout(() => {
                                    if (!cancelled) {
                                        ytPlayerRef.current?.playVideo?.();
                                    }
                                }, 80);
                            } else {
                                setIsPlaying(false);
                                setProgress(100);
                                const durMs = (ytPlayerRef.current?.getDuration?.() || 0) * 1000;
                                if (durMs > 0) setPosition(durMs);
                                isFinished.current = true;
                            }
                        }
                    },
                    onError: () => {
                        if (cancelled) return;
                        isLoopRestarting.current = false;
                        setIsBuffering(false);
                        setLoadError(true);
                        setIsPlaying(false);
                        clearProgress();
                    },
                },
            });
        };

        if (window.YT?.Player) {
            mountPlayer();
        } else {
            const prevReady = window.onYouTubeIframeAPIReady;
            window.onYouTubeIframeAPIReady = () => {
                prevReady?.();
                mountPlayer();
            };
            const existingScript = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
            if (!existingScript) {
                const script = document.createElement('script');
                script.src = 'https://www.youtube.com/iframe_api';
                script.async = true;
                script.onerror = () => setLoadError(true);
                document.body.appendChild(script);
            }
        }

        return () => {
            cancelled = true;
            clearProgress();
            if (ytPlayerRef.current?.destroy) {
                try {
                    ytPlayerRef.current.destroy();
                } catch {
                    // ignore
                }
                ytPlayerRef.current = null;
            }
            if (ytHostRef.current) {
                ytHostRef.current.innerHTML = '';
            }
        };
    }, [useYouTube, youtubeId, clearProgress]);

    // SoundCloud Player Initialization (fallback when youtubeUrl is empty)
    const initSoundCloudWidget = useCallback(() => {
        if (!scIframeRef.current || !window.SC?.Widget) return;

        setWidgetReady(false);
        setLoadError(false);

        try {
            const widget = window.SC.Widget(scIframeRef.current);
            scWidgetRef.current = widget;

            widget.bind(window.SC.Widget.Events.READY, () => {
                setWidgetReady(true);
                const { volume: v, isMuted: m } = volumeRef.current;
                widget.setVolume(m ? 0 : v);
                widget.getDuration((dur: number) => {
                    if (dur > 0) setDuration(dur);
                });
            });

            widget.bind(window.SC.Widget.Events.PLAY, () => {
                setIsPlaying(true);
                setIsBuffering(false);
                isFinished.current = false;
                clearProgress();
                progressInterval.current = setInterval(() => {
                    if (!scWidgetRef.current) return;
                    scWidgetRef.current.getDuration((dur: number) => {
                        scWidgetRef.current.getPosition((pos: number) => {
                            if (dur > 0) {
                                setDuration(dur);
                                setPosition(pos);
                                setProgress((pos / dur) * 100);
                            }
                        });
                    });
                }, 400);
            });

            widget.bind(window.SC.Widget.Events.PLAY_PROGRESS, (e: any) => {
                if (e && e.relativePosition !== undefined) {
                    setProgress(e.relativePosition * 100);
                    if (e.currentPosition !== undefined) {
                        setPosition(e.currentPosition);
                    }
                }
            });

            widget.bind(window.SC.Widget.Events.PAUSE, () => {
                if (!isFinished.current) {
                    setIsPlaying(false);
                    clearProgress();
                }
            });

            widget.bind(window.SC.Widget.Events.FINISH, () => {
                widget.getPosition((pos: number) => {
                    widget.getDuration((dur: number) => {
                        const pct = dur > 0 ? (pos / dur) * 100 : 0;
                        if (pct >= 98) {
                            if (loopRef.current) {
                                isFinished.current = false;
                                widget.seekTo(0);
                                widget.play();
                            } else {
                                setIsPlaying(false);
                                setProgress(100);
                                if (dur > 0) setPosition(dur);
                                clearProgress();
                                isFinished.current = true;
                            }
                        } else {
                            isFinished.current = false;
                            widget.seekTo(pos);
                            widget.play();
                        }
                    });
                });
            });

            widget.bind(window.SC.Widget.Events.ERROR, () => {
                setLoadError(true);
                setIsPlaying(false);
                clearProgress();
            });
        } catch {
            setLoadError(true);
        }
    }, [clearProgress]);

    useEffect(() => {
        if (useYouTube) return;

        if (!window.SC) {
            const existingScript = document.querySelector('script[src="https://w.soundcloud.com/player/api.js"]');
            if (!existingScript) {
                const script = document.createElement('script');
                script.src = "https://w.soundcloud.com/player/api.js";
                script.async = true;
                script.onload = () => initSoundCloudWidget();
                script.onerror = () => setLoadError(true);
                document.body.appendChild(script);
            } else {
                existingScript.addEventListener('load', initSoundCloudWidget);
            }
        } else {
            initSoundCloudWidget();
        }

        return () => clearProgress();
    }, [useYouTube, soundcloudUrl, initSoundCloudWidget, clearProgress]);

    // Auto-start + fallback first-gesture autoplay unlock if browser blocks unmuted autoplay
    useEffect(() => {
        if (!shouldPlay || !widgetReady) return;

        if (!hasAutoStarted.current) {
            hasAutoStarted.current = true;
            isFinished.current = false;

            if (useYouTube && ytPlayerRef.current) {
                try {
                    ytPlayerRef.current.playVideo?.();
                } catch {
                    // ignore
                }
            } else if (scWidgetRef.current) {
                scWidgetRef.current.play();
            }
        }

        if (isPlaying) return;

        const unlockOnGesture = () => {
            if (useYouTube && ytPlayerRef.current?.playVideo) {
                const state = ytPlayerRef.current.getPlayerState?.();
                if (state !== window.YT?.PlayerState?.PLAYING) {
                    ytPlayerRef.current.playVideo();
                }
            } else if (scWidgetRef.current?.play) {
                scWidgetRef.current.play();
            }
        };

        window.addEventListener('pointerdown', unlockOnGesture, { once: true, passive: true });
        window.addEventListener('keydown', unlockOnGesture, { once: true, passive: true });
        return () => {
            window.removeEventListener('pointerdown', unlockOnGesture);
            window.removeEventListener('keydown', unlockOnGesture);
        };
    }, [shouldPlay, widgetReady, useYouTube, isPlaying]);

    // Sync volume
    useEffect(() => {
        if (!widgetReady) return;
        const targetVolume = isMuted ? 0 : volume;
        if (useYouTube && ytPlayerRef.current?.setVolume) {
            ytPlayerRef.current.setVolume(targetVolume);
        } else if (scWidgetRef.current?.setVolume) {
            scWidgetRef.current.setVolume(targetVolume);
        }
    }, [volume, isMuted, widgetReady, useYouTube]);

    const togglePlay = useCallback(() => {
        if (!widgetReady) return;

        if (useYouTube && ytPlayerRef.current) {
            if (isFinished.current) {
                isFinished.current = false;
                setProgress(0);
                setPosition(0);
                ytPlayerRef.current.seekTo?.(0, true);
                ytPlayerRef.current.playVideo?.();
                return;
            }
            if (isPlaying) {
                isLoopRestarting.current = false;
                ytPlayerRef.current.pauseVideo?.();
            } else {
                ytPlayerRef.current.playVideo?.();
            }
            return;
        }

        if (!scWidgetRef.current) return;
        if (isFinished.current) {
            isFinished.current = false;
            setProgress(0);
            setPosition(0);
            scWidgetRef.current.seekTo(0);
            scWidgetRef.current.play();
            return;
        }
        if (isPlaying) {
            scWidgetRef.current.pause();
        } else {
            scWidgetRef.current.play();
        }
    }, [widgetReady, useYouTube, isPlaying]);

    // MediaSession metadata for mobile background & lock screen controls
    useEffect(() => {
        if (!('mediaSession' in navigator)) return;
        try {
            navigator.mediaSession.metadata = new MediaMetadata({
                title,
                artist,
                artwork: youtubeId
                    ? [{ src: `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`, sizes: '480x360', type: 'image/jpeg' }]
                    : [],
            });
            navigator.mediaSession.setActionHandler('play', () => {
                if (!isPlaying) togglePlay();
            });
            navigator.mediaSession.setActionHandler('pause', () => {
                if (isPlaying) togglePlay();
            });
        } catch {
            // ignore unsupported browser features
        }
    }, [title, artist, youtubeId, isPlaying, togglePlay]);

    const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!widgetReady || duration <= 0) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        const targetMs = duration * ratio;

        if (useYouTube && ytPlayerRef.current?.seekTo) {
            ytPlayerRef.current.seekTo(targetMs / 1000, true);
        } else if (scWidgetRef.current?.seekTo) {
            scWidgetRef.current.seekTo(targetMs);
        }

        setPosition(targetMs);
        setProgress(ratio * 100);
    };

    const externalHref = useYouTube && youtubeId
        ? `https://www.youtube.com/watch?v=${youtubeId}`
        : (soundcloudUrl?.trim() || 'https://www.youtube.com/results?search_query=Venere+Vai+Venus+Deusa');

    const thumbUrl = useYouTube && youtubeId
        ? `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`
        : null;

    const activeLyricIndex = useMemo(() => {
        if (parsedLyrics.length === 0) return -1;
        let active = -1;
        for (let i = 0; i < parsedLyrics.length; i++) {
            if (position + 250 >= parsedLyrics[i].timeMs) {
                active = i;
            } else {
                break;
            }
        }
        return active;
    }, [parsedLyrics, position]);

    const currentLyricText = activeLyricIndex >= 0
        ? parsedLyrics[activeLyricIndex].text
        : (lyric?.replace(/"/g, '') || '');

    const nextLyricText = activeLyricIndex >= 0 && activeLyricIndex + 1 < parsedLyrics.length
        ? parsedLyrics[activeLyricIndex + 1].text
        : '';

    const containerPositionClass = inline
        ? 'relative w-full max-w-[min(360px,92vw)] mx-auto z-20'
        : `fixed bottom-4 right-4 z-[200] transition-all duration-700 ${
              shouldPlay ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 pointer-events-none'
          } ${isMinimized ? 'w-auto' : 'left-4 md:left-auto md:right-6 md:bottom-6 md:w-[310px]'}`;

    // Clipped behind root background on document.body so OOPIF video layer never paints visibly
    const mediaPortal = typeof document !== 'undefined'
        ? createPortal(
              <div
                  className="fixed bottom-2 right-2 w-[200px] h-[113px] overflow-hidden opacity-0 pointer-events-none -z-10"
                  style={{ clipPath: 'inset(50%)' }}
                  aria-hidden="true"
              >
                  {useYouTube ? (
                      <div ref={ytHostRef} className="w-full h-full" />
                  ) : (
                      <iframe
                          key={externalHref}
                          ref={scIframeRef}
                          title="Reprodutor SoundCloud"
                          width="200"
                          height="166"
                          scrolling="no"
                          frameBorder="no"
                          allow="autoplay"
                          src={`https://w.soundcloud.com/player/?url=${encodeURIComponent(externalHref)}&color=%23b88fd1&auto_play=false&hide_related=true&show_comments=false&show_user=false&show_reposts=false&show_teaser=false&visual=false&single_active=false`}
                      />
                  )}
              </div>,
              document.body
          )
        : null;

    return (
        <>
            {mediaPortal}

            <aside aria-label="Música" className={containerPositionClass}>
                {!inline && isMinimized ? (
                    <div className="flex items-center gap-2 bg-warm-white/95 rounded-full px-3 py-2 border border-lilac/40 shadow-lg">
                        <button
                            onClick={togglePlay}
                            className="w-8 h-8 rounded-full bg-purple text-white flex items-center justify-center hover:bg-plum transition-colors"
                            aria-label={isPlaying ? "Pausar música" : "Tocar música"}
                        >
                            {isPlaying ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />}
                        </button>
                        <div className="pr-1 max-w-[140px]">
                            <p className="font-crimson text-xs font-semibold text-text-dark truncate">{title}</p>
                            <p className="font-karla text-[10px] text-text-soft truncate">{artist}</p>
                        </div>
                        <button
                            onClick={() => setIsMinimized(false)}
                            className="p-1.5 rounded-full text-text-soft hover:text-text-dark hover:bg-lilac/20 transition-colors"
                            aria-label="Expandir player de música"
                        >
                            <Maximize2 size={14} />
                        </button>
                    </div>
                ) : (
                    <div className="bg-warm-white/95 rounded-2xl p-3 sm:p-3.5 border border-lilac/45 shadow-xl">
                        <div className="flex gap-3 items-center mb-2">
                            <div className="w-11 h-11 bg-gradient-to-br from-purple to-plum rounded-xl shrink-0 shadow-sm relative overflow-hidden flex items-center justify-center">
                                {thumbUrl && (
                                    <img
                                        src={thumbUrl}
                                        alt={`${title} - ${artist}`}
                                        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
                                            isPlaying ? 'opacity-45' : 'opacity-85'
                                        }`}
                                    />
                                )}
                                {isPlaying ? (
                                    <div className="relative z-10 flex items-end gap-0.5 h-4" aria-hidden="true">
                                        <span className="w-1 h-full bg-white rounded-full eq-bar" />
                                        <span className="w-1 h-full bg-white rounded-full eq-bar eq-bar-2" />
                                        <span className="w-1 h-full bg-white rounded-full eq-bar eq-bar-3" />
                                        <span className="w-1 h-full bg-white rounded-full eq-bar eq-bar-4" />
                                    </div>
                                ) : (
                                    <span className="relative z-10 text-base text-white drop-shadow select-none">♪</span>
                                )}
                            </div>
                            <div className="flex-1 min-w-0 text-left">
                                <div className="font-crimson text-base font-semibold text-text-dark leading-tight truncate">{title}</div>
                                <div className="font-karla text-xs text-text-soft truncate">
                                    {isBuffering ? 'carregando áudio...' : artist}
                                </div>
                            </div>
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => setIsLooping(l => !l)}
                                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                                        isLooping ? 'text-plum bg-lilac/30' : 'text-text-soft/60 hover:bg-lilac/20'
                                    }`}
                                    aria-label={isLooping ? 'Desativar repetição' : 'Repetir música'}
                                    title={isLooping ? 'Repetição ativa' : 'Repetir música'}
                                    aria-pressed={isLooping}
                                >
                                    <Repeat size={14} />
                                </button>
                                <button
                                    onClick={togglePlay}
                                    disabled={!widgetReady && !loadError}
                                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-all disabled:opacity-40 ${
                                        isPlaying
                                            ? 'bg-plum text-white shadow-sm'
                                            : 'bg-lilac/45 hover:bg-plum hover:text-white text-text-dark'
                                    }`}
                                    aria-label={isPlaying ? "Pausar música" : "Tocar música"}
                                >
                                    {isPlaying ? <Pause size={15} /> : <Play size={15} className="ml-0.5" />}
                                </button>
                                {!inline && (
                                    <button
                                        onClick={() => setIsMinimized(true)}
                                        className="w-7 h-7 rounded-full text-text-soft hover:text-text-dark hover:bg-lilac/20 flex items-center justify-center transition-colors"
                                        aria-label="Minimizar player"
                                    >
                                        <Minimize2 size={13} />
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="space-y-1 mb-1.5">
                            <div
                                role="slider"
                                tabIndex={0}
                                aria-label="Progresso da música"
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={Math.round(progress)}
                                onClick={handleSeek}
                                className="w-full h-1.5 bg-lilac/25 rounded-full overflow-hidden cursor-pointer"
                            >
                                <div
                                    className="h-full bg-gradient-to-r from-purple to-plum rounded-full transition-[width] duration-300 ease-linear"
                                    style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                                />
                            </div>
                            <div className="flex items-center justify-between text-[10px] font-karla text-text-soft/80">
                                <span>{formatTime(position)}</span>
                                <div className="flex items-center gap-1.5">
                                    <button
                                        onClick={() => setIsMuted(m => !m)}
                                        className="hover:text-text-dark transition-colors"
                                        aria-label={isMuted ? "Ativar som" : "Silenciar"}
                                    >
                                        {isMuted || volume === 0 ? <VolumeX size={12} /> : <Volume2 size={12} />}
                                    </button>
                                    <input
                                        type="range"
                                        min={0}
                                        max={100}
                                        value={isMuted ? 0 : volume}
                                        onChange={(e) => {
                                            const val = Number(e.target.value);
                                            setVolume(val);
                                            if (val > 0 && isMuted) setIsMuted(false);
                                        }}
                                        aria-label="Volume da música"
                                        className="w-16 h-1 accent-purple cursor-pointer"
                                    />
                                </div>
                                <span>{duration > 0 ? formatTime(duration) : '--:--'}</span>
                            </div>
                        </div>

                        <div className="min-h-[2.1rem] flex flex-col items-center justify-center text-center px-2">
                            {loadError ? (
                                <span className="font-cormorant text-xs italic text-text-soft">
                                    Não foi possível carregar o áudio neste navegador.
                                </span>
                            ) : (
                                <>
                                    <p
                                        key={`${activeLyricIndex}-${currentLyricText}`}
                                        className="font-cormorant text-sm italic text-text-dark leading-snug animate-fadeInMessage"
                                    >
                                        {currentLyricText}
                                    </p>
                                    {nextLyricText && (
                                        <p className="font-cormorant text-[11px] italic text-text-soft/60 leading-tight truncate max-w-full mt-0.5">
                                            {nextLyricText}
                                        </p>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                )}
            </aside>
        </>
    );
};

export default MusicPlayer;
