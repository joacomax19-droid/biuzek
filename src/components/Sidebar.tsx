import {
  Home,
  Flame,
  Tv2,
  FolderOpen,
  History,
  Clock,
  ThumbsUp,
  Film,
  Sparkles,
  Compass,
  Trees,
  Cpu,
  BookOpen,
  Gamepad2,
  Trophy,
  Car,
  Music,
  Laugh,
  Newspaper,
  Mic2,
  GraduationCap,
} from 'lucide-react';
import { CategoryId, ChannelItem, NavSection } from '../types/video';
import { ChannelAvatar } from './ChannelAvatar';

interface SidebarProps {
  open: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  activeSection: NavSection;
  activeCategory: CategoryId;
  activeChannelId: string | null;
  onSelectSection: (section: NavSection) => void;
  onSelectCategory: (category: CategoryId) => void;
  onSelectChannel: (channelId: string) => void;
  subscribedChannels: ChannelItem[];
  savedCount: number;
  likedCount: number;
  historyCount: number;
  userVideosCount: number;
}

const PRIMARY_ITEMS: { id: NavSection; label: string; icon: typeof Home }[] = [
  { id: 'inicio', label: 'Inicio', icon: Home },
  { id: 'tendencias', label: 'Tendencias', icon: Flame },
  { id: 'suscripciones', label: 'Suscripciones', icon: Tv2 },
  { id: 'biblioteca', label: 'Biblioteca', icon: FolderOpen },
];

const LIBRARY_ITEMS: { id: NavSection; label: string; icon: typeof History }[] = [
  { id: 'historial', label: 'Historial', icon: History },
  { id: 'ver_mas_tarde', label: 'Ver más tarde', icon: Clock },
  { id: 'me_gusta', label: 'Me gusta', icon: ThumbsUp },
  { id: 'tus_videos', label: 'Tus videos', icon: Film },
];

const EXPLORE_ITEMS: { id: CategoryId; label: string; icon: typeof Compass }[] = [
  { id: 'musica', label: 'Música', icon: Music },
  { id: 'gaming', label: 'Gaming', icon: Gamepad2 },
  { id: 'humor', label: 'Humor', icon: Laugh },
  { id: 'deportes', label: 'Deportes', icon: Trophy },
  { id: 'noticias', label: 'Noticias', icon: Newspaper },
  { id: 'podcast', label: 'Podcasts', icon: Mic2 },
  { id: 'educacion', label: 'Educación', icon: GraduationCap },
  { id: 'gta', label: 'GTA', icon: Car },
  { id: 'gta_sa', label: 'GTA San Andreas', icon: Car },
  { id: 'retos', label: 'Retos', icon: Trophy },
  { id: 'tecnologia', label: 'Tecnología', icon: Cpu },
  { id: 'cine', label: 'Cine', icon: Film },
  { id: 'animacion', label: 'Animación', icon: Sparkles },
  { id: 'aventura', label: 'Aventura', icon: Compass },
  { id: 'naturaleza', label: 'Naturaleza', icon: Trees },
  { id: 'documental', label: 'Documental', icon: BookOpen },
];

