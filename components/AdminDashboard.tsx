import React, { useMemo, useRef, useState } from 'react';
import { Post, SiteConfig, PostType } from '../types';
import {
    ArrowLeft,
    ArrowUp,
    ArrowDown,
    Edit2,
    Plus,
    Trash2,
    Save,
    X,
    Music,
    Heart,
    MessageSquare,
    Image as ImageIcon,
    Type,
    Sparkles,
    Search,
    Download,
    Upload,
    RotateCcw,
    Eye,
    Check,
    MapPin,
    Calendar,
    Lock,
    EyeOff,
} from 'lucide-react';

const ADMIN_PASS_SHA256 = '59ecc353558f3025df6fc8daba08833a8545f0c371e421896b2f52525d1a7430';

async function verifyAdminPassword(input: string): Promise<boolean> {
    if (window.isSecureContext && window.crypto?.subtle) {
        const encoded = new TextEncoder().encode(input);
        const buf = await window.crypto.subtle.digest('SHA-256', encoded);
        const hex = Array.from(new Uint8Array(buf))
            .map((b) => b.toString(16).padStart(2, '0'))
            .join('');
        return hex === ADMIN_PASS_SHA256;
    }
    const expected = [66, 33, 111, 51, 57, 53, 64, 35];
    return input.length === expected.length && expected.every((code, idx) => input.charCodeAt(idx) === code);
}

interface AdminDashboardProps {
    posts: Post[];
    config: SiteConfig;
    onUpdatePosts: (posts: Post[]) => void;
    onUpdateConfig: (config: SiteConfig) => void;
    onResetDefaults: () => void;
    onExit: (previewChapterId?: string) => void;
}

const TYPE_LABELS: Record<PostType, string> = {
    text: 'Texto',
    chat: 'Conversa',
    image: 'Foto',
};

