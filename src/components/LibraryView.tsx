import { History, Clock, ThumbsUp, Film, Trash2, Upload, Compass } from 'lucide-react';
import { ChannelItem, NavSection, VideoItem } from '../types/video';
import { VideoCard } from './VideoCard';

interface LibraryViewProps {
  section: NavSection;
  videos: VideoItem[];
  allChannels: ChannelItem[];
  historyIds: string[];
  savedIds: string[];
  likedIds: string[];
  onSelectVideo: (videoId: string) => void;
  onSelectChannel: (channelId: string) => void;
  onToggleSave: (e: React.MouseEvent, videoId: string) => void;
  onNavigateSection: (section: NavSection) => void;
  onClearHistory: () => void;
  onOpenAddModal: () => void;
  viewMode: 'grid' | 'list';
}

export function LibraryView({
  section,
  videos,
  allChannels,
  historyIds,
  savedIds,
  likedIds,
  onSelectVideo,
  onSelectChannel,
  onToggleSave,
  onNavigateSection,
  onClearHistory,
  onOpenAddModal,
  viewMode,
}: LibraryViewProps) {
  const byId = (id: string) => videos.find((v) => v.id === id);

  const historyVideos = historyIds.map(byId).filter((v): v is VideoItem => Boolean(v));
  const savedVideos = savedIds.map(byId).filter((v): v is VideoItem => Boolean(v));
  const likedVideos = likedIds.map(byId).filter((v): v is VideoItem => Boolean(v));
  const userVideos = videos.filter((v) => v.isUserAdded);

  const renderGrid = (list: VideoItem[]) => (
    <div
      className={
        viewMode === 'list'
          ? 'flex flex-col gap-3'
          : 'grid grid-cols-1 gap-x-3.5 gap-y-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 min-[1340px]:grid-cols-5'
      }
    >
      {list.map((video) => (
        <VideoCard
          key={video.id}
          video={video}
          channel={allChannels.find((c) => c.id === video.channelId)}
          isSaved={savedIds.includes(video.id)}
          onSelect={onSelectVideo}
          onSelectChannel={onSelectChannel}
          onToggleSave={onToggleSave}
          layout={viewMode}
        />
      ))}
    </div>
  );

  // Combined Biblioteca overview
  if (section === 'biblioteca') {
    const groups = [
      {
        id: 'historial' as NavSection,
        title: 'Historial',
        icon: History,
        items: historyVideos.slice(0, 5),
        total: historyVideos.length,
        empty: 'Los videos que veas aparecerán aquí.',
      },
      {
        id: 'ver_mas_tarde' as NavSection,
        title: 'Ver más tarde',
        icon: Clock,
        items: savedVideos.slice(0, 5),
        total: savedVideos.length,
        empty: 'Guarda videos para verlos cuando quieras.',
      },
      {
        id: 'me_gusta' as NavSection,
        title: 'Videos que me gustan',
        icon: ThumbsUp,
        items: likedVideos.slice(0, 5),
        total: likedVideos.length,
        empty: 'Marca Me gusta en tus videos favoritos.',
      },
      {
        id: 'tus_videos' as NavSection,
        title: 'Tus videos',
        icon: Film,
        items: userVideos.slice(0, 5),
        total: userVideos.length,
        empty: 'Sube un archivo local o agrega un enlace.',
      },
    ];

    return (
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#242424] pb-4">
          <div>
            <h1
              className="text-xl font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Tu biblioteca
            </h1>
            <p className="mt-0.5 text-sm text-[#a3a3a3]">
              Accede rápido a tu historial, favoritos y videos añadidos
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="inline-flex items-center gap-2 rounded-full bg-[#2f95f6] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2382dd]"
          >
            <Upload className="h-4 w-4" />
            Subir video
          </button>
        </div>

        {groups.map((group) => {
          const Icon = group.icon;
          return (
            <section key={group.id} className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Icon className="h-5 w-5 text-[#2f95f6]" />
                  <h2
                    className="text-base font-bold text-white"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {group.title}
                  </h2>
                  <span className="text-xs tabular-nums text-[#8a8a8a]">{group.total}</span>
                </div>
                {group.total > 0 && (
                  <button
                    type="button"
                    onClick={() => onNavigateSection(group.id)}
                    className="text-xs font-semibold text-[#2f95f6] hover:underline"
                  >
                    Ver todo
                  </button>
                )}
              </div>

              {group.items.length > 0 ? (
                <div className="grid grid-cols-1 gap-x-3.5 gap-y-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 min-[1340px]:grid-cols-5">
                  {group.items.map((video) => (
                    <VideoCard
                      key={video.id}
                      video={video}
                      channel={allChannels.find((c) => c.id === video.channelId)}
                      isSaved={savedIds.includes(video.id)}
                      onSelect={onSelectVideo}
                      onSelectChannel={onSelectChannel}
                      onToggleSave={onToggleSave}
                    />
                  ))}
                </div>
              ) : (
                <p className="rounded-xl bg-[#161616] px-4 py-6 text-sm text-[#8a8a8a]">
                  {group.empty}
                </p>
              )}
            </section>
          );
        })}
      </div>
    );
  }

  // Dedicated single section view
  const metaMap: Record<
    string,
    { title: string; subtitle: string; list: VideoItem[]; emptyTitle: string; emptyText: string }
  > = {
    historial: {
      title: 'Historial de reproducción',
      subtitle: 'Videos que has reproducido recientemente en BIUZEK',
      list: historyVideos,
      emptyTitle: 'Tu historial está vacío',
      emptyText: 'Cuando reproduzcas un video aparecerá aquí para retomarlo cuando quieras.',
    },
    ver_mas_tarde: {
      title: 'Ver más tarde',
      subtitle: 'Tu cola personal de videos guardados',
      list: savedVideos,
      emptyTitle: 'No tienes videos guardados',
      emptyText: 'Usa el icono de reloj en cualquier miniatura o el botón Guardar del reproductor.',
    },
    me_gusta: {
      title: 'Videos que me gustan',
      subtitle: 'Tus videos favoritos reunidos en un solo lugar',
      list: likedVideos,
      emptyTitle: 'Aún no has marcado Me gusta',
      emptyText: 'Apoya tus videos preferidos desde el reproductor y quedarán guardados aquí.',
    },
    tus_videos: {
      title: 'Tus videos',
      subtitle: 'Archivos locales y enlaces agregados por ti',
      list: userVideos,
      emptyTitle: 'Aún no has agregado videos',
      emptyText: 'Reproduce un archivo de tu computadora o pega un enlace de video.',
    },
  };

  const current = metaMap[section];
  if (!current) return null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#242424] pb-4">
        <div>
          <h1
            className="text-xl font-bold text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {current.title}
          </h1>
          <p className="mt-0.5 text-sm text-[#a3a3a3]">
            {current.subtitle} · <span className="tabular-nums">{current.list.length}</span>{' '}
            {current.list.length === 1 ? 'video' : 'videos'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {section === 'historial' && historyVideos.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#242424] px-4 py-2 text-xs font-medium text-[#e5e5e5] transition-colors hover:bg-[#333333]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Borrar historial
            </button>
          )}
          {section === 'tus_videos' && (
            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#2f95f6] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2382dd]"
            >
              <Upload className="h-4 w-4" />
              Subir video
            </button>
          )}
        </div>
      </div>

      {current.list.length > 0 ? (
        renderGrid(current.list)
      ) : (
        <div className="flex flex-col items-center justify-center rounded-2xl bg-[#161616] px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#242424] text-[#2f95f6]">
            {section === 'tus_videos' ? <Upload className="h-5 w-5" /> : <Compass className="h-5 w-5" />}
          </div>
          <h2 className="text-base font-semibold text-white">{current.emptyTitle}</h2>
          <p className="mt-1 max-w-sm text-sm text-[#9a9a9a]">{current.emptyText}</p>
          <button
            type="button"
            onClick={section === 'tus_videos' ? onOpenAddModal : () => onNavigateSection('inicio')}
            className="mt-5 rounded-full bg-[#f1f1f1] px-5 py-2 text-xs font-semibold text-[#0f0f0f] transition-colors hover:bg-white"
          >
            {section === 'tus_videos' ? 'Agregar mi primer video' : 'Explorar videos'}
          </button>
        </div>
      )}
    </div>
  );
}
