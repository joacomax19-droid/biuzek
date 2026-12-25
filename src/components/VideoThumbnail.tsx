import { useState } from 'react';
import { Play, Clock, Check } from 'lucide-react';
import { VideoItem } from '../types/video';

interface VideoThumbnailProps {
  video: VideoItem;
  isSaved: boolean;
  onToggleSave: (e: React.MouseEvent, videoId: string) => void;
  onSelect?: () => void;
  compact?: boolean;
}

export function VideoThumbnail({
  video,
  isSaved,
  onToggleSave,
  onSelect,
  compact = false,
}: VideoThumbnailProps) {
  const [imgError, setImgError] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const hasImage = Boolean(video.thumbnailUrl) && !imgError;

  return (
    <div
      className="relative aspect-video w-full overflow-hidden rounded-lg bg-[#1a1a1a] group/thumb"
      style={{
        backgroundImage: `linear-gradient(135deg, ${video.accentFrom} 0%, ${video.accentTo} 100%)`,
      }}
    >
      {hasImage ? (
        <img
          src={video.thumbnailUrl}
          alt={video.title}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover/thumb:scale-[1.03]"
        />
      ) : video.sourceType === 'mp4' || video.sourceType === 'local' ? (
        <>
          <video
            src={`${video.videoUrl}#t=1.2`}
            preload="metadata"
            muted
            playsInline
            onLoadedData={() => setVideoReady(true)}
            className={`h-full w-full object-cover transition-all duration-200 ease-out group-hover/thumb:scale-[1.03] ${
              videoReady ? 'opacity-100' : 'opacity-0'
            }`}
          />
          {!videoReady && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white/80">
                <Play className="h-4 w-4 fill-current ml-0.5" />
              </div>
              <span className="line-clamp-2 text-xs font-medium text-white/75">
                {video.title}
              </span>
            </div>
          )}
        </>
      ) : (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white/80">
            <Play className="h-4 w-4 fill-current ml-0.5" />
          </div>
          <span className="line-clamp-2 text-xs font-medium text-white/75">
            {video.title}
          </span>
        </div>
      )}

      {/* Subtle hover overlay */}
      <div className="pointer-events-none absolute inset-0 bg-black/0 transition-colors duration-200 group-hover/thumb:bg-black/25" />

      {/* Full-surface play button (sibling to save button, never nested) */}
      {onSelect && (
        <button
          type="button"
          onClick={onSelect}
          aria-label={`Ver ${video.title}`}
          className="absolute inset-0 z-10 h-full w-full rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2f95f6]"
        />
      )}

      {/* Duration or live indicator */}
      {(video.isLive || (video.duration && video.duration.toLowerCase() !== 'youtube')) && (
        <div className="pointer-events-none absolute bottom-1.5 right-1.5 z-20 flex items-center gap-1">
          {video.isLive ? (
            <span className="inline-flex items-center gap-1 rounded bg-red-600/95 px-1.5 py-0.5 text-[11px] font-semibold tracking-wide text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-white" />
              En vivo
            </span>
          ) : (
            <span className="rounded bg-black/85 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-white">
              {video.duration}
            </span>
          )}
        </div>
      )}

      {/* Quick save button on hover */}
      {!compact && (
        <button
          type="button"
          onClick={(e) => onToggleSave(e, video.id)}
          title={isSaved ? 'Quitar de Ver más tarde' : 'Guardar en Ver más tarde'}
          aria-label={isSaved ? 'Quitar de Ver más tarde' : 'Guardar en Ver más tarde'}
          className={`absolute top-1.5 right-1.5 z-20 flex h-8 w-8 items-center justify-center rounded-md bg-black/80 text-white transition-opacity duration-150 hover:bg-black focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2f95f6] ${
            isSaved ? 'opacity-100 text-[#2f95f6]' : 'opacity-0 group-hover/thumb:opacity-100'
          }`}
        >
          {isSaved ? <Check className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
        </button>
      )}
    </div>
  );
}
