import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

interface SearchVideoResult {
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
  sourceType: 'youtube';
  youtubeId: string;
  categories: string[];
  likes: number;
  accentFrom: string;
  accentTo: string;
}

const ACCENT_POOL = ['#164e63', '#312e81', '#14532d', '#7c2d12', '#1e3a8a', '#3f3f46', '#4c1d95'];

type SortMode = 'relevance' | 'popular' | 'recent' | 'today' | 'week';

const SORT_SP_PARAMS: Record<SortMode, string> = {
  relevance: 'EgIQAQ%253D%253D',
  popular: 'CAMSAhAB',
  recent: 'CAISAhAB',
  today: 'EgIYAg%253D%253D',
  week: 'EgIYAw%253D%253D',
};

// Broad rotating query pools per category so every page of the home/category feed
// streams fresh, diverse videos from across the entire catalog.
const TOPIC_QUERY_POOLS: Record<string, string[]> = {
  inicio: [
    'videos virales populares español',
    'musica hits exitos 2026',
    'gaming momentos epicos español',
    'retos extremos divertidos español',
    'humor comedia sketches español',
    'ciencia tecnologia futuro español',
    'deportes goles jugadas increibles',
    'documentales sorprendentes español',
    'mrbeast español retos',
    'gta 5 online gta 6 español',
    'minecraft aventuras supervivencia español',
    'viajes lugares increibles mundo 4k',
    'cine trailers peliculas español',
    'curiosidades datos que no sabias',
    'autos deportivos superdeportivos 4k',
    'cocina recetas virales faciles',
  ],
  tendencias: [
    'tendencias hoy español',
    'videos mas vistos semana español',
    'viral hoy mundo español',
    'exitos musicales hoy 2026',
    'noticias virales hoy español',
    'mejores momentos internet hoy',
  ],
  suscripciones: [
    'MrBeast en español videos nuevos',
    'ARSEL minecraft videos',
    'Tomex windows PC optimizacion',
    'DaniRep GTA 5 online carreras',
    'GTA San Andreas secretos español',
  ],
  musica: [
    'musica pop urbana exitos 2026',
    'canciones mas escuchadas español',
    'rock clasico conciertos en vivo',
    'electronica dj set festival',
    'rap freestyle español',
    'reggaeton hits nuevos 2026',
    'musica instrumental chill lofi',
    'baladas exitos inolvidables',
  ],
  humor: [
    'videos de risa comedia español',
    'stand up comedy español',
    'sketches humor viral español',
    'bromas divertidas reacciones español',
    'fails graciosos compilacion',
  ],
  deportes: [
    'futbol goles mejores jugadas 2026',
    'resumen partidos futbol hoy',
    'nba mejores jugadas dunks',
    'formula 1 mejores momentos carrera',
    'boxeo ufc nocauts espectaculares',
    'deportes extremos red bull 4k',
  ],
  noticias: [
    'noticias mundo hoy español',
    'noticias tecnologia ciencia hoy',
    'actualidad internacional hoy',
    'resumen noticias semana español',
  ],
  podcast: [
    'podcast entrevistas interesantes español',
    'podcast misterio historias reales',
    'podcast humor conversacion español',
    'podcast ciencia tecnologia español',
  ],
  educacion: [
    'documentales historia universal español',
    'ciencia explicada facil español',
    'cursos programacion tutorial español',
    'astronomia espacio universo español',
    'matematicas fisica curiosidades',
  ],
  mrbeast: [
    'MrBeast en español reto',
    'MrBeast español sobreviví',
    'MrBeast español millones',
    'MrBeast Gaming español',
    'MrBeast Philanthropy español',
  ],
  arsel: [
    'ARSEL minecraft',
    'ARSEL sobreviví',
    'ARSEL monstruos realistas',
    'ARSEL mitos minecraft',
  ],
  tomex: [
    'Tomex windows optimizacion',
    'Tomex PC gamer FPS',
    'Tomex tarjetas graficas hardware',
    'Tomex mejorar rendimiento PC',
  ],
  gta: [
    'GTA 6 trailer analisis español',
    'GTA 5 online carreras acrobaticas español',
    'GTA 5 curiosidades misterios español',
    'GTA 5 mods graficos realistas 4k',
    'GTA 5 roleplay mejores momentos',
  ],
  gta_sa: [
    'GTA San Andreas misterios curiosidades español',
    'GTA San Andreas historia completa misiones',
    'GTA San Andreas secretos ocultos',
    'GTA San Andreas mods remastered 4k',
    'GTA San Andreas speedrun español',
  ],
  retos: [
    'retos extremos 24 horas español',
    'ultimo en salir gana español',
    'desafios imposibles premios español',
    'experimentos locos retos español',
  ],
  gaming: [
    'gameplays divertidos español 2026',
    'minecraft mods supervivencia español',
    'fortnite mejores jugadas español',
    'valorant counter strike jugadas pro',
    'juegos nuevos trailers 2026',
    'resident evil terror gameplay español',
  ],
  tecnologia: [
    'reviews smartphones laptops 2026 español',
    'inteligencia artificial novedades español',
    'armar pc gamer presupuesto español',
    'gadgets increibles tecnologia',
  ],
  cine: [
    'trailers peliculas nuevas 2026 español',
    'cortometrajes premiados cine español',
    'analisis resumen peliculas español',
    'detras de camaras efectos visuales',
  ],
  animacion: [
    'cortos animacion 3d pixar blender',
    'animacion independiente premiada',
    'anime mejores peleas escenas epicas',
    'stop motion animacion increible',
  ],
  ciencia_ficcion: [
    'cortos ciencia ficcion 4k',
    'trailers ciencia ficcion espacio',
    'futuro tecnologia robots planeta',
  ],
  aventura: [
    'viajes extremos aventura mundo español',
    'exploracion lugares abandonados español',
    'supervivencia naturaleza extrema',
    'vuelta al mundo mochileros español',
  ],
  naturaleza: [
    'documental naturaleza animales salvajes 4k',
    'oceanos profundidades marinas 4k',
    'paisajes del mundo 4k drone',
  ],
  documental: [
    'documentales completos español interesantes',
    'documentales misterio casos reales',
    'documentales espacio universo nasa',
    'documentales historia antigua civilizaciones',
  ],
  motor: [
    'superdeportivos aceleracion sonido 4k',
    'motos carreras extremas 4k',
    'pruebas autos nuevos español',
    'drift rally mejores momentos',
  ],
};

