import { CheckCircle2, Clock, Check } from 'lucide-react';
import { ChannelItem, VideoItem } from '../types/video';
import { formatViews } from '../utils/format';
import { ChannelAvatar } from './ChannelAvatar';
import { VideoThumbnail } from './VideoThumbnail';

interface VideoCardProps {
  video: VideoItem;
  channel?: ChannelItem;
  isSaved: boolean;
  onSelect: (videoId: string) => void;
  onSelectChannel: (channelId: string) => void;
  onToggleSave: (e: React.MouseEvent, videoId: string) => void;
  layout?: 'grid' | 'list';
}

export function VideoCard({
  video,
  channel,
  isSaved,
  onSelect,
  onSelectChannel,
  onToggleSave,
  layout = 'grid',
}: VideoCardProps) {
  const initials = channel?.initials ?? video.channelName.slice(0, 2).toUpperCase();
  const avatarColor = channel?.avatarColor ?? '#2f95f6';

  if (layout === 'list') {
    return (
      <article className="group flex flex-col gap-3 rounded-xl p-2 transition-colors hover:bg-[#1a1a1a] sm:flex-row sm:gap-4">
        <div className="w-full shrink-0 sm:w-64 md:w-72">
          <VideoThumbnail
            video={video}
            isSaved={isSaved}
            onToggleSave={onToggleSave}
            onSelect={() => onSelect(video.id)}
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
          <div>
            <button
              type="button"
              onClick={() => onSelect(video.id)}
              className="text-left focus-visible:outline-none"
            >
              <h3
                className="line-clamp-2 text-base font-semibold leading-snug text-[#f1f1f1] transition-colors group-hover:text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {video.title}
              </h3>
            </button>

            <div className="mt-1 flex items-center gap-1.5 text-xs text-[#a3a3a3] tabular-nums">
              <span>{formatViews(video.views)} visualizaciones</span>
              <span aria-hidden="true">·</span>
              <span>{video.uploadedAt}</span>
            </div>

            <button
              type="button"
              onClick={() => onSelectChannel(video.channelId)}
              className="mt-2.5 flex items-center gap-2 text-xs text-[#b8b8b8] transition-colors hover:text-white"
            >
              <ChannelAvatar
                initials={initials}
                color={avatarColor}
                size="sm"
                name={video.channelName}
                avatarUrl={channel?.avatarUrl ?? video.channelAvatarUrl}
              />
              <span className="truncate">{video.channelName}</span>
              {video.verified && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#a3a3a3]" />}
            </button>

            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#999999]">
              {video.description}
            </p>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={(e) => onToggleSave(e, video.id)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#242424] px-3 py-1.5 text-xs font-medium text-[#e5e5e5] transition-colors hover:bg-[#333333]"
            >
              {isSaved ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#2f95f6]" />
                  Guardado
                </>
              ) : (
                <>
                  <Clock className="h-3.5 w-3.5" />
                  Ver más tarde
                </>
              )}
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col">
      <div className="w-full">
        <VideoThumbnail
          video={video}
          isSaved={isSaved}
          onToggleSave={onToggleSave}
          onSelect={() => onSelect(video.id)}
        />
      </div>

      <div className="mt-2.5 flex items-start gap-2.5">
        <button
          type="button"
          onClick={() => onSelectChannel(video.channelId)}
          className="mt-0.5 shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2f95f6]"
          aria-label={`Ir al canal ${video.channelName}`}
        >
          <ChannelAvatar
            initials={initials}
            color={avatarColor}
            size="md"
            name={video.channelName}
            avatarUrl={channel?.avatarUrl ?? video.channelAvatarUrl}
          />
        </button>

        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onSelect(video.id)}
            className="w-full text-left focus-visible:outline-none"
          >
            <h3
              className="line-clamp-2 text-[13.5px] font-semibold leading-[1.35] text-[#f1f1f1] transition-colors group-hover:text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {video.title}
            </h3>
          </button>

          <button
            type="button"
            onClick={() => onSelectChannel(video.channelId)}
            className="mt-1 flex max-w-full items-center gap-1 text-xs text-[#a3a3a3] transition-colors hover:text-[#e5e5e5]"
          >
            <span className="truncate">{video.channelName}</span>
            {video.verified && <CheckCircle2 className="h-3 w-3 shrink-0 text-[#999999]" />}
          </button>

          <div className="mt-0.5 flex flex-wrap items-center gap-x-1 text-xs text-[#9a9a9a] tabular-nums">
            <span>{formatViews(video.views)} visualizaciones</span>
            <span aria-hidden="true">·</span>
            <span>{video.uploadedAt}</span>
          </div>
        </div>
      </div>
    </article>
  );
}
