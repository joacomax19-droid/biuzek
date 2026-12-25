export type VideoSourceType = 'mp4' | 'youtube' | 'local';

export type CategoryId =
  | 'inicio'
  | 'tendencias'
  | 'suscripciones'
  | 'musica'
  | 'gaming'
  | 'mrbeast'
  | 'arsel'
  | 'tomex'
  | 'gta'
  | 'gta_sa'
  | 'humor'
  | 'deportes'
  | 'retos'
  | 'noticias'
  | 'podcast'
  | 'educacion'
  | 'tecnologia'
  | 'cine'
  | 'animacion'
  | 'ciencia_ficcion'
  | 'aventura'
  | 'naturaleza'
  | 'documental'
  | 'motor';

export type NavSection =
  | 'inicio'
  | 'tendencias'
  | 'suscripciones'
  | 'biblioteca'
  | 'historial'
  | 'ver_mas_tarde'
  | 'me_gusta'
  | 'tus_videos';

export interface ChannelItem {
  id: string;
  name: string;
  handle: string;
  verified: boolean;
  subscribers: number;
  avatarColor: string;
  avatarUrl?: string;
  initials: string;
  isLive?: boolean;
  description: string;
  youtubeUrl?: string;
}

export interface VideoItem {
  id: string;
  title: string;
  description: string;
  channelId: string;
  channelName: string;
  channelAvatarUrl?: string;
  verified: boolean;
  views: number;
  uploadedAt: string;
  duration: string;
  durationSeconds: number;
  thumbnailUrl: string;
  videoUrl: string;
  sourceType: VideoSourceType;
  youtubeId?: string;
  categories: CategoryId[];
  likes: number;
  trending?: boolean;
  isLive?: boolean;
  accentFrom: string;
  accentTo: string;
  isUserAdded?: boolean;
}

export interface CommentItem {
  id: string;
  videoId: string;
  author: string;
  initials: string;
  avatarColor: string;
  text: string;
  createdAt: string;
  likes: number;
  isUser?: boolean;
}

export interface HistoryEntry {
  videoId: string;
  watchedAt: number;
  progressSeconds?: number;
}
