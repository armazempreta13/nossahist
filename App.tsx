import React, { useState, useEffect } from 'react';
import PublicStory from './components/PublicStory';
import AdminDashboard from './components/AdminDashboard';
import { INITIAL_POSTS, INITIAL_CONFIG } from './data';
import { Post, SiteConfig } from './types';

function App() {
  const [isAdmin, setIsAdmin] = useState(() => window.location.hash === '#admin');
  const [previewChapterId, setPreviewChapterId] = useState<string | null>(null);
  const [posts, setPosts] = useState<Post[]>(INITIAL_POSTS);
  const [config, setConfig] = useState<SiteConfig>(INITIAL_CONFIG);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('nh_dark_mode');
      return saved ? JSON.parse(saved) : Boolean(INITIAL_CONFIG.defaultDarkMode);
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const savedPosts = localStorage.getItem('nh_posts_v2');
    const savedConfig = localStorage.getItem('nh_config_v2');

    if (savedPosts) {
      try {
        const parsed = JSON.parse(savedPosts);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setPosts(parsed);
        }
      } catch {
        // fallback to INITIAL_POSTS
      }
    }

    if (savedConfig) {
      try {
        const parsed = JSON.parse(savedConfig);
        setConfig({
          ...INITIAL_CONFIG,
          ...parsed,
          soundcloudUrl: parsed.soundcloudUrl ?? INITIAL_CONFIG.soundcloudUrl,
          youtubeUrl: parsed.youtubeUrl ?? INITIAL_CONFIG.youtubeUrl,
        });
      } catch {
        // fallback to INITIAL_CONFIG
      }
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark-candle', isDarkMode);
    try {
      localStorage.setItem('nh_dark_mode', JSON.stringify(isDarkMode));
    } catch {
      // ignore storage errors
    }
  }, [isDarkMode]);

  useEffect(() => {
    if (config.seoTitle) {
      document.title = config.seoTitle;
    }
    if (config.seoDescription) {
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) {
        metaDesc.setAttribute('content', config.seoDescription);
      }
    }
  }, [config.seoTitle, config.seoDescription]);

  useEffect(() => {
    const onHashChange = () => {
      setIsAdmin(window.location.hash === '#admin');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleUpdatePosts = (newPosts: Post[]) => {
    setPosts(newPosts);
    localStorage.setItem('nh_posts_v2', JSON.stringify(newPosts));
  };

  const handleUpdateConfig = (newConfig: SiteConfig) => {
    setConfig(newConfig);
    localStorage.setItem('nh_config_v2', JSON.stringify(newConfig));
  };

  const handleResetDefaults = () => {
    setPosts(INITIAL_POSTS);
    setConfig(INITIAL_CONFIG);
    localStorage.removeItem('nh_posts_v2');
    localStorage.removeItem('nh_config_v2');
  };

  if (isAdmin) {
    return (
      <AdminDashboard
        posts={posts}
        config={config}
        onUpdatePosts={handleUpdatePosts}
        onUpdateConfig={handleUpdateConfig}
        onResetDefaults={handleResetDefaults}
        onExit={(chapterId) => {
          setPreviewChapterId(chapterId ?? null);
          setIsAdmin(false);
          if (window.location.hash === '#admin') {
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
          }
        }}
      />
    );
  }

  return (
    <PublicStory
      posts={posts}
      config={config}
      isDarkMode={isDarkMode}
      onToggleDarkMode={() => setIsDarkMode(prev => !prev)}
      initialChapterId={previewChapterId}
      onAdminClick={() => {
        setPreviewChapterId(null);
        setIsAdmin(true);
      }}
    />
  );
}

export default App;