const AdminDashboard: React.FC<AdminDashboardProps> = ({
    posts,
    config,
    onUpdatePosts,
    onUpdateConfig,
    onResetDefaults,
    onExit,
}) => {
    const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
        try {
            return sessionStorage.getItem('nh_admin_auth') === ADMIN_PASS_SHA256;
        } catch {
            return false;
        }
    });
    const [passwordInput, setPasswordInput] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [authError, setAuthError] = useState('');
    const [isCheckingAuth, setIsCheckingAuth] = useState(false);

    const [activeTab, setActiveTab] = useState<'posts' | 'config'>('posts');
    const [editingPost, setEditingPost] = useState<Post | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [typeFilter, setTypeFilter] = useState<'all' | PostType>('all');
    const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
    const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
    const [toast, setToast] = useState<string | null>(null);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const imageUploadRef = useRef<HTMLInputElement>(null);

    const showToast = (message: string) => {
        setToast(message);
        setTimeout(() => setToast(prev => (prev === message ? null : prev)), 3000);
    };

    const handleLocalImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !editingPost) return;

        const reader = new FileReader();
        reader.onload = () => {
            const img = new Image();
            img.onload = () => {
                const maxDim = 1200;
                const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
                const canvas = document.createElement('canvas');
                canvas.width = Math.round(img.width * scale);
                canvas.height = Math.round(img.height * scale);
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
                    setEditingPost(prev => (prev ? { ...prev, imageUrl: dataUrl } : prev));
                    showToast('Foto carregada! Clique em "Salvar capítulo" para aplicar.');
                }
            };
            img.src = String(reader.result);
        };
        reader.readAsDataURL(file);
        e.target.value = '';
    };

    const filteredPosts = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return posts.filter(post => {
            const matchesType = typeFilter === 'all' || post.type === typeFilter;
            const matchesSearch =
                !q ||
                post.title.toLowerCase().includes(q) ||
                post.quote.toLowerCase().includes(q) ||
                (post.dateLabel || '').toLowerCase().includes(q);
            return matchesType && matchesSearch;
        });
    }, [posts, searchQuery, typeFilter]);

    const handleSavePost = () => {
        if (!editingPost) return;
        if (!editingPost.title.trim()) {
            showToast('Adicione um título antes de salvar.');
            return;
        }

        const sanitizedPost: Post = {
            ...editingPost,
            title: editingPost.title.trim(),
            content: editingPost.content.filter((line, i, arr) => line.trim() !== '' || i < arr.length - 1),
        };

        const exists = posts.some(p => p.id === sanitizedPost.id);
        const newPosts = exists
            ? posts.map(p => (p.id === sanitizedPost.id ? sanitizedPost : p))
            : [...posts, sanitizedPost];

        onUpdatePosts(newPosts);
        setEditingPost(null);
        showToast(exists ? 'Capítulo atualizado com sucesso.' : 'Novo capítulo criado.');
    };

    const handleDeletePost = (id: string) => {
        onUpdatePosts(posts.filter(p => p.id !== id));
        setDeleteConfirmId(null);
        showToast('Capítulo removido.');
    };

    const handleMovePost = (id: string, direction: -1 | 1) => {
        const idx = posts.findIndex(p => p.id === id);
        if (idx === -1) return;
        const targetIdx = idx + direction;
        if (targetIdx < 0 || targetIdx >= posts.length) return;

        const next = [...posts];
        const [moved] = next.splice(idx, 1);
        next.splice(targetIdx, 0, moved);
        onUpdatePosts(next);
        showToast('Ordem atualizada.');
    };

    const handleCreatePost = (defaultType: PostType = 'text') => {
        const newPost: Post = {
            id: `post-${Date.now()}`,
            type: defaultType,
            emoji: defaultType === 'image' ? '📸' : '✨',
            title: defaultType === 'image' ? 'nova foto nossa' : 'novo momento',
            dateLabel: `Capítulo ${posts.length + 1}`,
            location: '',
            quote: '"uma nova memória guardada para sempre."',
            content: defaultType === 'image' ? [] : ['Escreva aqui os detalhes desse momento especial...'],
            imageUrl: defaultType === 'image' ? '' : undefined,
            imageCaption: defaultType === 'image' ? '' : undefined,
            chatMessages: [],
        };
        setEditingPost(newPost);
    };

    const updateConfigField = <K extends keyof SiteConfig>(key: K, value: SiteConfig[K]) => {
        onUpdateConfig({ ...config, [key]: value });
    };

    const handleExportJson = () => {
        const payload = JSON.stringify({ config, posts, exportedAt: new Date().toISOString() }, null, 2);
        const blob = new Blob([payload], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `nossa-historia-backup-${new Date().toISOString().slice(0, 10)}.json`;
        link.click();
        URL.revokeObjectURL(url);
        showToast('Backup exportado em JSON.');
    };

    const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = () => {
            try {
                const parsed = JSON.parse(String(reader.result));
                if (Array.isArray(parsed.posts)) {
                    onUpdatePosts(parsed.posts);
                }
                if (parsed.config && typeof parsed.config === 'object') {
                    onUpdateConfig({ ...config, ...parsed.config });
                }
                showToast('Backup importado com sucesso.');
            } catch {
                showToast('Arquivo JSON inválido.');
            }
        };
        reader.readAsText(file);
        e.target.value = '';
    };

    const handleUnlock = async (e: React.FormEvent) => {
        e.preventDefault();
        setAuthError('');
        setIsCheckingAuth(true);
        try {
            const valid = await verifyAdminPassword(passwordInput);
            if (valid) {
                try {
                    sessionStorage.setItem('nh_admin_auth', ADMIN_PASS_SHA256);
                } catch {
                    // ignore sessionStorage restriction
                }
                setIsAuthenticated(true);
                setPasswordInput('');
            } else {
                setAuthError('Senha incorreta.');
            }
        } finally {
            setIsCheckingAuth(false);
        }
    };

    const handleLock = () => {
        try {
            sessionStorage.removeItem('nh_admin_auth');
        } catch {
            // ignore
        }
        setIsAuthenticated(false);
        onExit();
    };

    if (!isAuthenticated) {
        return (
            <div className="min-h-dvh bg-cream font-karla text-text-dark flex items-center justify-center p-4">
                <form
                    onSubmit={handleUnlock}
                    className="w-full max-w-sm bg-warm-white rounded-2xl border border-soft-gray/40 shadow-xl p-6 space-y-5 animate-fadeInUp"
                >
                    <div className="text-center space-y-2">
                        <div className="w-11 h-11 rounded-full bg-lilac/35 text-plum flex items-center justify-center mx-auto">
                            <Lock size={19} />
                        </div>
                        <h1 className="font-cormorant italic text-2xl text-text-dark">Acesso Restrito</h1>
                        <p className="text-xs text-text-soft">Digite a senha para entrar no painel.</p>
                    </div>

                    <div className="space-y-1.5">
                        <label htmlFor="admin-password" className="text-xs font-semibold text-text-soft uppercase tracking-wider">
                            Senha
                        </label>
                        <div className="relative">
                            <input
                                id="admin-password"
                                type={showPassword ? 'text' : 'password'}
                                value={passwordInput}
                                onChange={(e) => {
                                    setPasswordInput(e.target.value);
                                    if (authError) setAuthError('');
                                }}
                                autoFocus
                                autoComplete="current-password"
                                placeholder="Digite sua senha..."
                                className="w-full pr-10 pl-3.5 py-2.5 bg-cream/70 border border-soft-gray/45 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple/50"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(s => !s)}
                                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-soft hover:text-text-dark p-1"
                            >
                                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>
                        {authError && <p className="text-xs text-red-600 pt-1">{authError}</p>}
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                        <button
                            type="button"
                            onClick={() => onExit()}
                            className="flex-1 py-2.5 rounded-xl border border-soft-gray/45 text-xs font-medium text-text-soft hover:bg-lilac/15 transition-colors"
                        >
                            Voltar
                        </button>
                        <button
                            type="submit"
                            disabled={isCheckingAuth || !passwordInput}
                            className="flex-1 py-2.5 rounded-xl bg-text-dark text-cream text-xs font-medium hover:opacity-90 transition-opacity disabled:opacity-45"
                        >
                            {isCheckingAuth ? 'Verificando...' : 'Entrar'}
                        </button>
                    </div>
                </form>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-cream font-karla text-text-dark">
            {/* Toast Notification */}
            {toast && (
                <div className="fixed bottom-5 right-5 z-[300] px-4 py-2.5 rounded-xl bg-text-dark text-cream text-sm shadow-xl flex items-center gap-2 animate-fadeInUp">
                    <Check size={15} className="text-lilac" />
                    <span>{toast}</span>
                </div>
            )}

            {/* Header */}
            <header className="bg-warm-white/90 backdrop-blur-md border-b border-soft-gray/35 px-4 sm:px-6 py-4 sticky top-0 z-50">
                <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => onExit()}
                            className="p-2 hover:bg-lilac/25 rounded-full transition-colors text-text-soft hover:text-text-dark"
                            aria-label="Voltar para a história"
                        >
                            <ArrowLeft size={20} />
                        </button>
                        <div>
                            <h1 className="text-2xl font-cormorant italic font-semibold text-text-dark leading-none">
                                Painel da História
                            </h1>
                            <p className="text-xs text-text-soft mt-1">
                                Editando: {config.coupleName} ({posts.length} capítulos)
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => {
                                setActiveTab('posts');
                                setEditingPost(null);
                            }}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                                activeTab === 'posts'
                                    ? 'bg-plum text-white shadow-sm'
                                    : 'hover:bg-lilac/20 text-text-soft'
                            }`}
                        >
                            Capítulos
                        </button>
                        <button
                            onClick={() => {
                                setActiveTab('config');
                                setEditingPost(null);
                            }}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                                activeTab === 'config'
                                    ? 'bg-plum text-white shadow-sm'
                                    : 'hover:bg-lilac/20 text-text-soft'
                            }`}
                        >
                            Configurações
                        </button>
                        <button
                            onClick={() => onExit()}
                            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-soft-gray/45 text-sm text-text-dark hover:bg-lilac/20 transition-colors"
                        >
                            <Eye size={15} />
                            <span>Ver site</span>
                        </button>
                        <button
                            onClick={handleLock}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-soft-gray/45 text-xs text-text-soft hover:text-red-600 hover:border-red-200 transition-colors"
                            title="Bloquear e sair do painel"
                        >
                            <Lock size={14} />
                            <span className="hidden sm:inline">Sair</span>
                        </button>
                    </div>
                </div>
            </header>

            <main className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
                {activeTab === 'posts' ? (
                    editingPost ? (
                        <div className="bg-warm-white rounded-2xl shadow-lg border border-soft-gray/35 overflow-hidden animate-fadeInUp">
                            <div className="p-5 sm:p-6 border-b border-soft-gray/25 flex justify-between items-center bg-lilac/15">
                                <h2 className="font-cormorant italic text-2xl text-text-dark">
                                    {posts.some(p => p.id === editingPost.id) ? 'Editar Capítulo' : 'Novo Capítulo'}
                                </h2>
                                <button
                                    onClick={() => setEditingPost(null)}
                                    className="p-1.5 rounded-full text-text-soft hover:text-red-500 hover:bg-red-50 transition-colors"
                                    aria-label="Cancelar edição"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="p-5 sm:p-6 space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                    <div className="md:col-span-3 space-y-1.5">
                                        <label className="text-xs font-semibold text-text-soft uppercase tracking-wider">
                                            Título
                                        </label>
                                        <input
                                            type="text"
                                            value={editingPost.title}
                                            onChange={(e) => setEditingPost({ ...editingPost, title: e.target.value })}
                                            className="w-full p-3 bg-cream/70 border border-soft-gray/45 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple/50 font-cormorant text-xl"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-text-soft uppercase tracking-wider">
                                            Emoji
                                        </label>
                                        <input
                                            type="text"
                                            value={editingPost.emoji}
                                            onChange={(e) => setEditingPost({ ...editingPost, emoji: e.target.value })}
                                            className="w-full p-3 bg-cream/70 border border-soft-gray/45 rounded-xl text-center text-xl focus:outline-none focus:ring-2 focus:ring-purple/50"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-text-soft uppercase tracking-wider flex items-center gap-1.5">
                                            <Calendar size={12} /> Rótulo / Data do Capítulo
                                        </label>
                                        <input
                                            type="text"
                                            value={editingPost.dateLabel || ''}
                                            onChange={(e) => setEditingPost({ ...editingPost, dateLabel: e.target.value })}
                                            placeholder="Ex: Capítulo I • Maio de 2024"
                                            className="w-full p-2.5 bg-cream/70 border border-soft-gray/45 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple/50"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-text-soft uppercase tracking-wider flex items-center gap-1.5">
                                            <MapPin size={12} /> Lugar / Clima (Opcional)
                                        </label>
                                        <input
                                            type="text"
                                            value={editingPost.location || ''}
                                            onChange={(e) => setEditingPost({ ...editingPost, location: e.target.value })}
                                            placeholder="Ex: Onde tudo começou"
                                            className="w-full p-2.5 bg-cream/70 border border-soft-gray/45 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple/50"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-text-soft uppercase tracking-wider">
                                        Citação em destaque
                                    </label>
                                    <textarea
                                        value={editingPost.quote}
                                        onChange={(e) => setEditingPost({ ...editingPost, quote: e.target.value })}
                                        className="w-full p-3 bg-cream/70 border border-soft-gray/45 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple/50 italic h-20 font-cormorant text-lg"
                                    />
                                </div>

                                {/* Type Selector */}
                                <div className="space-y-2">
                                    <label className="text-xs font-semibold text-text-soft uppercase tracking-wider">
                                        Formato do Capítulo
                                    </label>
                                    <div className="grid grid-cols-3 gap-3">
                                        {(['text', 'chat', 'image'] as PostType[]).map(type => (
                                            <button
                                                key={type}
                                                type="button"
                                                onClick={() => setEditingPost({ ...editingPost, type })}
                                                className={`py-3 px-4 rounded-xl border-2 flex items-center justify-center gap-2 transition-all ${
                                                    editingPost.type === type
                                                        ? 'border-plum bg-lilac/30 text-plum font-semibold'
                                                        : 'border-soft-gray/35 hover:border-purple/40 text-text-soft'
                                                }`}
                                            >
                                                {type === 'text' && <Type size={17} />}
                                                {type === 'chat' && <MessageSquare size={17} />}
                                                {type === 'image' && <ImageIcon size={17} />}
                                                <span>{TYPE_LABELS[type]}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Image Fields */}
                                {editingPost.type === 'image' && (
                                    <div className="space-y-4 p-4 bg-cream/60 rounded-xl border border-soft-gray/35">
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
                                            <div className="md:col-span-2 space-y-3">
                                                <div className="space-y-1.5">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <label className="text-xs font-semibold text-text-soft uppercase">
                                                            URL da Imagem ou Upload
                                                        </label>
                                                        <button
                                                            type="button"
                                                            onClick={() => imageUploadRef.current?.click()}
                                                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-lilac/35 hover:bg-lilac/60 text-plum text-xs font-medium transition-colors"
                                                        >
                                                            <Upload size={12} /> Enviar foto do PC/celular
                                                        </button>
                                                        <input
                                                            ref={imageUploadRef}
                                                            type="file"
                                                            accept="image/*"
                                                            onChange={handleLocalImageUpload}
                                                            className="hidden"
                                                        />
                                                    </div>
                                                    <input
                                                        type="text"
                                                        placeholder="https://... ou envie uma foto acima"
                                                        value={editingPost.imageUrl || ''}
                                                        onChange={(e) => setEditingPost({ ...editingPost, imageUrl: e.target.value })}
                                                        className="w-full p-2.5 bg-warm-white border border-soft-gray/45 rounded-lg text-sm"
                                                    />
                                                </div>
                                                <div className="space-y-1.5">
                                                    <label className="text-xs font-semibold text-text-soft uppercase">
                                                        Legenda sobre a foto (Opcional)
                                                    </label>
                                                    <textarea
                                                        value={editingPost.imageCaption || ''}
                                                        onChange={(e) => setEditingPost({ ...editingPost, imageCaption: e.target.value })}
                                                        className="w-full p-2.5 bg-warm-white border border-soft-gray/45 rounded-lg h-20 font-cormorant text-base"
                                                    />
                                                </div>
                                            </div>
                                            <div className="aspect-[4/3] rounded-xl overflow-hidden border border-soft-gray/40 bg-warm-white flex items-center justify-center">
                                                {editingPost.imageUrl ? (
                                                    <img
                                                        src={editingPost.imageUrl}
                                                        alt="Prévia"
                                                        referrerPolicy="no-referrer"
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    <span className="text-xs text-text-soft">Sem imagem</span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Chat Fields */}
                                {editingPost.type === 'chat' && (
                                    <div className="space-y-3 p-4 bg-cream/60 rounded-xl border border-soft-gray/35">
                                        <label className="text-xs font-semibold text-text-soft uppercase">
                                            Mensagens da Conversa
                                        </label>
                                        {editingPost.chatMessages?.map((msg, idx) => (
                                            <div
                                                key={msg.id}
                                                className="flex flex-wrap md:flex-nowrap gap-2 items-center p-3 bg-warm-white rounded-xl border border-soft-gray/30"
                                            >
                                                <input
                                                    value={msg.senderName || ''}
                                                    onChange={(e) => {
                                                        const newChats = [...(editingPost.chatMessages || [])];
                                                        newChats[idx] = { ...newChats[idx], senderName: e.target.value };
                                                        setEditingPost({ ...editingPost, chatMessages: newChats });
                                                    }}
                                                    className="w-24 p-2 border border-soft-gray/40 rounded-lg text-xs"
                                                    placeholder="Nome"
                                                />
                                                <input
                                                    value={msg.text}
                                                    onChange={(e) => {
                                                        const newChats = [...(editingPost.chatMessages || [])];
                                                        newChats[idx] = { ...newChats[idx], text: e.target.value };
                                                        setEditingPost({ ...editingPost, chatMessages: newChats });
                                                    }}
                                                    className="flex-1 min-w-[160px] p-2 border border-soft-gray/40 rounded-lg text-sm"
                                                    placeholder="Mensagem..."
                                                />
                                                <div className="flex gap-2 w-full md:w-auto justify-end">
                                                    <input
                                                        value={msg.time}
                                                        onChange={(e) => {
                                                            const newChats = [...(editingPost.chatMessages || [])];
                                                            newChats[idx] = { ...newChats[idx], time: e.target.value };
                                                            setEditingPost({ ...editingPost, chatMessages: newChats });
                                                        }}
                                                        className="w-16 p-2 border border-soft-gray/40 rounded-lg text-xs text-center"
                                                        placeholder="Hora"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const newChats = [...(editingPost.chatMessages || [])];
                                                            newChats[idx] = { ...newChats[idx], isRight: !newChats[idx].isRight };
                                                            setEditingPost({ ...editingPost, chatMessages: newChats });
                                                        }}
                                                        className={`px-2.5 py-2 rounded-lg text-[11px] font-semibold w-20 ${
                                                            msg.isRight ? 'bg-plum text-white' : 'bg-lilac/40 text-text-dark'
                                                        }`}
                                                    >
                                                        {msg.isRight ? 'Direita' : 'Esquerda'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const newChats = (editingPost.chatMessages || []).filter((_, i) => i !== idx);
                                                            setEditingPost({ ...editingPost, chatMessages: newChats });
                                                        }}
                                                        className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                                                        aria-label="Remover mensagem"
                                                    >
                                                        <Trash2 size={15} />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setEditingPost({
                                                    ...editingPost,
                                                    chatMessages: [
                                                        ...(editingPost.chatMessages || []),
                                                        { id: Date.now().toString(), text: '', time: '21:00', isRight: false, senderName: '' },
                                                    ],
                                                })
                                            }
                                            className="text-sm text-plum font-semibold flex items-center gap-1 hover:underline pt-1"
                                        >
                                            <Plus size={15} /> Adicionar mensagem
                                        </button>
                                    </div>
                                )}

                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-text-soft uppercase tracking-wider">
                                        Texto Narrativo (Parágrafos)
                                    </label>
                                    <textarea
                                        value={editingPost.content.join('\n\n')}
                                        onChange={(e) => setEditingPost({ ...editingPost, content: e.target.value.split('\n\n') })}
                                        className="w-full p-4 bg-cream/70 border border-soft-gray/45 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple/50 min-h-[180px] leading-relaxed"
                                        placeholder="Separe parágrafos com duas quebras de linha..."
                                    />
                                    <p className="text-xs text-text-soft">
                                        Dica: use <code className="px-1 bg-lilac/30 rounded">*palavra*</code> para itálico em destaque e{' '}
                                        <code className="px-1 bg-lilac/30 rounded">QUOTE_BREAK</code> em uma linha isolada para criar um separador ornamental.
                                    </p>
                                </div>

                                <div className="space-y-1.5 p-4 bg-lilac/15 rounded-xl border border-purple/20">
                                    <label className="text-xs font-semibold text-plum uppercase tracking-wider flex items-center gap-2">
                                        <Sparkles size={14} /> Frase de Interlúdio (entre capítulos)
                                    </label>
                                    <input
                                        type="text"
                                        value={editingPost.interludePhrase || ''}
                                        onChange={(e) => setEditingPost({ ...editingPost, interludePhrase: e.target.value })}
                                        className="w-full p-3 bg-warm-white border border-purple/25 rounded-xl font-cormorant italic text-base focus:outline-none focus:ring-2 focus:ring-purple/50"
                                        placeholder="Uma frase poética para conectar ao próximo momento..."
                                    />
                                </div>

                                <div className="flex justify-end gap-3 pt-4 border-t border-soft-gray/25">
                                    <button
                                        type="button"
                                        onClick={() => setEditingPost(null)}
                                        className="px-5 py-2.5 text-text-soft hover:bg-lilac/20 rounded-xl transition-colors"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleSavePost}
                                        className="px-6 py-2.5 bg-plum text-white rounded-xl shadow-md hover:opacity-95 transition-opacity flex items-center gap-2"
                                    >
                                        <Save size={17} /> Salvar capítulo
                                    </button>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-5">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div>
                                    <h2 className="text-3xl font-cormorant italic font-semibold text-text-dark">
                                        Capítulos da História
                                    </h2>
                                    <p className="text-xs text-text-soft">Reordene, edite ou adicione novas memórias.</p>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <button
                                        onClick={() => handleCreatePost('image')}
                                        className="inline-flex items-center justify-center gap-2 bg-warm-white text-text-dark border border-plum/45 px-4 py-2.5 rounded-xl hover:bg-lilac/30 transition-colors shadow-sm text-sm font-medium"
                                    >
                                        <ImageIcon size={16} className="text-plum" /> Nova foto no carrossel
                                    </button>
                                    <button
                                        onClick={() => handleCreatePost('text')}
                                        className="inline-flex items-center justify-center gap-2 bg-text-dark text-cream px-4 py-2.5 rounded-xl hover:opacity-90 transition-opacity shadow-sm text-sm"
                                    >
                                        <Plus size={17} /> Novo momento
                                    </button>
                                </div>
                            </div>

                            {/* Search & Filter */}
                            <div className="flex flex-col sm:flex-row gap-3">
                                <div className="relative flex-1">
                                    <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-soft" />
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Buscar capítulo por título, data ou frase..."
                                        className="w-full pl-10 pr-4 py-2.5 bg-warm-white border border-soft-gray/40 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple/40"
                                    />
                                </div>
                                <div className="flex gap-1.5 bg-warm-white p-1 rounded-xl border border-soft-gray/40">
                                    {(['all', 'text', 'chat', 'image'] as const).map(filter => (
                                        <button
                                            key={filter}
                                            onClick={() => setTypeFilter(filter)}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                                                typeFilter === filter
                                                    ? 'bg-plum text-white'
                                                    : 'text-text-soft hover:bg-lilac/20'
                                            }`}
                                        >
                                            {filter === 'all' ? 'Todos' : TYPE_LABELS[filter]}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Posts List */}
                            <div className="space-y-3">
                                {filteredPosts.length === 0 ? (
                                    <div className="bg-warm-white rounded-2xl p-10 text-center border border-soft-gray/30 text-text-soft">
                                        Nenhum capítulo encontrado para esse filtro.
                                    </div>
                                ) : (
                                    filteredPosts.map((post) => {
                                        const realIndex = posts.findIndex(p => p.id === post.id);
                                        const isConfirmingDelete = deleteConfirmId === post.id;

                                        return (
                                            <div
                                                key={post.id}
                                                className="bg-warm-white p-4 rounded-2xl border border-soft-gray/35 hover:border-purple/40 shadow-xs transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                                            >
                                                <div className="flex items-center gap-3.5 min-w-0">
                                                    <span className="text-xs font-mono text-text-soft/70 w-6 text-center shrink-0">
                                                        {String(realIndex + 1).padStart(2, '0')}
                                                    </span>
                                                    <div className="w-11 h-11 rounded-full bg-lilac/35 flex items-center justify-center text-xl shrink-0">
                                                        {post.emoji}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <h3 className="font-cormorant text-xl font-semibold text-text-dark truncate">
                                                            {post.title}
                                                        </h3>
                                                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-text-soft">
                                                            <span className="px-2 py-0.5 rounded-full bg-cream border border-soft-gray/35 uppercase tracking-wider">
                                                                {TYPE_LABELS[post.type]}
                                                            </span>
                                                            {post.dateLabel && <span className="truncate">{post.dateLabel}</span>}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex items-center justify-end gap-1.5 shrink-0">
                                                    <button
                                                        onClick={() => handleMovePost(post.id, -1)}
                                                        disabled={realIndex === 0}
                                                        className="p-2 text-text-soft hover:text-text-dark hover:bg-lilac/20 rounded-lg disabled:opacity-30"
                                                        title="Mover para cima"
                                                        aria-label="Mover capítulo para cima"
                                                    >
                                                        <ArrowUp size={16} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleMovePost(post.id, 1)}
                                                        disabled={realIndex === posts.length - 1}
                                                        className="p-2 text-text-soft hover:text-text-dark hover:bg-lilac/20 rounded-lg disabled:opacity-30"
                                                        title="Mover para baixo"
                                                        aria-label="Mover capítulo para baixo"
                                                    >
                                                        <ArrowDown size={16} />
                                                    </button>
                                                    <button
                                                        onClick={() => onExit(post.id)}
                                                        className="p-2 text-text-soft hover:text-plum hover:bg-lilac/20 rounded-lg"
                                                        title="Visualizar este capítulo no site"
                                                        aria-label="Visualizar capítulo no site"
                                                    >
                                                        <Eye size={16} />
                                                    </button>
                                                    <button
                                                        onClick={() => setEditingPost(post)}
                                                        className="p-2 text-text-soft hover:text-plum hover:bg-lilac/20 rounded-lg"
                                                        title="Editar capítulo"
                                                        aria-label="Editar capítulo"
                                                    >
                                                        <Edit2 size={16} />
                                                    </button>
                                                    {isConfirmingDelete ? (
                                                        <div className="flex items-center gap-1 ml-1">
                                                            <button
                                                                onClick={() => handleDeletePost(post.id)}
                                                                className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-xs font-medium"
                                                            >
                                                                Excluir
                                                            </button>
                                                            <button
                                                                onClick={() => setDeleteConfirmId(null)}
                                                                className="px-2 py-1 rounded-lg bg-cream text-text-soft text-xs"
                                                            >
                                                                Não
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <button
                                                            onClick={() => setDeleteConfirmId(post.id)}
                                                            className="p-2 text-text-soft hover:text-red-500 hover:bg-red-50 rounded-lg"
                                                            title="Excluir capítulo"
                                                            aria-label="Excluir capítulo"
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    )
                ) : (
                    <div className="space-y-6 animate-fadeInUp">
                        <div className="bg-warm-white rounded-2xl shadow-sm border border-soft-gray/35 overflow-hidden">
                            <div className="p-5 sm:p-6 border-b border-soft-gray/25">
                                <h2 className="font-cormorant italic text-2xl text-text-dark">
                                    Identidade, Trilha Sonora e Final
                                </h2>
                                <p className="text-xs text-text-soft mt-0.5">
                                    Alterações são salvas automaticamente no navegador.
                                </p>
                            </div>

                            <div className="p-5 sm:p-6 space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-text-soft uppercase">Nome do Casal</label>
                                        <input
                                            value={config.coupleName}
                                            onChange={e => updateConfigField('coupleName', e.target.value)}
                                            className="w-full p-2.5 bg-cream/70 border border-soft-gray/45 rounded-xl"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-text-soft uppercase">Subtítulo da Capa</label>
                                        <input
                                            value={config.subtitle}
                                            onChange={e => updateConfigField('subtitle', e.target.value)}
                                            className="w-full p-2.5 bg-cream/70 border border-soft-gray/45 rounded-xl"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-text-soft uppercase">Monograma / Símbolo</label>
                                        <input
                                            value={config.avatarLetter}
                                            onChange={e => updateConfigField('avatarLetter', e.target.value)}
                                            className="w-full p-2.5 bg-cream/70 border border-soft-gray/45 rounded-xl"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-text-soft uppercase">Data de Início (Contador)</label>
                                        <input
                                            type="date"
                                            value={config.startDate || ''}
                                            onChange={e => updateConfigField('startDate', e.target.value)}
                                            className="w-full p-2.5 bg-cream/70 border border-soft-gray/45 rounded-xl"
                                        />
                                    </div>
                                </div>

                                <hr className="border-soft-gray/25" />

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-text-soft uppercase flex items-center gap-1.5">
                                            <Music size={13} /> Nome da Música
                                        </label>
                                        <input
                                            value={config.musicTitle}
                                            onChange={e => updateConfigField('musicTitle', e.target.value)}
                                            className="w-full p-2.5 bg-cream/70 border border-soft-gray/45 rounded-xl"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-text-soft uppercase flex items-center gap-1.5">
                                            <Music size={13} /> Artista
                                        </label>
                                        <input
                                            value={config.musicArtist}
                                            onChange={e => updateConfigField('musicArtist', e.target.value)}
                                            className="w-full p-2.5 bg-cream/70 border border-soft-gray/45 rounded-xl"
                                        />
                                    </div>
                                    <div className="space-y-1.5 md:col-span-2">
                                        <label className="text-xs font-semibold text-text-soft uppercase flex items-center gap-1.5">
                                            <Music size={13} /> Link do YouTube (prioritário)
                                        </label>
                                        <input
                                            value={config.youtubeUrl || ''}
                                            onChange={e => updateConfigField('youtubeUrl', e.target.value)}
                                            className="w-full p-2.5 bg-cream/70 border border-soft-gray/45 rounded-xl font-mono text-sm"
                                            placeholder="https://www.youtube.com/watch?v=..."
                                        />
                                    </div>
                                    <div className="space-y-1.5 md:col-span-2">
                                        <label className="text-xs font-semibold text-text-soft uppercase flex items-center gap-1.5">
                                            <Music size={13} /> Link do SoundCloud (alternativo)
                                        </label>
                                        <input
                                            value={config.soundcloudUrl || ''}
                                            onChange={e => updateConfigField('soundcloudUrl', e.target.value)}
                                            className="w-full p-2.5 bg-cream/70 border border-soft-gray/45 rounded-xl font-mono text-sm"
                                            placeholder="https://soundcloud.com/artista/musica"
                                        />
                                    </div>
                                    <div className="space-y-1.5 md:col-span-2">
                                        <label className="text-xs font-semibold text-text-soft uppercase">Trecho da Letra</label>
                                        <input
                                            value={config.musicLyric}
                                            onChange={e => updateConfigField('musicLyric', e.target.value)}
                                            className="w-full p-2.5 bg-cream/70 border border-soft-gray/45 rounded-xl"
                                        />
                                    </div>
                                </div>

                                <hr className="border-soft-gray/25" />

                                <div className="space-y-4">
                                    <div className="flex items-center justify-between gap-4">
                                        <div>
                                            <h3 className="text-sm font-semibold text-plum uppercase tracking-wider">
                                                Modo Minimalista (Ocultar tudo)
                                            </h3>
                                            <p className="text-xs text-text-soft">Exibe apenas a mensagem e a música, ocultando capítulos e menus.</p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => updateConfigField('minimalMode', !config.minimalMode)}
                                            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                                                config.minimalMode
                                                    ? 'bg-plum text-white'
                                                    : 'bg-cream border border-soft-gray/45 text-text-soft'
                                            }`}
                                        >
                                            {config.minimalMode ? 'Ativado' : 'Desativado'}
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="space-y-1.5 md:col-span-2">
                                            <label className="text-xs font-semibold text-text-soft uppercase">Dedicação / Nome (SEO)</label>
                                            <input
                                                value={config.minimalEyebrow || ''}
                                                onChange={e => updateConfigField('minimalEyebrow', e.target.value)}
                                                className="w-full p-2.5 bg-cream/70 border border-soft-gray/45 rounded-xl"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-text-soft uppercase">Mensagem Principal</label>
                                            <input
                                                value={config.minimalMessage || ''}
                                                onChange={e => updateConfigField('minimalMessage', e.target.value)}
                                                className="w-full p-2.5 bg-cream/70 border border-soft-gray/45 rounded-xl"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-text-soft uppercase">Submensagem</label>
                                            <input
                                                value={config.minimalSubmessage || ''}
                                                onChange={e => updateConfigField('minimalSubmessage', e.target.value)}
                                                className="w-full p-2.5 bg-cream/70 border border-soft-gray/45 rounded-xl"
                                            />
                                        </div>
                                        <div className="space-y-2 md:col-span-2">
                                            <label className="text-xs font-semibold text-text-soft uppercase">Foto da Página Minimalista (URL)</label>
                                            <input
                                                value={config.minimalImageUrl || ''}
                                                onChange={e => updateConfigField('minimalImageUrl', e.target.value)}
                                                placeholder="https://..."
                                                className="w-full p-2.5 bg-cream/70 border border-soft-gray/45 rounded-xl text-sm"
                                            />
                                            <div className="flex flex-wrap gap-2 pt-1">
                                                {posts.filter(p => p.type === 'image' && p.imageUrl).map(p => (
                                                    <button
                                                        key={p.id}
                                                        type="button"
                                                        onClick={() => updateConfigField('minimalImageUrl', p.imageUrl || '')}
                                                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs transition-colors ${
                                                            config.minimalImageUrl === p.imageUrl
                                                                ? 'border-plum bg-lilac/30 text-plum font-semibold'
                                                                : 'border-soft-gray/40 bg-cream/60 text-text-soft hover:border-purple/40'
                                                        }`}
                                                    >
                                                        <img src={p.imageUrl} alt={p.title} referrerPolicy="no-referrer" className="w-6 h-6 rounded object-cover" />
                                                        <span className="truncate max-w-[140px]">{p.title}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                        <div className="space-y-1.5 md:col-span-2">
                                            <label className="text-xs font-semibold text-text-soft uppercase">Título da Página (Google / Aba)</label>
                                            <input
                                                value={config.seoTitle || ''}
                                                onChange={e => updateConfigField('seoTitle', e.target.value)}
                                                className="w-full p-2.5 bg-cream/70 border border-soft-gray/45 rounded-xl"
                                            />
                                        </div>
                                        <div className="space-y-1.5 md:col-span-2">
                                            <label className="text-xs font-semibold text-text-soft uppercase">Descrição Meta (SEO)</label>
                                            <textarea
                                                value={config.seoDescription || ''}
                                                onChange={e => updateConfigField('seoDescription', e.target.value)}
                                                className="w-full p-2.5 bg-cream/70 border border-soft-gray/45 rounded-xl h-20"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <hr className="border-soft-gray/25" />

                                <div className="space-y-4">
                                    <h3 className="text-sm font-semibold text-plum uppercase tracking-wider flex items-center gap-2">
                                        <Heart size={14} /> Seção Final / Revelação
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-text-soft uppercase">Título ao Revelar</label>
                                            <input
                                                value={config.proposalTitle}
                                                onChange={e => updateConfigField('proposalTitle', e.target.value)}
                                                className="w-full p-2.5 bg-cream/70 border border-soft-gray/45 rounded-xl"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-text-soft uppercase">Texto do Botão de Aceite</label>
                                            <input
                                                value={config.proposalAcceptLabel}
                                                onChange={e => updateConfigField('proposalAcceptLabel', e.target.value)}
                                                className="w-full p-2.5 bg-cream/70 border border-soft-gray/45 rounded-xl"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-text-soft uppercase">Mensagem Principal</label>
                                        <textarea
                                            value={config.proposalText}
                                            onChange={e => updateConfigField('proposalText', e.target.value)}
                                            className="w-full p-3 bg-cream/70 border border-soft-gray/45 rounded-xl h-24"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-text-soft uppercase">Mensagem Após Aceite</label>
                                        <input
                                            value={config.proposalAcceptedMessage}
                                            onChange={e => updateConfigField('proposalAcceptedMessage', e.target.value)}
                                            className="w-full p-2.5 bg-cream/70 border border-soft-gray/45 rounded-xl"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Backup & Reset Card */}
                        <div className="bg-warm-white rounded-2xl shadow-sm border border-soft-gray/35 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <h3 className="font-cormorant italic text-xl text-text-dark">Backup e Restauração</h3>
                                <p className="text-xs text-text-soft">Exporte sua história em JSON, importe um arquivo salvo ou restaure os textos originais.</p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2.5">
                                <button
                                    onClick={handleExportJson}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-soft-gray/45 text-xs font-medium hover:bg-lilac/20 transition-colors"
                                >
                                    <Download size={14} /> Exportar JSON
                                </button>
                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-soft-gray/45 text-xs font-medium hover:bg-lilac/20 transition-colors"
                                >
                                    <Upload size={14} /> Importar JSON
                                </button>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="application/json"
                                    onChange={handleImportJson}
                                    className="hidden"
                                />
                                {!resetConfirmOpen ? (
                                    <button
                                        onClick={() => setResetConfirmOpen(true)}
                                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-medium hover:bg-red-50 transition-colors"
                                    >
                                        <RotateCcw size={14} /> Restaurar padrão
                                    </button>
                                ) : (
                                    <div className="flex items-center gap-1.5">
                                        <button
                                            onClick={() => {
                                                onResetDefaults();
                                                setResetConfirmOpen(false);
                                                showToast('Conteúdo restaurado para o padrão original.');
                                            }}
                                            className="px-3 py-2 rounded-xl bg-red-600 text-white text-xs font-medium"
                                        >
                                            Confirmar restauração
                                        </button>
                                        <button
                                            onClick={() => setResetConfirmOpen(false)}
                                            className="px-3 py-2 rounded-xl bg-cream text-text-soft text-xs"
                                        >
                                            Cancelar
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
};

export default AdminDashboard;
