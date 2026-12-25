import { useState } from 'react';
import {
  ThumbsUp,
  ThumbsDown,
  Share2,
  Clock,
  Check,
  Download,
  CheckCircle2,
  Send,
  Trash2,
  ArrowLeft,
  ExternalLink,
} from 'lucide-react';
import { ChannelItem, CommentItem, VideoItem } from '../types/video';
import { formatSubscribers, formatViews } from '../utils/format';
import { ChannelAvatar } from './ChannelAvatar';
import { VideoPlayer } from './VideoPlayer';
import { VideoThumbnail } from './VideoThumbnail';

interface WatchViewProps {
  video: VideoItem;
  channel?: ChannelItem;
  relatedVideos: VideoItem[];
  allChannels: ChannelItem[];
  isLiked: boolean;
  isDisliked: boolean;
  isSaved: boolean;
  isSubscribed: boolean;
  autoplay: boolean;
  comments: CommentItem[];
  likedCommentIds: string[];
  onBack: () => void;
  onSelectVideo: (videoId: string) => void;
  onSelectChannel: (channelId: string) => void;
  onToggleLike: (videoId: string) => void;
  onToggleDislike: (videoId: string) => void;
  onToggleSave: (e: React.MouseEvent, videoId: string) => void;
  onToggleSubscribe: (channelId: string) => void;
  onToggleAutoplay: () => void;
  onShare: (video: VideoItem) => void;
  onAddComment: (videoId: string, text: string) => void;
  onToggleLikeComment: (commentId: string) => void;
  onDeleteComment: (commentId: string) => void;
  savedIds: string[];
}