const cache = new Map<string, { expires: number; data: SearchVideoResult[] }>();
const inFlight = new Map<string, Promise<SearchVideoResult[]>>();
const CACHE_TTL_MS = 15 * 60 * 1000;

function slugifyChannel(name: string): string {
  return (
    'ch-' +
    name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'ch-creador'
  );
}

function parseViewsText(raw: string): number {
  if (!raw) return 0;
  const cleaned = raw.toLowerCase().replace(/,/g, '.').replace(/\s+/g, ' ');
  const numMatch = cleaned.match(/([\d.]+)/);
  if (!numMatch) return 0;
  const num = parseFloat(numMatch[1]);
  if (!Number.isFinite(num)) return 0;
  if (cleaned.includes('mil m') || cleaned.includes('b')) return Math.round(num * 1_000_000_000);
  if (cleaned.includes(' m') || cleaned.includes('mill')) return Math.round(num * 1_000_000);
  if (cleaned.includes(' k') || cleaned.includes('mil')) return Math.round(num * 1_000);
  const digitsOnly = raw.replace(/\D/g, '');
  return digitsOnly ? parseInt(digitsOnly, 10) : Math.round(num);
}

function parseDurationSeconds(dur: string): number {
  if (!dur) return 0;
  const parts = dur.split(':').map((p) => parseInt(p, 10));
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] || 0;
}

