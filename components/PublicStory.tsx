import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { Post, SiteConfig } from '../types';
import MusicPlayer from './MusicPlayer';
import {
    ChevronDown,
    Fingerprint,
    Sparkles,
    Heart,
    Moon,
    Sun,
    BookOpen,
    X,
    ChevronLeft,
    ChevronRight,
    RotateCcw,
    MapPin,
    Calendar,
    Lock,
    CheckCheck,
    Maximize2,
    ImageOff,
} from 'lucide-react';

interface PublicStoryProps {
    posts: Post[];
    config: SiteConfig;
    isDarkMode: boolean;
    onToggleDarkMode: () => void;
    onAdminClick: () => void;
    initialChapterId?: string | null;
}

const getDaysTogether = (startDate?: string): number | null => {
    if (!startDate) return null;
    const start = new Date(`${startDate}T00:00:00`);
    if (Number.isNaN(start.getTime())) return null;
    const diff = Date.now() - start.getTime();
    return Math.max(1, Math.floor(diff / (1000 * 60 * 60 * 24)));
};

const renderFormattedParagraph = (text: string): React.ReactNode => {
    const parts = text.split(/(\*[^*]+\*)/g);
    return parts.map((part, idx) => {
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
            return (
                <em key={idx} className="italic text-plum font-medium">
                    {part.slice(1, -1)}
                </em>
            );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
};

// 3D Tilt Card with subtle pointer glare (disabled on touch devices)
const TiltCard: React.FC<{ children: React.ReactNode; className?: string; isActive: boolean }> = ({
    children,
    className = '',
    isActive,
}) => {
    const cardRef = useRef<HTMLDivElement>(null);
    const [transform, setTransform] = useState('');
    const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!isActive || !cardRef.current) return;
        if (window.matchMedia('(pointer: coarse)').matches) return;

        const { left, top, width, height } = cardRef.current.getBoundingClientRect();
        const x = (e.clientX - left) / width - 0.5;
        const y = (e.clientY - top) / height - 0.5;

        const rotateY = x * 12;
        const rotateX = -y * 12;
        setTransform(`perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.015)`);
        setGlare({ x: (x + 0.5) * 100, y: (y + 0.5) * 100, opacity: 0.18 });
    };

    const handleMouseLeave = () => {
        setTransform('perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)');
        setGlare(prev => ({ ...prev, opacity: 0 }));
    };

    return (
        <div
            ref={cardRef}
            className={`relative transition-transform duration-500 ease-out will-change-transform ${className}`}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            style={{
                transform: isActive ? transform : 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)',
            }}
        >
            {children}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-300"
                style={{
                    opacity: glare.opacity,
                    background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.65), transparent 60%)`,
                }}
            />
        </div>
    );
};

// Resilient Story Image with shimmer & romantic fallback
const StoryImage: React.FC<{
    src?: string;
    alt: string;
    caption?: string;
    onOpenLightbox: () => void;
}> = ({ src, alt, caption, onOpenLightbox }) => {
    const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>(src ? 'loading' : 'error');

    useEffect(() => {
        setStatus(src ? 'loading' : 'error');
    }, [src]);

    return (
        <div
            role="button"
            tabIndex={0}
            onClick={onOpenLightbox}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenLightbox();
                }
            }}
            aria-label={`Ampliar foto: ${alt}`}
            className="relative aspect-[4/5] md:aspect-[16/10] overflow-hidden rounded-2xl shadow-2xl border border-soft-gray/30 bg-warm-white cursor-zoom-in group"
        >
            {status === 'loading' && (
                <div className="absolute inset-0 bg-gradient-to-r from-lilac/15 via-rose/25 to-lilac/15 animate-pulse" />
            )}

            {status === 'error' || !src ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-lilac/20 via-warm-white to-rose/25">
                    <ImageOff size={32} className="text-plum/50 mb-3" />
                    <p className="font-cormorant italic text-xl text-text-dark">{alt}</p>
                    {caption && (
                        <p className="font-karla text-xs text-text-soft mt-2 whitespace-pre-line">{caption}</p>
                    )}
                </div>
            ) : (
                <img
                    src={src}
                    alt={alt}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onLoad={() => setStatus('loaded')}
                    onError={() => setStatus('error')}
                    className={`w-full h-full object-cover transition-all duration-700 group-hover:scale-105 ${
                        status === 'loaded' ? 'opacity-100' : 'opacity-0'
                    }`}
                />
            )}

            <div className="absolute top-3 right-3 p-2 rounded-full bg-black/35 text-white/90 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity">
                <Maximize2 size={14} />
            </div>

            {caption && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-6 pt-14 flex items-end">
                    <p className="text-white font-cormorant italic text-lg md:text-2xl leading-snug whitespace-pre-line">
                        {caption}
                    </p>
                </div>
            )}
        </div>
    );
};

// Seamless Auto-Playing Fluid Photo Carousel for Minimal Mode (explicit GPU slide + Ken Burns + progress bar)
const MinimalCarousel: React.FC<{
    items: Post[];
    paused: boolean;
    onOpenLightbox: (postId: string) => void;
}> = ({ items, paused, onOpenLightbox }) => {
    const [currentIdx, setCurrentIdx] = useState(0);
    const [prevIdx, setPrevIdx] = useState<number | null>(null);
    const [direction, setDirection] = useState<1 | -1>(1);
    const [transitionTick, setTransitionTick] = useState(0);
    const [isHovered, setIsHovered] = useState(false);
    const touchStartX = useRef<number | null>(null);

    const safeIdx = items.length > 0 ? currentIdx % items.length : 0;
    const currentItem = items[safeIdx];
    const leavingItem = prevIdx !== null && prevIdx !== safeIdx ? items[prevIdx % items.length] : null;

    const goToIndex = useCallback(
        (nextIndex: number, dir: 1 | -1 = 1) => {
            if (items.length <= 1) return;
            const normalized = ((nextIndex % items.length) + items.length) % items.length;
            if (normalized === safeIdx) return;
            setDirection(dir);
            setPrevIdx(safeIdx);
            setCurrentIdx(normalized);
            setTransitionTick(t => t + 1);
        },
        [items.length, safeIdx]
    );

    useEffect(() => {
        if (items.length <= 1 || paused) return;
        const timer = setInterval(() => {
            goToIndex(safeIdx + 1, 1);
        }, 3800);
        return () => clearInterval(timer);
    }, [items.length, paused, safeIdx, goToIndex]);

    if (!items.length || !currentItem) return null;

    const goPrev = (e?: React.MouseEvent) => {
        e?.stopPropagation();
        goToIndex(safeIdx - 1, -1);
    };

    const goNext = (e?: React.MouseEvent) => {
        e?.stopPropagation();
        goToIndex(safeIdx + 1, 1);
    };

    return (
        <div
            className="max-w-[360px] w-full mx-auto space-y-2.5"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onTouchStart={(e) => {
                touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
                if (touchStartX.current === null) return;
                const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
                const diff = touchStartX.current - endX;
                if (Math.abs(diff) > 36) {
                    if (diff > 0) goNext();
                    else goPrev();
                }
                touchStartX.current = null;
            }}
        >
            <div
                role="button"
                tabIndex={0}
                onClick={() => onOpenLightbox(currentItem.id)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onOpenLightbox(currentItem.id);
                    }
                }}
                aria-label={`Ver foto ${safeIdx + 1} de ${items.length}: ${currentItem.title}`}
                className="relative h-[300px] sm:h-[340px] w-full rounded-2xl overflow-hidden shadow-xl border border-soft-gray/35 bg-warm-white cursor-zoom-in group"
            >
                {/* Outgoing slide */}
                {leavingItem && (
                    <div
                        key={`exit-${leavingItem.id}-${transitionTick}`}
                        className={`absolute inset-0 z-0 will-change-transform ${
                            direction === 1 ? 'carousel-exit-next' : 'carousel-exit-prev'
                        }`}
                    >
                        <img
                            src={leavingItem.imageUrl}
                            alt=""
                            aria-hidden="true"
                            referrerPolicy="no-referrer"
                            className="absolute inset-0 h-full w-full object-cover scale-110 blur-xl opacity-35"
                        />
                        <img
                            src={leavingItem.imageUrl}
                            alt={leavingItem.title}
                            referrerPolicy="no-referrer"
                            className="relative z-10 h-full w-full object-contain"
                        />
                    </div>
                )}

                {/* Incoming / active slide with subtle Ken Burns drift (uncropped object-contain) */}
                <div
                    key={`enter-${currentItem.id}-${transitionTick}`}
                    className={`absolute inset-0 z-10 will-change-transform ${
                        transitionTick > 0
                            ? direction === 1
                                ? 'carousel-enter-next'
                                : 'carousel-enter-prev'
                            : ''
                    }`}
                >
                    <img
                        src={currentItem.imageUrl}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 h-full w-full object-cover scale-110 blur-xl opacity-35"
                    />
                    <img
                        src={currentItem.imageUrl}
                        alt={currentItem.title}
                        referrerPolicy="no-referrer"
                        className="relative z-10 h-full w-full object-contain carousel-ken-burns will-change-transform"
                    />
                </div>

                {/* Counter pill */}
                <span className="pointer-events-none absolute top-2.5 right-2.5 z-20 text-[10px] font-karla text-white/90 bg-black/45 px-2 py-0.5 rounded-full backdrop-blur-xs">
                    {safeIdx + 1}/{items.length}
                </span>

                {/* Animated slide timer bar */}
                {items.length > 1 && !paused && (
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] z-30 bg-white/15">
                        <div
                            key={`prog-${transitionTick}`}
                            className="h-full w-full bg-lilac carousel-progress-bar"
                        />
                    </div>
                )}

                {items.length > 1 && (
                    <>
                        <button
                            type="button"
                            onClick={goPrev}
                            aria-label="Foto anterior"
                            className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-black/35 hover:bg-black/55 text-white flex items-center justify-center backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                        >
                            <ChevronLeft size={16} />
                        </button>
                        <button
                            type="button"
                            onClick={goNext}
                            aria-label="Próxima foto"
                            className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-black/35 hover:bg-black/55 text-white flex items-center justify-center backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                        >
                            <ChevronRight size={16} />
                        </button>
                    </>
                )}
            </div>

            <p
                key={`cap-${currentItem.id}-${transitionTick}`}
                className="text-text-soft font-cormorant italic text-sm leading-snug text-center line-clamp-2 min-h-[2.25rem] flex items-center justify-center px-2 animate-fadeInMessage"
            >
                {currentItem.imageCaption?.replace(/\n/g, ' ') || currentItem.title}
            </p>

            {items.length > 1 && (
                <div className="flex items-center justify-center gap-1.5" role="tablist" aria-label="Selecionar foto">
                    {items.map((item, idx) => (
                        <button
                            key={item.id}
                            type="button"
                            role="tab"
                            aria-selected={idx === safeIdx}
                            aria-label={`Foto ${idx + 1}: ${item.title}`}
                            onClick={() => goToIndex(idx, idx >= safeIdx ? 1 : -1)}
                            className={`h-1.5 rounded-full transition-all duration-500 ${
                                idx === safeIdx ? 'w-6 bg-plum' : 'w-1.5 bg-purple/35 hover:bg-purple/60'
                            }`}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

const introLines = [
    "Antes de ler cada memória, eu queria que você soubesse que",
    "cada detalhe aqui foi guardado com todo o cuidado do mundo.",
    "Porque a nossa história não é só sobre o passado, é sobre o",
    "futuro que a gente começou a construir naquele exato dia."
];

const PublicStory: React.FC<PublicStoryProps> = ({
    posts,
    config,
    isDarkMode,
    onToggleDarkMode,
    onAdminClick,
    initialChapterId = null,
}) => {
    const [activePostId, setActivePostId] = useState<string | null>(posts[0]?.id ?? null);
    const [hasStarted, setHasStarted] = useState(Boolean(initialChapterId));
    const [scrollProgress, setScrollProgress] = useState(0);
    const [introOpacity, setIntroOpacity] = useState(1);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [proposalRevealed, setProposalRevealed] = useState(false);
    const [proposalAccepted, setProposalAccepted] = useState(false);
    const [lightboxPostId, setLightboxPostId] = useState<string | null>(null);
    const [chatReplayKey, setChatReplayKey] = useState<Record<string, number>>({});
    const [keystrokes, setKeystrokes] = useState('');
    const [likedPosts, setLikedPosts] = useState<string[]>(() => {
        try {
            const raw = localStorage.getItem('nh_likes');
            return raw ? JSON.parse(raw) : [];
        } catch {
            return [];
        }
    });

    const postRefs = useRef<Record<string, HTMLElement | null>>({});

    const daysTogether = useMemo(() => getDaysTogether(config.startDate), [config.startDate]);
    const imagePosts = useMemo(() => posts.filter(p => p.type === 'image' && p.imageUrl), [posts]);
    const minimalCarouselPosts = useMemo(
        () => imagePosts.filter(p => p.id !== 'tempo-de-espera' && !p.imageUrl?.includes('8Lx35J7')),
        [imagePosts]
    );
    const activeLightboxList = config.minimalMode ? minimalCarouselPosts : imagePosts;

    const activeIndex = useMemo(
        () => Math.max(0, posts.findIndex(p => p.id === activePostId)),
        [posts, activePostId]
    );

    const activePost = posts[activeIndex] ?? null;

    const scrollToChapter = useCallback((id: string) => {
        const el = postRefs.current[id];
        if (!el) return;
        const offset = window.innerWidth < 768 ? 84 : 92;
        const top = el.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top, behavior: 'smooth' });
        setActivePostId(id);
        setDrawerOpen(false);
    }, []);

    const handleStartStory = () => {
        setHasStarted(true);
        setTimeout(() => {
            if (posts.length > 0) setActivePostId(posts[0].id);
        }, 400);
    };

    const toggleLikePost = (id: string) => {
        setLikedPosts(prev => {
            const next = prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id];
            try {
                localStorage.setItem('nh_likes', JSON.stringify(next));
            } catch {
                // ignore storage quota issues
            }
            return next;
        });
    };

    // Jump to initial chapter if coming back from Admin preview
    useEffect(() => {
        if (initialChapterId && hasStarted) {
            const timer = setTimeout(() => scrollToChapter(initialChapterId), 150);
            return () => clearTimeout(timer);
        }
    }, [initialChapterId, hasStarted, scrollToChapter]);

    // Scroll focus, progress bar, and intro opacity
    useEffect(() => {
        if (!hasStarted) return;

        let rafId: number | null = null;
        const handleScroll = () => {
            if (rafId !== null) return;
            rafId = window.requestAnimationFrame(() => {
                const currentScroll = window.scrollY;
                const docHeight = document.documentElement.scrollHeight - window.innerHeight;
                setScrollProgress(docHeight > 0 ? Math.min(100, Math.max(0, (currentScroll / docHeight) * 100)) : 0);

                const fadePoint = window.innerHeight * 0.65;
                setIntroOpacity(Math.max(0, 1 - currentScroll / fadePoint));

                const viewportCenter = window.innerHeight * 0.45;
                let closestId: string | null = null;
                let minDistance = Infinity;

                for (const post of posts) {
                    const el = postRefs.current[post.id];
                    if (!el) continue;
                    const rect = el.getBoundingClientRect();
                    const elCenter = rect.top + rect.height / 2;
                    const dist = Math.abs(viewportCenter - elCenter);
                    if (dist < minDistance) {
                        minDistance = dist;
                        closestId = post.id;
                    }
                }

                if (closestId) {
                    setActivePostId(prev => (prev === closestId ? prev : closestId));
                }

                rafId = null;
            });
        };

        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', handleScroll);
            if (rafId !== null) window.cancelAnimationFrame(rafId);
        };
    }, [hasStarted, posts]);

    // Keyboard shortcuts: 'love' admin trigger, J/K chapter navigation, Esc & arrows in lightbox
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement | null;
            const isTyping = target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
            if (isTyping) return;

            if (e.key === 'Escape') {
                setLightboxPostId(null);
                setDrawerOpen(false);
                return;
            }

            if (lightboxPostId && activeLightboxList.length > 0) {
                const idx = activeLightboxList.findIndex(p => p.id === lightboxPostId);
                if (e.key === 'ArrowRight') {
                    const next = activeLightboxList[(idx + 1) % activeLightboxList.length];
                    setLightboxPostId(next.id);
                    return;
                }
                if (e.key === 'ArrowLeft') {
                    const prev = activeLightboxList[(idx - 1 + activeLightboxList.length) % activeLightboxList.length];
                    setLightboxPostId(prev.id);
                    return;
                }
            }

            if (hasStarted && !lightboxPostId && !drawerOpen) {
                if (e.key.toLowerCase() === 'j' && activeIndex < posts.length - 1) {
                    scrollToChapter(posts[activeIndex + 1].id);
                } else if (e.key.toLowerCase() === 'k' && activeIndex > 0) {
                    scrollToChapter(posts[activeIndex - 1].id);
                }
            }

            if (e.key.length === 1) {
                setKeystrokes(prev => (prev + e.key).slice(-4).toLowerCase());
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [lightboxPostId, activeLightboxList, hasStarted, drawerOpen, activeIndex, posts, scrollToChapter]);

    useEffect(() => {
        if (keystrokes === 'love') {
            setKeystrokes('');
            onAdminClick();
        }
    }, [keystrokes, onAdminClick]);

    const lightboxPost = imagePosts.find(p => p.id === lightboxPostId) ?? null;

    // Subtle emotional tint per story phase
    const ambientPhaseClass = useMemo(() => {
        if (!posts.length) return 'bg-lilac/20';
        const ratio = activeIndex / Math.max(1, posts.length - 1);
        if (ratio < 0.35) return 'bg-lilac/25';
        if (ratio < 0.68) return 'bg-soft-gray/30';
        return 'bg-rose/35';
    }, [activeIndex, posts.length]);

    const lightboxModal = lightboxPost ? (
        <div
            className="fixed inset-0 z-[300] bg-black/88 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
            onClick={() => setLightboxPostId(null)}
            role="dialog"
            aria-modal="true"
            aria-label={lightboxPost.title}
        >
            <button
                onClick={() => setLightboxPostId(null)}
                className="absolute top-5 right-5 p-2.5 rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors"
                aria-label="Fechar visualização"
            >
                <X size={20} />
            </button>

            {activeLightboxList.length > 1 && (
                <>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            const idx = activeLightboxList.findIndex(p => p.id === lightboxPost.id);
                            setLightboxPostId(activeLightboxList[(idx - 1 + activeLightboxList.length) % activeLightboxList.length].id);
                        }}
                        className="absolute left-4 sm:left-8 p-3 rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors"
                        aria-label="Foto anterior"
                    >
                        <ChevronLeft size={22} />
                    </button>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            const idx = activeLightboxList.findIndex(p => p.id === lightboxPost.id);
                            setLightboxPostId(activeLightboxList[(idx + 1) % activeLightboxList.length].id);
                        }}
                        className="absolute right-4 sm:right-8 p-3 rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors"
                        aria-label="Próxima foto"
                    >
                        <ChevronRight size={22} />
                    </button>
                </>
            )}

            <div
                className="max-w-4xl w-full flex flex-col items-center gap-4"
                onClick={(e) => e.stopPropagation()}
            >
                <img
                    src={lightboxPost.imageUrl}
                    alt={lightboxPost.title}
                    referrerPolicy="no-referrer"
                    className="max-h-[76vh] w-auto rounded-2xl shadow-2xl object-contain"
                />
                <div className="text-center text-white space-y-1">
                    <p className="font-cormorant italic text-2xl">{lightboxPost.title}</p>
                    {lightboxPost.imageCaption && (
                        <p className="font-karla text-xs sm:text-sm text-white/75 whitespace-pre-line">
                            {lightboxPost.imageCaption}
                        </p>
                    )}
                </div>
            </div>
        </div>
    ) : null;

    if (config.minimalMode) {
        return (
            <div className="relative min-h-screen bg-cream text-text-dark flex flex-col items-center justify-center px-6 py-8 overflow-hidden">
                <div className="fixed inset-0 pointer-events-none z-40 grain-bg opacity-45" aria-hidden="true" />
                <div
                    aria-hidden="true"
                    className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full bg-lilac/25 blur-[140px] pointer-events-none"
                />

                <main className="relative z-10 w-full max-w-xl text-center space-y-6 animate-fadeInUp">
                    <div className="space-y-3">
                        <h1 className="text-3xl sm:text-5xl font-cormorant italic font-light text-text-dark leading-snug">
                            {config.minimalMessage || 'ainda sinto a sua falta.'}
                        </h1>
                        <p className="text-xl sm:text-2xl font-cormorant italic font-light text-text-soft leading-relaxed">
                            {config.minimalSubmessage || 'e ainda espero você voltar.'}
                        </p>
                    </div>

                    {minimalCarouselPosts.length > 0 ? (
                        <MinimalCarousel
                            items={minimalCarouselPosts}
                            paused={Boolean(lightboxPostId)}
                            onOpenLightbox={(postId) => setLightboxPostId(postId)}
                        />
                    ) : (
                        <div className="w-12 h-px bg-purple/45 mx-auto" aria-hidden="true" />
                    )}

                    <MusicPlayer
                        title={config.musicTitle}
                        artist={config.musicArtist}
                        lyric={config.musicLyric}
                        syncedLyrics={config.syncedLyrics}
                        soundcloudUrl={config.soundcloudUrl}
                        youtubeUrl={config.youtubeUrl}
                        shouldPlay={true}
                        inline={true}
                    />
                </main>
                <button
                    type="button"
                    onClick={onAdminClick}
                    aria-label="Abrir painel admin"
                    title="Painel Admin (/admin ou digite 'love')"
                    className="fixed bottom-3 left-3 z-30 p-2 rounded-full text-text-soft/25 hover:text-plum hover:bg-warm-white/80 transition-all"
                >
                    <Lock size={13} />
                </button>
                {lightboxModal}
            </div>
        );
    }

    return (
        <div className="relative min-h-screen bg-cream text-text-dark transition-colors duration-700">
            {/* Tactile Paper Grain */}
            <div className="fixed inset-0 pointer-events-none z-40 grain-bg opacity-45" aria-hidden="true" />

            {/* Ambient Emotional Backdrop */}
            <div
                aria-hidden="true"
                className={`fixed -top-40 -left-32 w-[480px] h-[480px] rounded-full blur-[130px] pointer-events-none transition-colors duration-1000 -z-0 ${ambientPhaseClass}`}
            />
            <div
                aria-hidden="true"
                className="fixed -bottom-40 -right-32 w-[460px] h-[460px] rounded-full bg-rose/25 blur-[130px] pointer-events-none -z-0"
            />

            {/* Music Player */}
            <MusicPlayer
                title={config.musicTitle}
                artist={config.musicArtist}
                lyric={config.musicLyric}
                syncedLyrics={config.syncedLyrics}
                soundcloudUrl={config.soundcloudUrl}
                youtubeUrl={config.youtubeUrl}
                shouldPlay={hasStarted}
            />

            {/* Pre-Entry Cover */}
            {!hasStarted ? (
                <main className="relative z-50 min-h-screen flex flex-col items-center justify-center px-6 py-12">
                    <div className="fixed top-5 right-5 flex items-center gap-2">
                        <button
                            onClick={onToggleDarkMode}
                            className="p-2.5 rounded-full bg-warm-white/85 border border-soft-gray/40 text-text-dark hover:bg-lilac/30 transition-colors shadow-sm"
                            aria-label={isDarkMode ? 'Ativar modo claro' : 'Ativar modo luz de velas'}
                            title={isDarkMode ? 'Modo claro' : 'Modo luz de velas'}
                        >
                            {isDarkMode ? <Sun size={17} /> : <Moon size={17} />}
                        </button>
                    </div>

                    <div className="max-w-2xl w-full text-center space-y-8 animate-fadeInUp">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-warm-white border border-lilac/50 shadow-sm font-cormorant text-2xl text-plum mx-auto">
                            {config.avatarLetter || '♡'}
                        </div>

                        <div className="space-y-4">
                            <h1 className="text-5xl sm:text-6xl md:text-7xl font-cormorant italic font-light text-text-dark tracking-tight leading-[1.05]">
                                {config.coupleName}
                            </h1>
                            <p className="text-xs sm:text-sm font-karla uppercase tracking-[0.28em] text-text-soft">
                                {config.subtitle}
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs font-karla text-text-soft">
                            {daysTogether !== null && (
                                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-warm-white border border-soft-gray/40">
                                    <Heart size={12} className="text-plum fill-plum/30" />
                                    {daysTogether.toLocaleString('pt-BR')} dias de história
                                </span>
                            )}
                            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-warm-white border border-soft-gray/40">
                                <BookOpen size={12} className="text-plum" />
                                {posts.length} capítulos
                            </span>
                        </div>

                        <div className="flex flex-col items-center gap-5 pt-2">
                            <button
                                onClick={handleStartStory}
                                className="group relative px-10 py-4 rounded-full bg-text-dark text-cream font-karla tracking-[0.18em] text-xs uppercase shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-3"
                            >
                                <span>Abrir nossa história</span>
                                <Sparkles size={15} className="text-lilac group-hover:rotate-12 transition-transform" />
                            </button>
                            <p className="text-xs text-text-soft/80 italic font-cormorant">
                                Recomendado com som ligado • trilha sonora: {config.musicTitle}
                            </p>
                        </div>
                    </div>
                </main>
            ) : (
                <>
                    {/* Sticky Top Progress & Reading Bar */}
                    <header className="fixed top-0 inset-x-0 z-[120] bg-cream/85 backdrop-blur-md border-b border-soft-gray/25">
                        <div className="h-[3px] w-full bg-lilac/15">
                            <div
                                className="h-full bg-gradient-to-r from-purple to-plum transition-[width] duration-150 ease-out"
                                style={{ width: `${scrollProgress}%` }}
                            />
                        </div>
                        <div className="max-w-5xl mx-auto px-4 md:px-6 h-14 flex items-center justify-between gap-3">
                            <button
                                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                                className="flex items-center gap-2.5 text-left min-w-0 group"
                            >
                                <span className="w-8 h-8 rounded-full bg-lilac/35 border border-purple/30 flex items-center justify-center font-cormorant text-sm text-plum shrink-0">
                                    {config.avatarLetter || '♡'}
                                </span>
                                <div className="min-w-0">
                                    <p className="font-cormorant italic text-base leading-none text-text-dark truncate">
                                        {config.coupleName}
                                    </p>
                                    {activePost && (
                                        <p className="font-karla text-[11px] text-text-soft truncate mt-0.5">
                                            {activePost.emoji} {activePost.title}
                                        </p>
                                    )}
                                </div>
                            </button>

                            <div className="flex items-center gap-2 shrink-0">
                                {daysTogether !== null && (
                                    <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warm-white border border-soft-gray/35 text-[11px] text-text-soft">
                                        <Heart size={11} className="text-plum fill-plum/30" />
                                        {daysTogether.toLocaleString('pt-BR')} dias
                                    </span>
                                )}
                                <button
                                    onClick={() => setDrawerOpen(true)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-warm-white border border-soft-gray/40 text-xs text-text-dark hover:bg-lilac/25 transition-colors"
                                    aria-label="Abrir índice de capítulos"
                                >
                                    <BookOpen size={14} className="text-plum" />
                                    <span className="hidden sm:inline">Capítulos</span>
                                    <span className="text-[10px] text-text-soft">
                                        {activeIndex + 1}/{posts.length}
                                    </span>
                                </button>
                                <button
                                    onClick={onToggleDarkMode}
                                    className="p-2 rounded-full bg-warm-white border border-soft-gray/40 text-text-dark hover:bg-lilac/25 transition-colors"
                                    aria-label={isDarkMode ? 'Mudar para modo claro' : 'Mudar para modo luz de velas'}
                                    title={isDarkMode ? 'Modo claro' : 'Luz de velas'}
                                >
                                    {isDarkMode ? <Sun size={15} /> : <Moon size={15} />}
                                </button>
                            </div>
                        </div>
                    </header>

                    {/* Desktop Floating Chapter Rail */}
                    <nav
                        aria-label="Linha do tempo dos capítulos"
                        className="hidden xl:flex fixed left-6 top-1/2 -translate-y-1/2 z-[100] flex-col gap-2 bg-warm-white/80 backdrop-blur-md p-2.5 rounded-full border border-soft-gray/30 shadow-sm"
                    >
                        {posts.map((post, idx) => {
                            const isCurrent = post.id === activePostId;
                            return (
                                <button
                                    key={post.id}
                                    onClick={() => scrollToChapter(post.id)}
                                    title={`${idx + 1}. ${post.title}`}
                                    aria-label={`Ir para capítulo ${idx + 1}: ${post.title}`}
                                    className={`group relative w-7 h-7 rounded-full flex items-center justify-center text-xs transition-all ${
                                        isCurrent
                                            ? 'bg-plum text-white scale-110 shadow-sm'
                                            : 'text-text-soft hover:bg-lilac/40 hover:text-text-dark'
                                    }`}
                                >
                                    <span>{post.emoji}</span>
                                    <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-10 whitespace-nowrap bg-text-dark text-cream text-[11px] px-2.5 py-1 rounded-md shadow-md">
                                        {String(idx + 1).padStart(2, '0')} • {post.title}
                                    </span>
                                </button>
                            );
                        })}
                    </nav>

                    {/* Chapter Index Drawer */}
                    {drawerOpen && (
                        <div className="fixed inset-0 z-[250] flex justify-end bg-black/45 backdrop-blur-xs" onClick={() => setDrawerOpen(false)}>
                            <aside
                                className="w-full max-w-sm bg-warm-white h-full shadow-2xl border-l border-soft-gray/30 flex flex-col"
                                onClick={(e) => e.stopPropagation()}
                                aria-label="Índice de capítulos"
                            >
                                <div className="p-5 border-b border-soft-gray/25 flex items-center justify-between">
                                    <div>
                                        <h2 className="font-cormorant italic text-2xl text-text-dark">Capítulos</h2>
                                        <p className="text-xs text-text-soft">{posts.length} memórias guardadas</p>
                                    </div>
                                    <button
                                        onClick={() => setDrawerOpen(false)}
                                        className="p-2 rounded-full hover:bg-lilac/20 text-text-soft"
                                        aria-label="Fechar índice"
                                    >
                                        <X size={18} />
                                    </button>
                                </div>
                                <div className="flex-1 overflow-y-auto sidebar-scroll p-3 space-y-1.5">
                                    {posts.map((post, idx) => {
                                        const isCurrent = post.id === activePostId;
                                        const isLiked = likedPosts.includes(post.id);
                                        return (
                                            <button
                                                key={post.id}
                                                onClick={() => scrollToChapter(post.id)}
                                                className={`w-full text-left p-3 rounded-xl flex items-center gap-3 transition-colors ${
                                                    isCurrent ? 'bg-lilac/35 border border-purple/30' : 'hover:bg-lilac/15'
                                                }`}
                                            >
                                                <span className="w-9 h-9 rounded-full bg-cream border border-soft-gray/30 flex items-center justify-center text-base shrink-0">
                                                    {post.emoji}
                                                </span>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-[10px] uppercase tracking-wider text-text-soft">
                                                        Capítulo {String(idx + 1).padStart(2, '0')}
                                                    </p>
                                                    <p className="font-cormorant text-lg leading-tight text-text-dark truncate">
                                                        {post.title}
                                                    </p>
                                                </div>
                                                {isLiked && <Heart size={14} className="text-plum fill-plum shrink-0" />}
                                            </button>
                                        );
                                    })}
                                </div>
                                <div className="p-4 border-t border-soft-gray/25 text-[11px] text-text-soft flex items-center justify-between">
                                    <span>Atalhos: J / K para navegar</span>
                                    <button onClick={onAdminClick} className="text-plum hover:underline font-medium">
                                        Painel Editor
                                    </button>
                                </div>
                            </aside>
                        </div>
                    )}

                    {/* Hero Cover Section */}
                    <section
                        className="relative min-h-screen pt-16 flex flex-col items-center justify-center text-center px-6 overflow-hidden transition-opacity duration-300"
                        style={{ opacity: introOpacity }}
                    >
                        <div className="relative z-10 space-y-10 max-w-3xl">
                            <div className="space-y-4">
                                <span className="text-3xl inline-block animate-breathe" aria-hidden="true">✨</span>
                                <h2 className="text-5xl sm:text-7xl md:text-8xl font-cormorant italic font-light text-text-dark leading-[1.05]">
                                    {config.coupleName}
                                </h2>
                            </div>

                            <div className="space-y-4">
                                {introLines.map((line, i) => (
                                    <p
                                        key={i}
                                        className="text-lg md:text-xl font-cormorant text-text-soft leading-relaxed opacity-0 animate-fadeInUp"
                                        style={{ animationDelay: `${i * 0.35}s` }}
                                    >
                                        {line}
                                    </p>
                                ))}
                            </div>

                            <div className="pt-4 flex flex-col items-center gap-3">
                                <button
                                    onClick={() => posts[0] && scrollToChapter(posts[0].id)}
                                    className="p-4 rounded-full border border-soft-gray/50 bg-warm-white/70 text-text-dark hover:bg-lilac/30 transition-all animate-bounce"
                                    aria-label="Ir para o primeiro capítulo"
                                >
                                    <ChevronDown size={22} />
                                </button>
                                <span className="text-[11px] uppercase tracking-[0.25em] text-text-soft/75">
                                    role para ler
                                </span>
                            </div>
                        </div>
                    </section>

                    {/* Story Timeline */}
                    <main className="relative z-10 max-w-3xl mx-auto px-5 sm:px-6 pb-24 space-y-28 md:space-y-44">
                        {posts.map((post, index) => {
                            const isActive = activePostId === post.id;
                            const isLiked = likedPosts.includes(post.id);
                            const replayToken = chatReplayKey[post.id] || 0;

                            return (
                                <article
                                    key={post.id}
                                    ref={(el) => {
                                        postRefs.current[post.id] = el;
                                    }}
                                    className={`relative scroll-mt-24 transition-all duration-700 ease-out ${
                                        isActive ? 'opacity-100 translate-y-0' : 'opacity-45 translate-y-3'
                                    }`}
                                >
                                    <div className="space-y-9">
                                        {/* Chapter Header */}
                                        <div className="text-center space-y-3">
                                            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-warm-white border border-soft-gray/40 text-[11px] uppercase tracking-[0.18em] text-text-soft">
                                                <Calendar size={11} className="text-plum" />
                                                <span>{post.dateLabel || `Capítulo ${String(index + 1).padStart(2, '0')}`}</span>
                                            </div>

                                            <div className="flex justify-center pt-2">
                                                <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-lilac/30 border border-purple/25 text-2xl animate-sway">
                                                    {post.emoji}
                                                </div>
                                            </div>

                                            <h3 className="text-3xl sm:text-4xl md:text-5xl font-cormorant italic text-text-dark leading-tight">
                                                {post.title}
                                            </h3>

                                            {post.location && (
                                                <p className="inline-flex items-center gap-1.5 text-xs text-text-soft/85">
                                                    <MapPin size={12} className="text-plum" />
                                                    <span>{post.location}</span>
                                                </p>
                                            )}

                                            <div className="w-14 h-px bg-purple/45 mx-auto" />
                                        </div>

                                        {/* Quote */}
                                        {post.quote && (
                                            <blockquote className="max-w-2xl mx-auto text-center px-4">
                                                <p className="text-xl md:text-2xl font-cormorant italic text-text-soft leading-relaxed">
                                                    {post.quote}
                                                </p>
                                            </blockquote>
                                        )}

                                        {/* Type-specific Presentation */}
                                        <div className="max-w-2xl mx-auto">
                                            {post.type === 'text' && (
                                                <div className="p-6 sm:p-9 rounded-3xl bg-warm-white/85 border border-soft-gray/30 shadow-sm space-y-6 text-base sm:text-lg font-karla text-text-dark leading-relaxed">
                                                    {post.content.map((p, i) =>
                                                        p.trim() === 'QUOTE_BREAK' ? (
                                                            <div key={i} className="py-2 flex items-center justify-center gap-3 text-plum/60" aria-hidden="true">
                                                                <span className="w-8 h-px bg-purple/30" />
                                                                <span>✦</span>
                                                                <span className="w-8 h-px bg-purple/30" />
                                                            </div>
                                                        ) : (
                                                            <p
                                                                key={i}
                                                                className={i === 0 ? 'first-letter:text-4xl first-letter:font-cormorant first-letter:text-plum first-letter:mr-1.5 first-letter:float-left first-letter:leading-none' : ''}
                                                            >
                                                                {renderFormattedParagraph(p)}
                                                            </p>
                                                        )
                                                    )}
                                                </div>
                                            )}

                                            {post.type === 'chat' && (
                                                <div className="rounded-3xl bg-warm-white border border-soft-gray/35 shadow-md overflow-hidden">
                                                    <div className="px-5 py-3 bg-lilac/25 border-b border-soft-gray/25 flex items-center justify-between">
                                                        <div className="flex items-center gap-2.5">
                                                            <span className="w-7 h-7 rounded-full bg-purple/25 flex items-center justify-center text-xs">
                                                                {post.emoji}
                                                            </span>
                                                            <div>
                                                                <p className="text-xs font-semibold text-text-dark leading-none">
                                                                    {config.coupleName}
                                                                </p>
                                                                <p className="text-[10px] text-text-soft mt-0.5">
                                                                    memória em mensagens
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <button
                                                            onClick={() =>
                                                                setChatReplayKey(prev => ({
                                                                    ...prev,
                                                                    [post.id]: (prev[post.id] || 0) + 1,
                                                                }))
                                                            }
                                                            className="inline-flex items-center gap-1 text-[11px] text-text-soft hover:text-plum px-2.5 py-1 rounded-full hover:bg-warm-white transition-colors"
                                                            title="Rever animação da conversa"
                                                        >
                                                            <RotateCcw size={11} />
                                                            <span>Rever</span>
                                                        </button>
                                                    </div>

                                                    <div key={replayToken} className="p-5 sm:p-7 space-y-3.5">
                                                        {post.chatMessages?.map((msg, msgIdx) => (
                                                            <div
                                                                key={`${msg.id}-${replayToken}`}
                                                                className={`flex flex-col ${msg.isRight ? 'items-end' : 'items-start'} opacity-0 animate-fadeInMessage`}
                                                                style={{ animationDelay: `${msgIdx * 120}ms` }}
                                                            >
                                                                {msg.senderName && (
                                                                    <span className="text-[10px] text-text-soft/75 mb-1 px-1">
                                                                        {msg.senderName}
                                                                    </span>
                                                                )}
                                                                <div
                                                                    className={`max-w-[85%] sm:max-w-[78%] px-4 py-2.5 rounded-2xl text-sm md:text-base shadow-xs ${
                                                                        msg.isRight
                                                                            ? 'bg-plum text-white rounded-tr-xs'
                                                                            : 'bg-lilac/40 text-text-dark rounded-tl-xs border border-purple/15'
                                                                    }`}
                                                                >
                                                                    {msg.text}
                                                                </div>
                                                                <div className="flex items-center gap-1 text-[10px] text-text-soft/65 mt-1 px-1">
                                                                    <span>{msg.time}</span>
                                                                    {msg.isRight && <CheckCheck size={12} className="text-plum" />}
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {post.type === 'image' && (
                                                <TiltCard isActive={isActive}>
                                                    <StoryImage
                                                        src={post.imageUrl}
                                                        alt={post.title}
                                                        caption={post.imageCaption}
                                                        onOpenLightbox={() => setLightboxPostId(post.id)}
                                                    />
                                                </TiltCard>
                                            )}
                                        </div>

                                        {/* Accompanying Narrative for Chat & Image Chapters */}
                                        {post.type !== 'text' && post.content.length > 0 && (
                                            <div className="max-w-2xl mx-auto space-y-4 text-base sm:text-lg font-karla text-text-soft text-center leading-relaxed px-2">
                                                {post.content.map((p, i) => (
                                                    <p key={i}>{renderFormattedParagraph(p)}</p>
                                                ))}
                                            </div>
                                        )}

                                        {/* Chapter Reaction */}
                                        <div className="flex justify-center">
                                            <button
                                                onClick={() => toggleLikePost(post.id)}
                                                className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs border transition-all ${
                                                    isLiked
                                                        ? 'bg-rose/45 border-plum/40 text-text-dark shadow-xs scale-[1.02]'
                                                        : 'bg-warm-white/75 border-soft-gray/40 text-text-soft hover:border-plum/40'
                                                }`}
                                                aria-pressed={isLiked}
                                            >
                                                <Heart
                                                    size={13}
                                                    className={isLiked ? 'text-plum fill-plum animate-heartbeat' : 'text-text-soft'}
                                                />
                                                <span>{isLiked ? 'Memória favorita' : 'Guardar no coração'}</span>
                                            </button>
                                        </div>

                                        {/* Poetic Interlude */}
                                        {post.interludePhrase && (
                                            <div className="pt-8 text-center space-y-3">
                                                <div className="w-px h-8 bg-gradient-to-b from-purple/40 to-transparent mx-auto" />
                                                <p className="font-cormorant italic text-text-soft/75 text-sm md:text-base tracking-widest uppercase">
                                                    {post.interludePhrase}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </article>
                            );
                        })}

                        {/* Finale / Proposal Section */}
                        <section className="relative py-20 text-center space-y-10 rounded-3xl bg-warm-white/80 border border-soft-gray/35 p-8 sm:p-14 shadow-lg overflow-hidden">
                            {proposalAccepted && (
                                <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
                                    {Array.from({ length: 18 }).map((_, i) => (
                                        <span
                                            key={i}
                                            className="petal absolute top-0 text-lg select-none"
                                            style={{
                                                left: `${(i * 5.7) % 96}%`,
                                                animationDuration: `${3.2 + (i % 4) * 0.8}s`,
                                                animationDelay: `${(i % 5) * 0.25}s`,
                                            }}
                                        >
                                            {i % 2 === 0 ? '🌸' : '💜'}
                                        </span>
                                    ))}
                                </div>
                            )}

                            <div className="relative z-10 space-y-7">
                                <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-rose/40 text-plum mx-auto">
                                    <Heart size={20} className="fill-plum/30" />
                                </span>

                                <h4 className="text-4xl md:text-6xl font-cormorant italic text-text-dark">
                                    {proposalRevealed ? (config.proposalTitle || 'Para sempre?') : 'E agora...'}
                                </h4>

                                {!proposalRevealed ? (
                                    <button
                                        onClick={() => setProposalRevealed(true)}
                                        className="group inline-flex items-center gap-3 px-8 py-4 bg-text-dark text-cream rounded-full hover:scale-105 active:scale-95 transition-all shadow-md"
                                    >
                                        <Fingerprint size={19} className="group-hover:animate-pulse text-lilac" />
                                        <span className="font-karla tracking-[0.18em] uppercase text-xs">
                                            Revelar última memória
                                        </span>
                                    </button>
                                ) : (
                                    <div className="animate-fadeInUp space-y-8">
                                        <p className="text-2xl md:text-4xl font-cormorant italic text-text-dark max-w-2xl mx-auto leading-relaxed">
                                            {config.proposalText}
                                        </p>

                                        {!proposalAccepted ? (
                                            <div className="flex flex-wrap justify-center gap-4 pt-2">
                                                <button
                                                    onClick={() => setProposalAccepted(true)}
                                                    className="px-8 py-3.5 rounded-full bg-plum text-white font-karla text-sm tracking-wider uppercase shadow-lg hover:scale-105 transition-transform flex items-center gap-2"
                                                >
                                                    <Heart size={16} className="fill-white" />
                                                    <span>{config.proposalAcceptLabel || 'Sim, para sempre'}</span>
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="space-y-6 animate-fadeInUp">
                                                <p className="text-lg md:text-xl font-cormorant italic text-plum max-w-xl mx-auto">
                                                    {config.proposalAcceptedMessage || 'Nosso próximo capítulo começa agora.'}
                                                </p>

                                                <div className="max-w-md mx-auto grid grid-cols-3 gap-3 pt-4 border-t border-soft-gray/30 text-center">
                                                    <div className="p-3 rounded-2xl bg-cream/80">
                                                        <p className="font-cormorant text-2xl text-text-dark">{posts.length}</p>
                                                        <p className="text-[10px] uppercase tracking-wider text-text-soft">capítulos</p>
                                                    </div>
                                                    <div className="p-3 rounded-2xl bg-cream/80">
                                                        <p className="font-cormorant text-2xl text-text-dark">{likedPosts.length}</p>
                                                        <p className="text-[10px] uppercase tracking-wider text-text-soft">favoritas</p>
                                                    </div>
                                                    <div className="p-3 rounded-2xl bg-cream/80">
                                                        <p className="font-cormorant text-2xl text-text-dark">
                                                            {daysTogether !== null ? daysTogether : '∞'}
                                                        </p>
                                                        <p className="text-[10px] uppercase tracking-wider text-text-soft">dias</p>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </section>
                    </main>

                    {/* Footer */}
                    <footer className="relative z-10 py-10 px-6 border-t border-soft-gray/20 text-center space-y-3">
                        <p className="text-[11px] uppercase tracking-[0.35em] text-text-soft/70">
                            {config.coupleName} • {new Date().getFullYear()}
                        </p>
                        <button
                            onClick={onAdminClick}
                            className="inline-flex items-center gap-1.5 text-[11px] text-text-soft/60 hover:text-plum transition-colors"
                            title="Abrir painel de edição (ou digite 'love')"
                        >
                            <Lock size={11} />
                            <span>Editar história</span>
                        </button>
                    </footer>
                </>
            )}

            {/* Image Lightbox Modal */}
            {lightboxModal}
        </div>
    );
};

export default PublicStory;