export function WatchView({
  video,
  channel,
  relatedVideos,
  allChannels,
  isLiked,
  isDisliked,
  isSaved,
  isSubscribed,
  autoplay,
  comments,
  likedCommentIds,
  onBack,
  onSelectVideo,
  onSelectChannel,
  onToggleLike,
  onToggleDislike,
  onToggleSave,
  onToggleSubscribe,
  onToggleAutoplay,
  onShare,
  onAddComment,
  onToggleLikeComment,
  onDeleteComment,
  savedIds,
}: WatchViewProps) {
  const [theaterMode, setTheaterMode] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentSort, setCommentSort] = useState<'recent' | 'popular'>('recent');

  const nextVideo = relatedVideos[0];
  const baseSubs = channel?.subscribers ?? 12000;
  const displaySubs = baseSubs + (isSubscribed ? 1 : 0);
  const displayLikes = video.likes + (isLiked ? 1 : 0);

  const sortedComments = [...comments].sort((a, b) => {
    if (commentSort === 'popular') return b.likes - a.likes;
    return a.isUser === b.isUser ? 0 : a.isUser ? -1 : 1;
  });

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = commentText.trim();
    if (!cleaned) return;
    onAddComment(video.id, cleaned);
    setCommentText('');
  };

  const renderDetailsAndComments = () => (
    <>
      <div className="mt-3.5">
        <h1
          className="text-lg font-bold leading-snug text-white sm:text-xl"
          style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
        >
          {video.title}
        </h1>

        {/* Channel & Actions bar */}
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onSelectChannel(video.channelId)}
              className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2f95f6]"
            >
              <ChannelAvatar
                initials={channel?.initials ?? video.channelName.slice(0, 2).toUpperCase()}
                color={channel?.avatarColor ?? '#2f95f6'}
                size="lg"
                name={video.channelName}
                avatarUrl={channel?.avatarUrl ?? video.channelAvatarUrl}
              />
            </button>
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => onSelectChannel(video.channelId)}
                className="flex items-center gap-1.5 text-sm font-semibold text-white hover:text-[#2f95f6] transition-colors"
              >
                <span className="truncate">{video.channelName}</span>
                {video.verified && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#a3a3a3]" />}
              </button>
              <p className="text-xs text-[#a3a3a3] tabular-nums">
                {formatSubscribers(displaySubs)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onToggleSubscribe(video.channelId)}
              className={`ml-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isSubscribed
                  ? 'bg-[#2a2a2a] text-[#e5e5e5] hover:bg-[#383838]'
                  : 'bg-[#f1f1f1] text-[#0f0f0f] hover:bg-white'
              }`}
            >
              {isSubscribed ? 'Suscrito' : 'Suscribirse'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Like / Dislike group */}
            <div className="flex items-center overflow-hidden rounded-full bg-[#242424]">
              <button
                type="button"
                onClick={() => onToggleLike(video.id)}
                aria-label="Me gusta"
                className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium transition-colors hover:bg-[#333333] ${
                  isLiked ? 'text-[#2f95f6]' : 'text-[#f1f1f1]'
                }`}
              >
                <ThumbsUp className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
                <span className="tabular-nums">{formatViews(displayLikes)}</span>
              </button>
              <span className="h-5 w-px bg-[#383838]" aria-hidden="true" />
              <button
                type="button"
                onClick={() => onToggleDislike(video.id)}
                aria-label="No me gusta"
                className={`flex items-center px-3 py-2 text-xs font-medium transition-colors hover:bg-[#333333] ${
                  isDisliked ? 'text-red-400' : 'text-[#f1f1f1]'
                }`}
              >
                <ThumbsDown className={`h-4 w-4 ${isDisliked ? 'fill-current' : ''}`} />
              </button>
            </div>

            <button
              type="button"
              onClick={(e) => onToggleSave(e, video.id)}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                isSaved
                  ? 'bg-[#2f95f6]/20 text-[#2f95f6] hover:bg-[#2f95f6]/30'
                  : 'bg-[#242424] text-[#f1f1f1] hover:bg-[#333333]'
              }`}
            >
              {isSaved ? <Check className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
              <span>{isSaved ? 'Guardado' : 'Guardar'}</span>
            </button>

            <button
              type="button"
              onClick={() => onShare(video)}
              className="flex items-center gap-1.5 rounded-full bg-[#242424] px-3.5 py-2 text-xs font-medium text-[#f1f1f1] transition-colors hover:bg-[#333333] whitespace-nowrap"
            >
              <Share2 className="h-4 w-4" />
              <span>Compartir</span>
            </button>

            {video.sourceType !== 'youtube' ? (
              <a
                href={video.videoUrl}
                download={`${video.title}.mp4`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 rounded-full bg-[#242424] px-3.5 py-2 text-xs font-medium text-[#f1f1f1] transition-colors hover:bg-[#333333] whitespace-nowrap"
              >
                <Download className="h-4 w-4" />
                <span>Descargar</span>
              </a>
            ) : (
              <a
                href={video.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 rounded-full bg-[#242424] px-3.5 py-2 text-xs font-medium text-[#f1f1f1] transition-colors hover:bg-[#333333] whitespace-nowrap"
              >
                <ExternalLink className="h-4 w-4" />
                <span>Abrir video</span>
              </a>
            )}
          </div>
        </div>

        {/* Description box */}
        <div className="mt-4 rounded-xl bg-[#1c1c1c] p-3.5 text-sm transition-colors hover:bg-[#222222]">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#f1f1f1] tabular-nums">
            <span>{formatViews(video.views)} visualizaciones</span>
            <span aria-hidden="true">·</span>
            <span>{video.uploadedAt}</span>
            {video.isUserAdded && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#2f95f6]">Agregado por ti</span>
              </>
            )}
          </div>
          <p
            className={`mt-2 leading-relaxed text-[#d4d4d4] whitespace-pre-line ${
              descExpanded ? '' : 'line-clamp-3'
            }`}
          >
            {video.description}
          </p>
          {video.description.length > 140 && (
            <button
              type="button"
              onClick={() => setDescExpanded((prev) => !prev)}
              className="mt-1.5 text-xs font-semibold text-white hover:text-[#2f95f6]"
            >
              {descExpanded ? 'Mostrar menos' : 'Mostrar más'}
            </button>
          )}
        </div>
      </div>

      {/* Comments section */}
      <section aria-label="Comentarios" className="mt-6 pb-8">
        <div className="flex items-center justify-between gap-4 border-b border-[#262626] pb-3">
          <h2
            className="text-base font-bold text-white tabular-nums"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {comments.length} {comments.length === 1 ? 'comentario' : 'comentarios'}
          </h2>
          <div className="flex items-center gap-1 rounded-lg bg-[#1c1c1c] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setCommentSort('recent')}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                commentSort === 'recent' ? 'bg-[#303030] text-white' : 'text-[#a3a3a3] hover:text-white'
              }`}
            >
              Recientes
            </button>
            <button
              type="button"
              onClick={() => setCommentSort('popular')}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                commentSort === 'popular' ? 'bg-[#303030] text-white' : 'text-[#a3a3a3] hover:text-white'
              }`}
            >
              Populares
            </button>
          </div>
        </div>

        {/* Add comment form */}
        <form onSubmit={handleCommentSubmit} className="mt-4 flex items-start gap-3">
          <ChannelAvatar initials="TU" color="#2f95f6" size="md" name="Tú" />
          <div className="flex-1">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Escribe un comentario..."
              aria-label="Escribe un comentario"
              className="w-full border-b border-[#333333] bg-transparent pb-2 text-sm text-white placeholder-[#8a8a8a] transition-colors focus:border-[#2f95f6] focus:outline-none"
            />
            {commentText.trim() && (
              <div className="mt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCommentText('')}
                  className="rounded-full px-3.5 py-1.5 text-xs font-medium text-[#b5b5b5] hover:bg-[#242424] hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#2f95f6] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2382dd]"
                >
                  <Send className="h-3.5 w-3.5" />
                  Comentar
                </button>
              </div>
            )}
          </div>
        </form>

        {/* Comment list */}
        <div className="mt-5 space-y-5">
          {sortedComments.length === 0 ? (
            <p className="text-sm text-[#8a8a8a]">
              Sé el primero en compartir tu opinión sobre este video.
            </p>
          ) : (
            sortedComments.map((comment) => {
              const likedByMe = likedCommentIds.includes(comment.id);
              return (
                <div key={comment.id} className="flex items-start gap-3">
                  <ChannelAvatar
                    initials={comment.initials}
                    color={comment.avatarColor}
                    size="md"
                    name={comment.author}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold text-white">{comment.author}</span>
                      <span className="text-[#8a8a8a]">{comment.createdAt}</span>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-[#e0e0e0]">{comment.text}</p>
                    <div className="mt-1.5 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onToggleLikeComment(comment.id)}
                        className={`inline-flex items-center gap-1 text-xs transition-colors ${
                          likedByMe ? 'text-[#2f95f6]' : 'text-[#9a9a9a] hover:text-white'
                        }`}
                      >
                        <ThumbsUp className={`h-3.5 w-3.5 ${likedByMe ? 'fill-current' : ''}`} />
                        <span className="tabular-nums">{comment.likes + (likedByMe ? 1 : 0)}</span>
                      </button>
                      {comment.isUser && (
                        <button
                          type="button"
                          onClick={() => onDeleteComment(comment.id)}
                          aria-label="Eliminar comentario"
                          className="inline-flex items-center gap-1 text-xs text-[#8a8a8a] hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Eliminar</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </>
  );

  const renderUpNext = () => (
    <aside aria-label="Videos relacionados" className="w-full">
      <div className="mb-3 flex items-center justify-between">
        <h2
          className="text-sm font-bold text-white"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          A continuación
        </h2>
        <button
          type="button"
          onClick={onToggleAutoplay}
          className="flex items-center gap-2 text-xs text-[#b5b5b5] hover:text-white"
        >
          <span>Auto</span>
          <span
            className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
              autoplay ? 'bg-[#2f95f6]' : 'bg-[#383838]'
            }`}
          >
            <span
              className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                autoplay ? 'translate-x-3.5' : 'translate-x-0.5'
              }`}
            />
          </span>
        </button>
      </div>

      <div className="space-y-2.5">
        {relatedVideos.map((rel) => {
          const relChannel = allChannels.find((c) => c.id === rel.channelId);
          return (
            <div key={rel.id} className="group flex gap-2.5 rounded-lg p-1 transition-colors hover:bg-[#1a1a1a]">
              <div className="w-[152px] shrink-0">
                <VideoThumbnail
                  video={rel}
                  isSaved={savedIds.includes(rel.id)}
                  onToggleSave={onToggleSave}
                  onSelect={() => onSelectVideo(rel.id)}
                  compact
                />
              </div>
              <div className="min-w-0 flex-1 py-0.5">
                <button
                  type="button"
                  onClick={() => onSelectVideo(rel.id)}
                  className="text-left"
                >
                  <h3 className="line-clamp-2 text-[13px] font-semibold leading-snug text-[#f1f1f1] group-hover:text-white">
                    {rel.title}
                  </h3>
                </button>
                <p className="mt-1 truncate text-xs text-[#9a9a9a]">
                  {relChannel?.name ?? rel.channelName}
                </p>
                <div className="mt-0.5 flex items-center gap-1 text-[11px] text-[#8a8a8a] tabular-nums">
                  <span>{formatViews(rel.views)} vistas</span>
                  <span aria-hidden="true">·</span>
                  <span>{rel.uploadedAt}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );

  return (
    <div className="mx-auto w-full max-w-[1680px] px-3 py-3 sm:px-6 sm:py-5">
      <button
        type="button"
        onClick={onBack}
        className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#b5b5b5] transition-colors hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Volver al inicio</span>
      </button>

      {theaterMode ? (
        <div>
          <VideoPlayer
            video={video}
            autoplay={autoplay}
            onToggleAutoplay={onToggleAutoplay}
            onEndedNext={() => nextVideo && onSelectVideo(nextVideo.id)}
            hasNext={Boolean(nextVideo)}
            theaterMode={theaterMode}
            onToggleTheater={() => setTheaterMode((prev) => !prev)}
          />
          <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="min-w-0">{renderDetailsAndComments()}</div>
            <div>{renderUpNext()}</div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px] lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0">
            <VideoPlayer
              video={video}
              autoplay={autoplay}
              onToggleAutoplay={onToggleAutoplay}
              onEndedNext={() => nextVideo && onSelectVideo(nextVideo.id)}
              hasNext={Boolean(nextVideo)}
              theaterMode={theaterMode}
              onToggleTheater={() => setTheaterMode((prev) => !prev)}
            />
            {renderDetailsAndComments()}
          </div>
          <div>{renderUpNext()}</div>
        </div>
      )}
    </div>
  );
}