function pickBestThumbnail(vr: Record<string, unknown>, videoId: string): string {
  const thumbs = (vr.thumbnail as { thumbnails?: { url?: string; width?: number }[] } | undefined)
    ?.thumbnails;
  if (Array.isArray(thumbs) && thumbs.length > 0) {
    const sorted = [...thumbs]
      .filter((t): t is { url: string; width?: number } => typeof t.url === 'string' && t.url.length > 0)
      .sort((a, b) => (b.width || 0) - (a.width || 0));
    if (sorted[0]) {
      return sorted[0].url;
    }
  }
  return `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;
}

function pickChannelAvatar(vr: Record<string, unknown>): string | undefined {
  const supported = vr.channelThumbnailSupportedRenderers as
    | {
        channelThumbnailWithLinkRenderer?: {
          thumbnail?: { thumbnails?: { url?: string }[] };
        };
      }
    | undefined;
  const url =
    supported?.channelThumbnailWithLinkRenderer?.thumbnail?.thumbnails?.[0]?.url;
  return typeof url === 'string' && url.startsWith('http') ? url : undefined;
}

function extractVideosFromInitialData(
  html: string,
  limit: number,
  categoryTag: string
): SearchVideoResult[] {
  const results: SearchVideoResult[] = [];
  const seen = new Set<string>();

  const marker = 'var ytInitialData = ';
  const startIdx = html.indexOf(marker);
  if (startIdx === -1) return results;

  const jsonStart = startIdx + marker.length;
  const jsonEnd = html.indexOf(';</script>', jsonStart);
  if (jsonEnd === -1) return results;

  let data: unknown;
  try {
    data = JSON.parse(html.slice(jsonStart, jsonEnd));
  } catch {
    return results;
  }

  const walk = (node: unknown) => {
    if (results.length >= limit || !node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) {
        if (results.length >= limit) break;
        walk(item);
      }
      return;
    }

    const obj = node as Record<string, unknown>;
    const vr = obj.videoRenderer as Record<string, unknown> | undefined;
    if (vr && typeof vr.videoId === 'string' && /^[a-zA-Z0-9_-]{11}$/.test(vr.videoId)) {
      const videoId = vr.videoId;
      if (!seen.has(videoId)) {
        seen.add(videoId);
        const titleRuns = (vr.title as { runs?: { text?: string }[] } | undefined)?.runs;
        const title = titleRuns?.map((r) => r.text ?? '').join('').trim() || '';
        const ownerRuns = (vr.ownerText as { runs?: { text?: string }[] } | undefined)?.runs;
        const channelName = ownerRuns?.map((r) => r.text ?? '').join('').trim() || 'Creador';
        const lengthText = (vr.lengthText as { simpleText?: string } | undefined)?.simpleText || '';
        const viewText =
          (vr.viewCountText as { simpleText?: string; runs?: { text?: string }[] } | undefined)
            ?.simpleText ||
          (vr.shortViewCountText as { simpleText?: string } | undefined)?.simpleText ||
          '';
        const publishedText =
          (vr.publishedTimeText as { simpleText?: string } | undefined)?.simpleText || 'Reciente';
        const snippetRuns = (
          (vr.detailedMetadataSnippets as { snippetText?: { runs?: { text?: string }[] } }[] | undefined)?.[0]
            ?.snippetText?.runs
        );
        const description =
          snippetRuns?.map((r) => r.text ?? '').join('').trim() ||
          `${title} — ${channelName}`;

        const badges =
          (vr.ownerBadges as { metadataBadgeRenderer?: { style?: string } }[] | undefined) || [];
        const verified = badges.some((b) =>
          (b.metadataBadgeRenderer?.style || '').includes('VERIFIED')
        );

        const isLive =
          !lengthText &&
          Boolean(
            (vr.badges as { metadataBadgeRenderer?: { label?: string } }[] | undefined)?.some((b) =>
              /vivo|live/i.test(b.metadataBadgeRenderer?.label || '')
            )
          );

        if (title && !isLive) {
          const accentFrom = ACCENT_POOL[results.length % ACCENT_POOL.length];
          const viewsNum = parseViewsText(viewText);
          const channelAvatarUrl = pickChannelAvatar(vr);
          const categories =
            categoryTag && categoryTag !== 'inicio' ? ['inicio', categoryTag] : ['inicio'];
          results.push({
            id: `v-${videoId}`,
            title,
            description,
            channelId: slugifyChannel(channelName),
            channelName,
            ...(channelAvatarUrl ? { channelAvatarUrl } : {}),
            verified,
            views: viewsNum,
            uploadedAt: publishedText,
            duration: lengthText,
            durationSeconds: parseDurationSeconds(lengthText),
            thumbnailUrl: pickBestThumbnail(vr, videoId),
            videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
            sourceType: 'youtube',
            youtubeId: videoId,
            categories,
            likes: Math.max(0, Math.round(viewsNum * 0.04)),
            accentFrom,
            accentTo: '#141414',
          });
        }
      }
      return;
    }

    for (const val of Object.values(obj)) {
      if (results.length >= limit) break;
      walk(val);
    }
  };

  walk(data);
  return results;
}

function normalizeSort(raw: unknown): SortMode {
  const s = String(raw || 'relevance').toLowerCase();
  if (s === 'popular' || s === 'recent' || s === 'today' || s === 'week') return s;
  return 'relevance';
}

async function fetchLiveSearch(
  query: string,
  limit: number,
  sort: SortMode = 'relevance',
  categoryTag = 'inicio'
): Promise<SearchVideoResult[]> {
  const cacheKey = `${query.toLowerCase()}::${sort}::${limit}::${categoryTag}`;
  const cached = cache.get(cacheKey);
  if (cached && cached.expires > Date.now()) {
    return cached.data;
  }

  const existingPromise = inFlight.get(cacheKey);
  if (existingPromise) return existingPromise;

  const sp = SORT_SP_PARAMS[sort];
  const promise = (async () => {
    try {
      const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&sp=${sp}`;
      const response = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          'Accept-Language': 'es-419,es;q=0.9',
          Cookie: 'CONSENT=YES+cb.20210328-17-p0.es+FX+100;',
        },
        signal: AbortSignal.timeout(8500),
      });

      if (!response.ok) {
        return [];
      }

      const html = await response.text();
      const results = extractVideosFromInitialData(html, limit, categoryTag);
      if (results.length > 0) {
        // Keep cache bounded
        if (cache.size > 250) {
          const oldestKey = cache.keys().next().value;
          if (oldestKey) cache.delete(oldestKey);
        }
        cache.set(cacheKey, { expires: Date.now() + CACHE_TTL_MS, data: results });
      }
      return results;
    } catch {
      return [];
    } finally {
      inFlight.delete(cacheKey);
    }
  })();

  inFlight.set(cacheKey, promise);
  return promise;
}

