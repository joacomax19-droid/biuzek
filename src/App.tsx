import { useMemo, useState, useCallback, useEffect, useRef } from 'react';
import {
  CheckCircle2,
  SearchX,
  Flame,
  Tv2,
  Upload,
  ExternalLink,
  Loader2,
  User as UserIcon,
  Plus,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  CHANNELS,
  DEFAULT_SUBSCRIPTIONS,
  INITIAL_COMMENTS,
  INITIAL_VIDEOS,
} from './data/videos';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useAuth } from './hooks/useAuth';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  CategoryId,
  ChannelItem,
  CommentItem,
  HistoryEntry,
  NavSection,
  VideoItem,
} from './types/video';
import { formatSubscribers, getInitials } from './utils/format';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { CategoryBar } from './components/CategoryBar';
import { VideoCard } from './components/VideoCard';
import { WatchView } from './components/WatchView';
import { AddVideoModal } from './components/AddVideoModal';
import { LibraryView } from './components/LibraryView';
import { ChannelAvatar } from './components/ChannelAvatar';
import { AuthModal } from './components/AuthModal';

const LIBRARY_SECTIONS: NavSection[] = [
  'biblioteca',
  'historial',
  'ver_mas_tarde',
  'me_gusta',
  'tus_videos',
];

type SearchSort = 'relevance' | 'popular' | 'recent' | 'today';

const SORT_OPTIONS: { id: SearchSort; label: string }[] = [
  { id: 'relevance', label: 'Relevancia' },
  { id: 'popular', label: 'Más vistos' },
  { id: 'recent', label: 'Más recientes' },
  { id: 'today', label: 'Hoy' },
];

const AVATAR_COLORS = ['#0284c7', '#6366f1', '#16a34a', '#ea580c', '#0ea5e9', '#9333ea', '#e11d48'];

function pickColor(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function sanitizeDocId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || 'item';
}