export function Sidebar({
  open,
  mobileOpen,
  onCloseMobile,
  activeSection,
  activeCategory,
  activeChannelId,
  onSelectSection,
  onSelectCategory,
  onSelectChannel,
  subscribedChannels,
  savedCount,
  likedCount,
  historyCount,
  userVideosCount,
}: SidebarProps) {
  const getCount = (id: NavSection): number | null => {
    if (id === 'ver_mas_tarde' && savedCount > 0) return savedCount;
    if (id === 'me_gusta' && likedCount > 0) return likedCount;
    if (id === 'historial' && historyCount > 0) return historyCount;
    if (id === 'tus_videos' && userVideosCount > 0) return userVideosCount;
    return null;
  };

  const handleSection = (section: NavSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const handleCategory = (cat: CategoryId) => {
    onSelectCategory(cat);
    onCloseMobile();
  };

  const handleChannel = (channelId: string) => {
    onSelectChannel(channelId);
    onCloseMobile();
  };

  const renderExpandedContent = () => (
    <nav aria-label="Navegación principal" className="flex flex-col py-2.5 text-sm">
      {/* Main section */}
      <div className="px-2 pb-2.5 border-b border-[#262626]">
        {PRIMARY_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            !activeChannelId &&
            activeSection === item.id &&
            (item.id !== 'inicio' || activeCategory === 'inicio');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSection(item.id)}
              className={`flex w-full items-center gap-4 rounded-lg px-3 py-2.5 text-left transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#2a2a2a] font-semibold text-white'
                  : 'text-[#d4d4d4] hover:bg-[#222222] hover:text-white'
              }`}
            >
              <Icon className={`h-5 w-5 shrink-0 ${isActive ? 'text-white' : 'text-[#b5b5b5]'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Library section */}
      <div className="px-2 py-2.5 border-b border-[#262626]">
        <p className="px-3 pb-1.5 text-xs font-semibold text-[#8c8c8c]">Tu biblioteca</p>
        {LIBRARY_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = !activeChannelId && activeSection === item.id;
          const count = getCount(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSection(item.id)}
              className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#2a2a2a] font-semibold text-white'
                  : 'text-[#d4d4d4] hover:bg-[#222222] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-4 min-w-0">
                <Icon className={`h-4.5 w-4.5 shrink-0 ${isActive ? 'text-white' : 'text-[#b5b5b5]'}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {count !== null && (
                <span className="text-xs tabular-nums text-[#8a8a8a] shrink-0">{count}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Subscriptions section */}
      <div className="px-2 py-2.5 border-b border-[#262626]">
        <p className="px-3 pb-1.5 text-xs font-semibold text-[#8c8c8c]">Suscripciones</p>
        {subscribedChannels.length === 0 ? (
          <p className="px-3 py-2 text-xs text-[#8a8a8a]">
            Aún no sigues canales. Abre un video para suscribirte.
          </p>
        ) : (
          subscribedChannels.map((ch) => {
            const isActive = activeChannelId === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => handleChannel(ch.id)}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#2a2a2a] font-semibold text-white'
                    : 'text-[#d4d4d4] hover:bg-[#222222] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <ChannelAvatar
                    initials={ch.initials}
                    color={ch.avatarColor}
                    size="sm"
                    name={ch.name}
                    avatarUrl={ch.avatarUrl}
                  />
                  <span className="truncate text-[13px]">{ch.name}</span>
                </span>
                {ch.isLive && (
                  <span className="text-[11px] font-medium text-red-400 shrink-0">En vivo</span>
                )}
              </button>
            );
          })
        )}
      </div>

      {/* Explore categories */}
      <div className="px-2 py-2.5">
        <p className="px-3 pb-1.5 text-xs font-semibold text-[#8c8c8c]">Explorar</p>
        {EXPLORE_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            !activeChannelId && activeSection === 'inicio' && activeCategory === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleCategory(item.id)}
              className={`flex w-full items-center gap-4 rounded-lg px-3 py-2 text-left transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#2a2a2a] font-semibold text-white'
                  : 'text-[#d4d4d4] hover:bg-[#222222] hover:text-white'
              }`}
            >
              <Icon className={`h-4.5 w-4.5 shrink-0 ${isActive ? 'text-[#2f95f6]' : 'text-[#b5b5b5]'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden lg:block shrink-0 border-r border-[#242424] bg-[#161616] sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto transition-[width] duration-200 ${
          open ? 'w-[228px]' : 'w-[72px]'
        }`}
      >
        {open ? (
          renderExpandedContent()
        ) : (
          <nav aria-label="Navegación compacta" className="flex flex-col items-center gap-1 py-3 px-1">
            {PRIMARY_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = !activeChannelId && activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSection(item.id)}
                  title={item.label}
                  className={`flex w-full flex-col items-center gap-1.5 rounded-lg py-2.5 px-1 text-[10px] transition-colors ${
                    isActive
                      ? 'bg-[#262626] font-semibold text-white'
                      : 'text-[#b5b5b5] hover:bg-[#222222] hover:text-white'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="truncate max-w-full">{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative h-full w-[256px] overflow-y-auto border-r border-[#262626] bg-[#161616] shadow-2xl">
            <div className="flex h-14 items-center gap-2 border-b border-[#262626] px-4">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M4.5 3.6C4.5 2.75 5.42 2.22 6.16 2.65L20.16 10.75C20.9 11.18 20.9 12.24 20.16 12.67L6.16 20.77C5.42 21.2 4.5 20.67 4.5 19.82V3.6Z"
                  fill="#2f95f6"
                />
              </svg>
              <span
                className="text-lg font-extrabold tracking-tight text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                BIUZEK
              </span>
            </div>
            {renderExpandedContent()}
          </aside>
        </div>
      )}
    </>
  );
}