app.get('/api/videos/search', async (req: Request, res: Response) => {
  const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const limitParam = parseInt(String(req.query.limit ?? '24'), 10);
  const limit = Number.isFinite(limitParam) ? Math.min(36, Math.max(1, limitParam)) : 24;
  const sort = normalizeSort(req.query.sort);
  const query = rawQuery.slice(0, 120) || 'videos virales español';

  const results = await fetchLiveSearch(query, limit, sort, 'inicio');
  if (results.length === 0) {
    res.json({ query, sort, results: [] });
    return;
  }
  res.json({ query, sort, results });
});

app.get('/api/videos/feed', async (req: Request, res: Response) => {
  const topic = (typeof req.query.topic === 'string' ? req.query.topic.trim().toLowerCase() : 'inicio')
    .slice(0, 32);
  const pageParam = parseInt(String(req.query.page ?? '0'), 10);
  const page = Number.isFinite(pageParam) ? Math.max(0, Math.min(50, pageParam)) : 0;
  const limitParam = parseInt(String(req.query.limit ?? '20'), 10);
  const limit = Number.isFinite(limitParam) ? Math.min(36, Math.max(1, limitParam)) : 20;
  const requestedSort = normalizeSort(req.query.sort);

  const pool = TOPIC_QUERY_POOLS[topic] || TOPIC_QUERY_POOLS.inicio;
  const baseQuery = pool[page % pool.length];
  const cycle = Math.floor(page / pool.length);

  // Rotate sort orders on deeper pages so scrolling continuously yields fresh videos
  const sortCycle: SortMode[] = ['relevance', 'popular', 'week', 'recent', 'today'];
  const effectiveSort =
    req.query.sort !== undefined ? requestedSort : sortCycle[cycle % sortCycle.length];

  const finalQuery =
    cycle > 0 && effectiveSort === 'relevance' ? `${baseQuery} ${2026 - (cycle % 3)}` : baseQuery;

  const results = await fetchLiveSearch(finalQuery, limit, effectiveSort, topic);
  res.json({
    topic,
    page,
    sort: effectiveSort,
    query: finalQuery,
    hasMore: true,
    results,
  });
});

app.get('/api/videos/related', async (req: Request, res: Response) => {
  const rawTitle = typeof req.query.title === 'string' ? req.query.title.trim() : '';
  const rawChannel = typeof req.query.channel === 'string' ? req.query.channel.trim() : '';
  const excludeId = typeof req.query.excludeId === 'string' ? req.query.excludeId.trim() : '';
  const limitParam = parseInt(String(req.query.limit ?? '18'), 10);
  const limit = Number.isFinite(limitParam) ? Math.min(28, Math.max(1, limitParam)) : 18;

  const words = rawTitle
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .slice(0, 4)
    .join(' ');
  const query = `${words} ${rawChannel}`.trim().slice(0, 100) || 'videos populares español';

  const results = await fetchLiveSearch(query, limit + 4, 'relevance', 'inicio');
  const filtered = results
    .filter((r) => r.youtubeId !== excludeId && r.id !== excludeId)
    .slice(0, limit);

  res.json({ query, results: filtered });
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const distDir = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`BIUZEK server running on http://0.0.0.0:${port}`);
  });
}

startServer();