export function App() {
  const { user, authReady, signOut } = useAuth();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<NavSection>('inicio');
  const [activeCategory, setActiveCategory] = useState<CategoryId>('inicio');
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useLocalStorage<'grid' | 'list'>('biuzek:viewMode', 'grid');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [autoplay, setAutoplay] = useLocalStorage<boolean>('biuzek:autoplay', true);
  const [welcomeDismissed, setWelcomeDismissed] = useState(false);

  // Dynamic videos fetched live from the backend catalog API
  const [liveSearchVideos, setLiveSearchVideos] = useState<VideoItem[]>([]);
  const [extraFeedVideos, setExtraFeedVideos] = useState<VideoItem[]>([]);
  const [liveRelatedVideos, setLiveRelatedVideos] = useState<VideoItem[]>([]);
  const [isSearchingLive, setIsSearchingLive] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [searchSort, setSearchSort] = useState<SearchSort>('relevance');
  const [topicPages, setTopicPages] = useState<Record<string, number>>({});
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const loadedTopicsRef = useRef<Set<string>>(new Set());
  const isLoadingMoreRef = useRef(false);

  // User data (localStorage for guests, synced with Firestore for signed-in users)
  const [persistedUrlVideos, setPersistedUrlVideos] = useLocalStorage<VideoItem[]>(
    'biuzek:urlVideos',
    []
  );
  const [sessionLocalVideos, setSessionLocalVideos] = useState<VideoItem[]>([]);
  const [cloudLibraryVideos, setCloudLibraryVideos] = useState<VideoItem[]>([]);
  const [subscriptions, setSubscriptions] = useLocalStorage<string[]>(
    'biuzek:subscriptions',
    DEFAULT_SUBSCRIPTIONS
  );
  const [likedIds, setLikedIds] = useLocalStorage<string[]>('biuzek:likes', []);
  const [dislikedIds, setDislikedIds] = useLocalStorage<string[]>('biuzek:dislikes', []);
  const [savedIds, setSavedIds] = useLocalStorage<string[]>('biuzek:saved', []);
  const [history, setHistory] = useLocalStorage<HistoryEntry[]>('biuzek:history', []);
  const [comments, setComments] = useLocalStorage<CommentItem[]>(
    'biuzek:comments',
    INITIAL_COMMENTS
  );
  const [likedCommentIds, setLikedCommentIds] = useLocalStorage<string[]>(
    'biuzek:likedComments',
    []
  );

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  // Load authenticated user's cloud library & subscriptions from Firestore
  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;

    const loadUserCloudData = async () => {
      const libPath = `users/${user.uid}/library`;
      try {
        const libSnap = await getDocs(
          query(collection(db, libPath), where('ownerId', '==', user.uid), limit(100))
        );
        if (!cancelled && !libSnap.empty) {
          const liked: string[] = [];
          const disliked: string[] = [];
          const saved: string[] = [];
          const hist: HistoryEntry[] = [];
          const cloudVideos: VideoItem[] = [];

          libSnap.forEach((docSnap) => {
            const d = docSnap.data();
            const vid = String(d.videoId || docSnap.id);
            if (d.isLiked) liked.push(vid);
            if (d.isDisliked) disliked.push(vid);
            if (d.isSaved) saved.push(vid);
            if (d.inHistory) hist.push({ videoId: vid, watchedAt: Date.now() });
            cloudVideos.push({
              id: vid,
              title: String(d.title || 'Video'),
              description: '',
              channelId: String(d.channelId || 'mi-canal'),
              channelName: String(d.channelName || 'Creador'),
              verified: false,
              views: 0,
              uploadedAt: 'Guardado',
              duration: String(d.duration || ''),
              durationSeconds: 0,
              thumbnailUrl: String(d.thumbnailUrl || ''),
              videoUrl: String(d.videoUrl || ''),
              sourceType: (d.sourceType as VideoItem['sourceType']) || 'youtube',
              youtubeId: d.youtubeId ? String(d.youtubeId) : undefined,
              categories: ['inicio'],
              likes: 0,
              accentFrom: '#1f2937',
              accentTo: '#141414',
            });
          });

          setCloudLibraryVideos(cloudVideos);
          if (liked.length > 0) setLikedIds(liked);
          if (disliked.length > 0) setDislikedIds(disliked);
          if (saved.length > 0) setSavedIds(saved);
          if (hist.length > 0) setHistory(hist);
        }
      } catch (err) {
        if (!cancelled) {
          handleFirestoreError(err, OperationType.LIST, libPath);
        }
      }

      const subsPath = `users/${user.uid}/subscriptions`;
      try {
        const subsSnap = await getDocs(
          query(collection(db, subsPath), where('ownerId', '==', user.uid), limit(80))
        );
        if (!cancelled && !subsSnap.empty) {
          const ids = subsSnap.docs.map((ds) => String(ds.data().channelId || ds.id));
          setSubscriptions(ids);
        }
      } catch (err) {
        if (!cancelled) {
          handleFirestoreError(err, OperationType.LIST, subsPath);
        }
      }
    };

    void loadUserCloudData();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid]);

  // Live backend search for ALL videos across the web (debounced, with sort filters)
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setLiveSearchVideos([]);
      setIsSearchingLive(false);
      return;
    }

    const controller = new AbortController();
    setIsSearchingLive(true);

    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/videos/search?q=${encodeURIComponent(q)}&sort=${encodeURIComponent(searchSort)}&limit=32`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const data = (await res.json()) as { results?: VideoItem[] };
          if (Array.isArray(data.results)) {
            setLiveSearchVideos(data.results);
          }
        }
      } catch {
        // Ignore abort / transient error
      } finally {
        if (!controller.signal.aborted) {
          setIsSearchingLive(false);
        }
      }
    }, 360);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, searchSort]);

  // Combine all known videos without duplicates
  const allVideos = useMemo(() => {
    const map = new Map<string, VideoItem>();
    const pushAll = (arr: VideoItem[]) => {
      for (const v of arr) {
        if (!map.has(v.id)) map.set(v.id, v);
      }
    };
    pushAll(sessionLocalVideos);
    pushAll(persistedUrlVideos);
    pushAll(INITIAL_VIDEOS);
    pushAll(extraFeedVideos);
    pushAll(liveSearchVideos);
    pushAll(liveRelatedVideos);
    pushAll(cloudLibraryVideos);
    return Array.from(map.values());
  }, [
    sessionLocalVideos,
    persistedUrlVideos,
    extraFeedVideos,
    liveSearchVideos,
    liveRelatedVideos,
    cloudLibraryVideos,
  ]);

  const userChannel = useMemo<ChannelItem>(
    () => ({
      id: 'mi-canal',
      name: user?.displayName || 'Tu Canal',
      handle: user?.email ? `@${user.email.split('@')[0]}` : '@tucanal',
      verified: Boolean(user),
      subscribers: 0,
      avatarColor: '#2f95f6',
      initials: user ? getInitials(user.displayName || user.email || 'TU') : 'TU',
      description: 'Videos agregados desde tu dispositivo o mediante enlaces.',
    }),
    [user]
  );

  // Include dynamic channels from live search results so avatars always match
  const allChannels = useMemo<ChannelItem[]>(() => {
    const map = new Map<string, ChannelItem>();
    for (const c of CHANNELS) map.set(c.id, c);
    map.set(userChannel.id, userChannel);
    for (const v of [...extraFeedVideos, ...liveSearchVideos, ...liveRelatedVideos, ...cloudLibraryVideos]) {
      const existing = map.get(v.channelId);
      if (!existing) {
        map.set(v.channelId, {
          id: v.channelId,
          name: v.channelName,
          handle: `@${v.channelName.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'creador'}`,
          verified: v.verified,
          subscribers: 120000,
          avatarColor: pickColor(v.channelName),
          avatarUrl: v.channelAvatarUrl,
          initials: getInitials(v.channelName),
          description: `Videos y publicaciones de ${v.channelName}.`,
        });
      } else if (!existing.avatarUrl && v.channelAvatarUrl) {
        map.set(v.channelId, { ...existing, avatarUrl: v.channelAvatarUrl });
      }
    }
    return Array.from(map.values());
  }, [userChannel, extraFeedVideos, liveSearchVideos, liveRelatedVideos, cloudLibraryVideos]);

  const subscribedChannels = useMemo(
    () => allChannels.filter((c) => subscriptions.includes(c.id)),
    [allChannels, subscriptions]
  );

  const activeVideo = useMemo(
    () => (activeVideoId ? allVideos.find((v) => v.id === activeVideoId) ?? null : null),
    [activeVideoId, allVideos]
  );

  const activeChannel = useMemo(
    () => (activeChannelId ? allChannels.find((c) => c.id === activeChannelId) ?? null : null),
    [activeChannelId, allChannels]
  );

  // Persist a single video's state flags to Firestore when signed in
  const syncLibraryDoc = useCallback(
    async (
      video: VideoItem,
      flags: { isLiked: boolean; isDisliked: boolean; isSaved: boolean; inHistory: boolean }
    ) => {
      if (!user || !user.emailVerified || video.sourceType === 'local') return;
      const vid = sanitizeDocId(video.id);
      const path = `users/${user.uid}/library/${vid}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'library', vid), {
          ownerId: user.uid,
          videoId: vid,
          title: video.title.slice(0, 240),
          channelId: video.channelId.slice(0, 128),
          channelName: video.channelName.slice(0, 120),
          ...(video.thumbnailUrl ? { thumbnailUrl: video.thumbnailUrl.slice(0, 500) } : {}),
          videoUrl: video.videoUrl.slice(0, 500),
          sourceType: video.sourceType,
          ...(video.youtubeId ? { youtubeId: video.youtubeId.slice(0, 32) } : {}),
          duration: (video.duration || '').slice(0, 32),
          isLiked: flags.isLiked,
          isDisliked: flags.isDisliked,
          isSaved: flags.isSaved,
          inHistory: flags.inHistory,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Library sync warning:', err);
      }
    },
    [user]
  );

  const fetchFeedPage = useCallback(
    async (topic: CategoryId, page: number, notify = false) => {
      if (isLoadingMoreRef.current) return;
      isLoadingMoreRef.current = true;
      setIsLoadingMore(true);

      try {
        const res = await fetch(
          `/api/videos/feed?topic=${encodeURIComponent(topic)}&page=${page}&limit=20`
        );
        if (res.ok) {
          const data = (await res.json()) as { results?: VideoItem[] };
          if (Array.isArray(data.results) && data.results.length > 0) {
            const tagged: VideoItem[] = data.results.map((v) => ({
              ...v,
              categories:
                topic === 'inicio'
                  ? (['inicio'] as CategoryId[])
                  : Array.from(new Set<CategoryId>(['inicio', topic, ...(v.categories || [])])),
            }));
            setExtraFeedVideos((prev) => {
              const seen = new Set(prev.map((p) => p.id));
              return [...prev, ...tagged.filter((t) => !seen.has(t.id))];
            });
            setTopicPages((prev) => ({ ...prev, [topic]: page + 1 }));
            if (notify) {
              showToast(`Se cargaron ${data.results.length} videos más`);
            }
          } else if (notify) {
            showToast('No hay más resultados nuevos por ahora');
          }
        }
      } catch {
        if (notify) {
          showToast('No se pudieron cargar más videos en este momento');
        }
      } finally {
        isLoadingMoreRef.current = false;
        setIsLoadingMore(false);
      }
    },
    [showToast]
  );

  // Auto-load live videos when entering home or any category so the full catalog appears right away
  useEffect(() => {
    if (
      activeVideoId ||
      activeChannelId ||
      searchQuery.trim() ||
      LIBRARY_SECTIONS.includes(activeSection) ||
      activeCategory === 'suscripciones'
    ) {
      return;
    }
    const topic = activeSection === 'tendencias' ? 'tendencias' : activeCategory;
    if (loadedTopicsRef.current.has(topic)) return;
    loadedTopicsRef.current.add(topic);
    void fetchFeedPage(topic, 0, false);
  }, [activeCategory, activeSection, activeVideoId, activeChannelId, searchQuery, fetchFeedPage]);

  // Fetch live related videos whenever opening a video in the BIUZEK player
  useEffect(() => {
    if (!activeVideo) {
      setLiveRelatedVideos([]);
      return;
    }
    const controller = new AbortController();
    const exclude = activeVideo.youtubeId || activeVideo.id;
    fetch(
      `/api/videos/related?title=${encodeURIComponent(activeVideo.title)}&channel=${encodeURIComponent(activeVideo.channelName)}&excludeId=${encodeURIComponent(exclude)}&limit=18`,
      { signal: controller.signal }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { results?: VideoItem[] } | null) => {
        if (data && Array.isArray(data.results)) {
          setLiveRelatedVideos(data.results);
        }
      })
      .catch(() => {
        // Ignore abort / transient errors
      });
    return () => controller.abort();
  }, [activeVideo]);

  // When opening a channel with only a few cached videos, load more from that creator
  useEffect(() => {
    if (!activeChannel || activeChannel.id === 'mi-canal') return;
    const key = `ch:${activeChannel.id}`;
    if (loadedTopicsRef.current.has(key)) return;
    const existingCount = allVideos.filter((v) => v.channelId === activeChannel.id).length;
    if (existingCount >= 8) return;
    loadedTopicsRef.current.add(key);

    const controller = new AbortController();
    fetch(
      `/api/videos/search?q=${encodeURIComponent(activeChannel.name + ' videos')}&limit=24`,
      { signal: controller.signal }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { results?: VideoItem[] } | null) => {
        if (data && Array.isArray(data.results) && data.results.length > 0) {
          const matching = data.results.filter(
            (v) =>
              v.channelId === activeChannel.id ||
              v.channelName.toLowerCase().includes(activeChannel.name.toLowerCase()) ||
              activeChannel.name.toLowerCase().includes(v.channelName.toLowerCase())
          );
          const toAdd = matching.length > 0 ? matching : data.results.slice(0, 12);
          setExtraFeedVideos((prev) => {
            const seen = new Set(prev.map((p) => p.id));
            return [...prev, ...toAdd.filter((t) => !seen.has(t.id))];
          });
        }
      })
      .catch(() => {
        // Ignore abort / transient errors
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChannel?.id]);

  const handleLoadMoreVideos = useCallback(
    async (notify = true) => {
      if (searchQuery.trim()) {
        if (isLoadingMoreRef.current) return;
        isLoadingMoreRef.current = true;
        setIsLoadingMore(true);
        const page = topicPages[`search:${searchQuery.trim().toLowerCase()}`] || 1;
        const suffixes = ['nuevos', 'mejores', 'hd', 'viral', 'completo', 'español'];
        const queryTerm = `${searchQuery.trim()} ${suffixes[page % suffixes.length]}`;
        try {
          const res = await fetch(
            `/api/videos/search?q=${encodeURIComponent(queryTerm)}&sort=${encodeURIComponent(searchSort)}&limit=24`
          );
          if (res.ok) {
            const data = (await res.json()) as { results?: VideoItem[] };
            if (Array.isArray(data.results) && data.results.length > 0) {
              setLiveSearchVideos((prev) => {
                const seen = new Set(prev.map((p) => p.id));
                return [...prev, ...data.results!.filter((t) => !seen.has(t.id))];
              });
              setTopicPages((prev) => ({
                ...prev,
                [`search:${searchQuery.trim().toLowerCase()}`]: page + 1,
              }));
              if (notify) showToast(`Se cargaron ${data.results.length} videos más`);
            }
          }
        } catch {
          if (notify) showToast('No se pudieron cargar más videos en este momento');
        } finally {
          isLoadingMoreRef.current = false;
          setIsLoadingMore(false);
        }
        return;
      }

      const topic: CategoryId = activeSection === 'tendencias' ? 'tendencias' : activeCategory;
      const nextPage = topicPages[topic] ?? 0;
      await fetchFeedPage(topic, nextPage, notify);
    },
    [searchQuery, searchSort, activeSection, activeCategory, topicPages, fetchFeedPage, showToast]
  );

  // Automatic infinite scroll when user nears the bottom of the feed
  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (
      !sentinel ||
      activeVideoId ||
      activeChannelId ||
      LIBRARY_SECTIONS.includes(activeSection) ||
      activeCategory === 'suscripciones'
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !isLoadingMoreRef.current) {
          void handleLoadMoreVideos(false);
        }
      },
      { rootMargin: '420px 0px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [activeVideoId, activeChannelId, activeSection, activeCategory, handleLoadMoreVideos]);

  const handleToggleSidebar = () => {
    if (window.innerWidth < 1024) {
      setMobileSidebarOpen((prev) => !prev);
    } else {
      setSidebarOpen((prev) => !prev);
    }
  };

  const handleGoHome = () => {
    setActiveVideoId(null);
    setActiveChannelId(null);
    setActiveSection('inicio');
    setActiveCategory('inicio');
    setSearchQuery('');
    setLiveSearchVideos([]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectSection = (section: NavSection) => {
    setActiveVideoId(null);
    setActiveChannelId(null);
    setActiveSection(section);
    if (section === 'tendencias') {
      setActiveCategory('tendencias');
    } else if (section === 'suscripciones') {
      setActiveCategory('suscripciones');
    } else if (section === 'inicio') {
      setActiveCategory('inicio');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCategory = (category: CategoryId) => {
    setActiveVideoId(null);
    setActiveChannelId(null);
    setActiveCategory(category);
    if (category === 'tendencias') {
      setActiveSection('tendencias');
    } else if (category === 'suscripciones') {
      setActiveSection('suscripciones');
    } else {
      setActiveSection('inicio');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectChannel = (channelId: string) => {
    setActiveVideoId(null);
    setActiveChannelId(channelId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectVideo = useCallback(
    (videoId: string) => {
      setActiveVideoId(videoId);
      setHistory((prev) => {
        const filtered = prev.filter((item) => item.videoId !== videoId);
        return [{ videoId, watchedAt: Date.now() }, ...filtered].slice(0, 60);
      });
      const target = allVideos.find((v) => v.id === videoId);
      if (target) {
        void syncLibraryDoc(target, {
          isLiked: likedIds.includes(videoId),
          isDisliked: dislikedIds.includes(videoId),
          isSaved: savedIds.includes(videoId),
          inHistory: true,
        });
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [allVideos, likedIds, dislikedIds, savedIds, setHistory, syncLibraryDoc]
  );

  const handleToggleSave = (e: React.MouseEvent, videoId: string) => {
    e.stopPropagation();
    const exists = savedIds.includes(videoId);
    const nextSaved = !exists;
    setSavedIds((prev) => (exists ? prev.filter((id) => id !== videoId) : [videoId, ...prev]));
    showToast(nextSaved ? 'Guardado en Ver más tarde' : 'Quitado de Ver más tarde');
    const target = allVideos.find((v) => v.id === videoId);
    if (target) {
      void syncLibraryDoc(target, {
        isLiked: likedIds.includes(videoId),
        isDisliked: dislikedIds.includes(videoId),
        isSaved: nextSaved,
        inHistory: history.some((h) => h.videoId === videoId),
      });
    }
  };

  const handleToggleLike = (videoId: string) => {
    const exists = likedIds.includes(videoId);
    const nextLiked = !exists;
    setLikedIds((prev) => (exists ? prev.filter((id) => id !== videoId) : [videoId, ...prev]));
    if (nextLiked) {
      setDislikedIds((d) => d.filter((id) => id !== videoId));
      showToast('Añadido a Videos que me gustan');
    }
    const target = allVideos.find((v) => v.id === videoId);
    if (target) {
      void syncLibraryDoc(target, {
        isLiked: nextLiked,
        isDisliked: nextLiked ? false : dislikedIds.includes(videoId),
        isSaved: savedIds.includes(videoId),
        inHistory: history.some((h) => h.videoId === videoId),
      });
    }
  };

  const handleToggleDislike = (videoId: string) => {
    const exists = dislikedIds.includes(videoId);
    const nextDisliked = !exists;
    setDislikedIds((prev) => (exists ? prev.filter((id) => id !== videoId) : [videoId, ...prev]));
    if (nextDisliked) {
      setLikedIds((l) => l.filter((id) => id !== videoId));
    }
    const target = allVideos.find((v) => v.id === videoId);
    if (target) {
      void syncLibraryDoc(target, {
        isLiked: nextDisliked ? false : likedIds.includes(videoId),
        isDisliked: nextDisliked,
        isSaved: savedIds.includes(videoId),
        inHistory: history.some((h) => h.videoId === videoId),
      });
    }
  };

  const handleToggleSubscribe = (channelId: string) => {
    const channelName = allChannels.find((c) => c.id === channelId)?.name ?? 'este canal';
    const exists = subscriptions.includes(channelId);
    setSubscriptions((prev) =>
      exists ? prev.filter((id) => id !== channelId) : [...prev, channelId]
    );
    showToast(exists ? `Te desuscribiste de ${channelName}` : `Suscrito a ${channelName}`);

    if (user && user.emailVerified) {
      const cid = sanitizeDocId(channelId);
      const subRef = doc(db, 'users', user.uid, 'subscriptions', cid);
      if (exists) {
        void deleteDoc(subRef).catch(() => {});
      } else {
        void setDoc(subRef, {
          ownerId: user.uid,
          channelId: cid,
          channelName: channelName.slice(0, 120),
          createdAt: serverTimestamp(),
        }).catch(() => {});
      }
    }
  };

  const handleShare = async (video: VideoItem) => {
    const shareText = `${video.title} — ${video.sourceType !== 'local' ? video.videoUrl : window.location.href}`;
    try {
      await navigator.clipboard.writeText(shareText);
      showToast('Enlace copiado al portapapeles');
    } catch {
      showToast('No se pudo copiar el enlace');
    }
  };

  const handleAddComment = (videoId: string, text: string) => {
    const authorName = user?.displayName || 'Invitado';
    const initials = getInitials(authorName);
    const newComment: CommentItem = {
      id: `uc-${Date.now()}`,
      videoId,
      author: authorName,
      initials,
      avatarColor: '#2f95f6',
      text,
      createdAt: 'Justo ahora',
      likes: 0,
      isUser: true,
    };
    setComments((prev) => [newComment, ...prev]);
    showToast('Comentario publicado');

    if (user && user.emailVerified) {
      const cid = sanitizeDocId(newComment.id);
      const vid = sanitizeDocId(videoId);
      void setDoc(doc(db, 'comments', cid), {
        authorId: user.uid,
        authorName: authorName.slice(0, 80),
        authorInitials: initials.slice(0, 4),
        authorColor: '#2f95f6',
        videoId: vid,
        text: text.slice(0, 1000),
        createdAt: serverTimestamp(),
      }).catch(() => {});
    }
  };

  const handleToggleLikeComment = (commentId: string) => {
    setLikedCommentIds((prev) =>
      prev.includes(commentId) ? prev.filter((id) => id !== commentId) : [...prev, commentId]
    );
  };

  const handleDeleteComment = (commentId: string) => {
    setComments((prev) => prev.filter((c) => c.id !== commentId));
    showToast('Comentario eliminado');
    if (user && user.emailVerified) {
      void deleteDoc(doc(db, 'comments', sanitizeDocId(commentId))).catch(() => {});
    }
  };

  const handleAddVideo = (video: VideoItem, playNow: boolean) => {
    if (video.sourceType === 'local') {
      setSessionLocalVideos((prev) => [video, ...prev]);
    } else {
      setPersistedUrlVideos((prev) => [video, ...prev]);
    }
    showToast(`"${video.title}" agregado a BIUZEK`);
    if (playNow) {
      handleSelectVideo(video.id);
    } else {
      setActiveVideoId(null);
      setActiveChannelId(null);
      setActiveSection('tus_videos');
    }
  };

  const handleSignOut = async () => {
    await signOut();
    showToast('Sesión cerrada');
  };

  const handleClearAllData = () => {
    setSubscriptions(DEFAULT_SUBSCRIPTIONS);
    setLikedIds([]);
    setDislikedIds([]);
    setSavedIds([]);
    setHistory([]);
    setComments(INITIAL_COMMENTS);
    setLikedCommentIds([]);
    setPersistedUrlVideos([]);
    setSessionLocalVideos([]);
    showToast('Datos locales restablecidos');
  };

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const localMatches = allVideos.filter(
        (v) =>
          v.title.toLowerCase().includes(q) ||
          v.channelName.toLowerCase().includes(q) ||
          v.description.toLowerCase().includes(q)
      );
      const map = new Map<string, VideoItem>();
      for (const v of liveSearchVideos) map.set(v.id, v);
      for (const v of localMatches) {
        if (!map.has(v.id)) map.set(v.id, v);
      }
      return Array.from(map.values());
    }

    let list = [...allVideos];
    if (activeChannelId) {
      list = list.filter((v) => v.channelId === activeChannelId);
    } else if (activeSection === 'tendencias' || activeCategory === 'tendencias') {
      list = [...list].sort((a, b) => b.views - a.views);
    } else if (activeSection === 'suscripciones' || activeCategory === 'suscripciones') {
      list = list.filter((v) => subscriptions.includes(v.channelId));
    } else if (activeCategory !== 'inicio') {
      list = list.filter((v) => v.categories.includes(activeCategory));
    }

    return list;
  }, [
    allVideos,
    liveSearchVideos,
    activeChannelId,
    activeSection,
    activeCategory,
    subscriptions,
    searchQuery,
  ]);

  const relatedVideos = useMemo(() => {
    if (!activeVideo) return [];
    const map = new Map<string, VideoItem>();
    for (const v of liveRelatedVideos) {
      if (v.id !== activeVideo.id) map.set(v.id, v);
    }
    const others = allVideos
      .filter((v) => v.id !== activeVideo.id && !map.has(v.id))
      .sort((a, b) => {
        const aMatch = a.categories.some(
          (c) => c !== 'inicio' && activeVideo.categories.includes(c)
        )
          ? 1
          : 0;
        const bMatch = b.categories.some(
          (c) => c !== 'inicio' && activeVideo.categories.includes(c)
        )
          ? 1
          : 0;
        return bMatch - aMatch || b.views - a.views;
      });
    for (const v of others) {
      if (map.size >= 26) break;
      map.set(v.id, v);
    }
    return Array.from(map.values());
  }, [activeVideo, allVideos, liveRelatedVideos]);

  const isLibraryView =
    !activeVideo && !activeChannelId && !searchQuery.trim() && LIBRARY_SECTIONS.includes(activeSection);

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-[#f1f1f1]">
      <Header
        searchQuery={searchQuery}
        onSearchChange={(q) => {
          setSearchQuery(q);
          if (activeVideoId && q.trim()) {
            setActiveVideoId(null);
          }
        }}
        onSearchSubmit={() => {
          if (activeVideoId) setActiveVideoId(null);
          if (activeChannelId) setActiveChannelId(null);
        }}
        onToggleSidebar={handleToggleSidebar}
        onGoHome={handleGoHome}
        onOpenAddModal={() => setShowAddModal(true)}
        viewMode={viewMode}
        onToggleViewMode={() => setViewMode((prev) => (prev === 'grid' ? 'list' : 'grid'))}
        showViewToggle={!activeVideo}
        stats={{
          historyCount: history.length,
          likedCount: likedIds.length,
          savedCount: savedIds.length,
          subsCount: subscriptions.length,
        }}
        onNavigateSection={(sec) => handleSelectSection(sec)}
        onClearAllData={handleClearAllData}
        user={user}
        authReady={authReady}
        onOpenAuthModal={() => setShowAuthModal(true)}
        onSignOut={handleSignOut}
      />

      <div className="flex">
        {!activeVideo && (
          <Sidebar
            open={sidebarOpen}
            mobileOpen={mobileSidebarOpen}
            onCloseMobile={() => setMobileSidebarOpen(false)}
            activeSection={activeSection}
            activeCategory={activeCategory}
            activeChannelId={activeChannelId}
            onSelectSection={handleSelectSection}
            onSelectCategory={handleSelectCategory}
            onSelectChannel={handleSelectChannel}
            subscribedChannels={subscribedChannels}
            savedCount={savedIds.length}
            likedCount={likedIds.length}
            historyCount={history.length}
            userVideosCount={sessionLocalVideos.length + persistedUrlVideos.length}
          />
        )}

        {activeVideo && mobileSidebarOpen && (
          <Sidebar
            open={false}
            mobileOpen={mobileSidebarOpen}
            onCloseMobile={() => setMobileSidebarOpen(false)}
            activeSection={activeSection}
            activeCategory={activeCategory}
            activeChannelId={activeChannelId}
            onSelectSection={handleSelectSection}
            onSelectCategory={handleSelectCategory}
            onSelectChannel={handleSelectChannel}
            subscribedChannels={subscribedChannels}
            savedCount={savedIds.length}
            likedCount={likedIds.length}
            historyCount={history.length}
            userVideosCount={sessionLocalVideos.length + persistedUrlVideos.length}
          />
        )}

        <main className="min-w-0 flex-1">
          {activeVideo ? (
            <WatchView
              video={activeVideo}
              channel={allChannels.find((c) => c.id === activeVideo.channelId)}
              relatedVideos={relatedVideos}
              allChannels={allChannels}
              isLiked={likedIds.includes(activeVideo.id)}
              isDisliked={dislikedIds.includes(activeVideo.id)}
              isSaved={savedIds.includes(activeVideo.id)}
              isSubscribed={subscriptions.includes(activeVideo.channelId)}
              autoplay={autoplay}
              comments={comments.filter((c) => c.videoId === activeVideo.id)}
              likedCommentIds={likedCommentIds}
              onBack={() => setActiveVideoId(null)}
              onSelectVideo={handleSelectVideo}
              onSelectChannel={handleSelectChannel}
              onToggleLike={handleToggleLike}
              onToggleDislike={handleToggleDislike}
              onToggleSave={handleToggleSave}
              onToggleSubscribe={handleToggleSubscribe}
              onToggleAutoplay={() => setAutoplay((prev) => !prev)}
              onShare={handleShare}
              onAddComment={handleAddComment}
              onToggleLikeComment={handleToggleLikeComment}
              onDeleteComment={handleDeleteComment}
              savedIds={savedIds}
            />
          ) : (
            <>
              {!isLibraryView && !activeChannelId && !searchQuery.trim() && (
                <CategoryBar
                  activeCategory={activeCategory}
                  onSelectCategory={handleSelectCategory}
                />
              )}

              <div className="px-3 py-4 sm:px-5 sm:py-5">
                {/* Welcoming non-blocking sign-in strip for new visitors */}
                {authReady && !user && !welcomeDismissed && !isLibraryView && !searchQuery.trim() && (
                  <div className="mb-5 flex flex-col gap-3 rounded-xl border border-[#2a2a2a] bg-[#161616] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2f95f6]/15 text-[#2f95f6]">
                        <UserIcon className="h-4.5 w-4.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white">
                          ¿Eres nuevo en BIUZEK?
                        </p>
                        <p className="text-xs text-[#a3a3a3]">
                          Inicia sesión para guardar tus favoritos, historial y suscripciones en la nube.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setWelcomeDismissed(true)}
                        className="rounded-full px-3 py-1.5 text-xs font-medium text-[#9a9a9a] hover:bg-[#242424] hover:text-white"
                      >
                        Más tarde
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAuthModal(true)}
                        className="rounded-full bg-[#2f95f6] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#2382dd] whitespace-nowrap"
                      >
                        Iniciar sesión
                      </button>
                    </div>
                  </div>
                )}

                {isLibraryView ? (
                  <LibraryView
                    section={activeSection}
                    videos={allVideos}
                    allChannels={allChannels}
                    historyIds={history.map((h) => h.videoId)}
                    savedIds={savedIds}
                    likedIds={likedIds}
                    onSelectVideo={handleSelectVideo}
                    onSelectChannel={handleSelectChannel}
                    onToggleSave={handleToggleSave}
                    onNavigateSection={handleSelectSection}
                    onClearHistory={() => {
                      setHistory([]);
                      showToast('Historial borrado');
                    }}
                    onOpenAddModal={() => setShowAddModal(true)}
                    viewMode={viewMode}
                  />
                ) : (
                  <>
                    {/* Channel header when browsing a single channel */}
                    {activeChannel && !searchQuery.trim() && (
                      <div className="mb-6 flex flex-col gap-4 rounded-2xl bg-[#181818] p-5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-4 min-w-0">
                          {activeChannel.avatarUrl ? (
                            <img
                              src={activeChannel.avatarUrl}
                              alt={`Canal ${activeChannel.name}`}
                              referrerPolicy="no-referrer"
                              className="h-16 w-16 shrink-0 rounded-full object-cover bg-[#252525]"
                            />
                          ) : (
                            <div
                              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-xl font-bold text-white"
                              style={{ backgroundColor: activeChannel.avatarColor }}
                            >
                              {activeChannel.initials}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h1
                                className="truncate text-xl font-bold text-white"
                                style={{ fontFamily: 'var(--font-display)' }}
                              >
                                {activeChannel.name}
                              </h1>
                              {activeChannel.verified && (
                                <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#a3a3a3]" />
                              )}
                            </div>
                            <p className="text-xs text-[#a3a3a3] tabular-nums">
                              {activeChannel.handle} ·{' '}
                              {formatSubscribers(
                                activeChannel.subscribers +
                                  (subscriptions.includes(activeChannel.id) ? 1 : 0)
                              )}{' '}
                              · {filteredVideos.length} videos
                            </p>
                            <p className="mt-1 line-clamp-2 text-xs text-[#c4c4c4]">
                              {activeChannel.description}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {activeChannel.youtubeUrl && (
                            <a
                              href={activeChannel.youtubeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#242424] px-4 py-2 text-xs font-medium text-[#e5e5e5] transition-colors hover:bg-[#333333] whitespace-nowrap"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              <span>Canal oficial</span>
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => handleToggleSubscribe(activeChannel.id)}
                            className={`rounded-full px-5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                              subscriptions.includes(activeChannel.id)
                                ? 'bg-[#2a2a2a] text-[#e5e5e5] hover:bg-[#383838]'
                                : 'bg-[#f1f1f1] text-[#0f0f0f] hover:bg-white'
                            }`}
                          >
                            {subscriptions.includes(activeChannel.id) ? 'Suscrito' : 'Suscribirse'}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Search header with sort filters */}
                    {searchQuery.trim() && (
                      <div className="mb-4 space-y-3 border-b border-[#242424] pb-3">
                        <div className="flex items-center justify-between gap-4">
                          <p className="flex items-center gap-2 text-sm text-[#c4c4c4]">
                            <span>
                              Resultados para{' '}
                              <span className="font-semibold text-white">“{searchQuery.trim()}”</span> ·{' '}
                              <span className="tabular-nums">{filteredVideos.length}</span>{' '}
                              {filteredVideos.length === 1 ? 'video' : 'videos'}
                            </span>
                            {isSearchingLive && (
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2f95f6]" />
                            )}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setSearchQuery('');
                              setLiveSearchVideos([]);
                              setSearchSort('relevance');
                            }}
                            className="text-xs font-medium text-[#2f95f6] hover:underline whitespace-nowrap"
                          >
                            Limpiar búsqueda
                          </button>
                        </div>

                        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
                          {SORT_OPTIONS.map((opt) => {
                            const isActive = searchSort === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setSearchSort(opt.id)}
                                className={`rounded-full px-3.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                                  isActive
                                    ? 'bg-[#f1f1f1] text-[#0f0f0f]'
                                    : 'bg-[#222222] text-[#d4d4d4] hover:bg-[#303030]'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Section heading for Tendencias / Suscripciones */}
                    {!activeChannel && !searchQuery.trim() && activeSection === 'tendencias' && (
                      <div className="mb-4 flex items-center gap-2.5">
                        <Flame className="h-5 w-5 text-orange-400" />
                        <h1
                          className="text-lg font-bold text-white"
                          style={{ fontFamily: 'var(--font-display)' }}
                        >
                          Tendencias
                        </h1>
                      </div>
                    )}

                    {!activeChannel && !searchQuery.trim() && activeSection === 'suscripciones' && (
                      <div className="mb-4 space-y-3">
                        <div className="flex items-center gap-2.5">
                          <Tv2 className="h-5 w-5 text-[#2f95f6]" />
                          <h1
                            className="text-lg font-bold text-white"
                            style={{ fontFamily: 'var(--font-display)' }}
                          >
                            Suscripciones
                          </h1>
                        </div>
                        {subscribedChannels.length > 0 && (
                          <div className="no-scrollbar flex items-center gap-3 overflow-x-auto pb-1">
                            {subscribedChannels.map((ch) => (
                              <button
                                key={ch.id}
                                type="button"
                                onClick={() => handleSelectChannel(ch.id)}
                                className="flex shrink-0 flex-col items-center gap-1.5 rounded-xl px-2.5 py-2 transition-colors hover:bg-[#1e1e1e]"
                              >
                                <ChannelAvatar
                                  initials={ch.initials}
                                  color={ch.avatarColor}
                                  size="lg"
                                  name={ch.name}
                                  avatarUrl={ch.avatarUrl}
                                />
                                <span className="max-w-[80px] truncate text-[11px] text-[#d4d4d4]">
                                  {ch.name}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Video grid / list */}
                    {filteredVideos.length > 0 ? (
                      <>
                        <div
                          className={
                            viewMode === 'list'
                              ? 'mx-auto flex max-w-5xl flex-col gap-3'
                              : 'grid grid-cols-1 gap-x-3.5 gap-y-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 min-[1340px]:grid-cols-5'
                          }
                        >
                          {filteredVideos.map((video) => (
                            <VideoCard
                              key={video.id}
                              video={video}
                              channel={allChannels.find((c) => c.id === video.channelId)}
                              isSaved={savedIds.includes(video.id)}
                              onSelect={handleSelectVideo}
                              onSelectChannel={handleSelectChannel}
                              onToggleSave={handleToggleSave}
                              layout={viewMode}
                            />
                          ))}
                        </div>

                        {/* Infinite scroll sentinel + load more button */}
                        {!activeChannel && activeCategory !== 'suscripciones' && (
                          <div ref={loadMoreRef} className="mt-8 flex justify-center pb-6">
                            <button
                              type="button"
                              onClick={() => void handleLoadMoreVideos(true)}
                              disabled={isLoadingMore}
                              className="inline-flex items-center gap-2 rounded-full border border-[#303030] bg-[#1b1b1b] px-6 py-2.5 text-sm font-semibold text-[#f1f1f1] transition-colors hover:bg-[#272727] disabled:opacity-60"
                            >
                              {isLoadingMore ? (
                                <Loader2 className="h-4 w-4 animate-spin text-[#2f95f6]" />
                              ) : (
                                <Plus className="h-4 w-4 text-[#2f95f6]" />
                              )}
                              <span>
                                {isLoadingMore ? 'Cargando más videos...' : 'Cargar más videos'}
                              </span>
                            </button>
                          </div>
                        )}
                      </>
                    ) : isSearchingLive || isLoadingMore ? (
                      <div className="grid grid-cols-1 gap-x-3.5 gap-y-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 min-[1340px]:grid-cols-5">
                        {Array.from({ length: 10 }).map((_, i) => (
                          <div key={i} className="animate-pulse">
                            <div className="aspect-video w-full rounded-lg bg-[#1d1d1d]" />
                            <div className="mt-2.5 flex gap-2.5">
                              <div className="h-9 w-9 shrink-0 rounded-full bg-[#1d1d1d]" />
                              <div className="flex-1 space-y-2 py-0.5">
                                <div className="h-3.5 w-4/5 rounded bg-[#1d1d1d]" />
                                <div className="h-3 w-1/2 rounded bg-[#1d1d1d]" />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center rounded-2xl bg-[#161616] px-6 py-16 text-center">
                        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#242424] text-[#2f95f6]">
                          <SearchX className="h-5 w-5" />
                        </div>
                        <h2 className="text-base font-semibold text-white">
                          No encontramos videos en esta vista
                        </h2>
                        <p className="mt-1 max-w-sm text-sm text-[#9a9a9a]">
                          {activeSection === 'suscripciones'
                            ? 'Suscríbete a canales para ver sus últimos videos aquí.'
                            : 'Prueba con otra búsqueda, cambia de categoría o agrega tu propio video.'}
                        </p>
                        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                          <button
                            type="button"
                            onClick={handleGoHome}
                            className="rounded-full bg-[#f1f1f1] px-4 py-2 text-xs font-semibold text-[#0f0f0f] hover:bg-white"
                          >
                            Ver todos los videos
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowAddModal(true)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#242424] px-4 py-2 text-xs font-medium text-white hover:bg-[#333333]"
                          >
                            <Upload className="h-3.5 w-3.5" />
                            Subir video
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </main>
      </div>

      {/* Add Video Modal */}
      {showAddModal && (
        <AddVideoModal
          onClose={() => setShowAddModal(false)}
          onAddVideo={handleAddVideo}
        />
      )}

      {/* Auth Sign-In Modal */}
      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onSuccess={() => {
            setWelcomeDismissed(true);
            showToast('¡Bienvenido a BIUZEK! Sesión iniciada');
          }}
        />
      )}

      {/* Toast notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[#333333] bg-[#222222]/95 px-4 py-2 text-xs font-medium text-white shadow-2xl backdrop-blur"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default App;
