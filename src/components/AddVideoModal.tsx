import { useRef, useState } from 'react';
import { X, Upload, Link2, Film, CheckCircle2 } from 'lucide-react';
import { CATEGORIES } from '../data/videos';
import { CategoryId, VideoItem } from '../types/video';
import { extractYouTubeId, formatTime } from '../utils/format';

interface AddVideoModalProps {
  onClose: () => void;
  onAddVideo: (video: VideoItem, playNow: boolean) => void;
}

const SELECTABLE_CATEGORIES = CATEGORIES.filter(
  (c) => c.id !== 'inicio' && c.id !== 'tendencias' && c.id !== 'suscripciones'
);

async function captureLocalVideoMeta(file: File): Promise<{ duration: number; thumb: string }> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const vid = document.createElement('video');
    vid.preload = 'metadata';
    vid.muted = true;
    vid.playsInline = true;
    vid.src = objectUrl;

    const finish = (duration: number, thumb: string) => {
      URL.revokeObjectURL(objectUrl);
      resolve({ duration, thumb });
    };

    const timeout = window.setTimeout(() => finish(0, ''), 3500);

    vid.onloadedmetadata = () => {
      const targetTime = Math.min(1.5, Math.max(0, (vid.duration || 0) * 0.15));
      vid.currentTime = targetTime;
    };

    vid.onseeked = () => {
      window.clearTimeout(timeout);
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 480;
        canvas.height = 270;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
          finish(Number.isFinite(vid.duration) ? vid.duration : 0, dataUrl);
          return;
        }
      } catch {
        // Fallback if canvas capture fails
      }
      finish(Number.isFinite(vid.duration) ? vid.duration : 0, '');
    };

    vid.onerror = () => {
      window.clearTimeout(timeout);
      finish(0, '');
    };
  });
}

export function AddVideoModal({ onClose, onAddVideo }: AddVideoModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<'local' | 'url'>('local');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<CategoryId>('cine');
  const [urlInput, setUrlInput] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileDuration, setFileDuration] = useState(0);
  const [fileThumb, setFileThumb] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');
  const [playImmediately, setPlayImmediately] = useState(true);

  const handleFileChosen = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      setError('Selecciona un archivo de video válido (MP4, WebM, MOV u OGG).');
      return;
    }
    setError('');
    setSelectedFile(file);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
    }
    const meta = await captureLocalVideoMeta(file);
    setFileDuration(meta.duration);
    setFileThumb(meta.thumb);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Ingresa un título para tu video.');
      return;
    }

    if (tab === 'local') {
      if (!selectedFile) {
        setError('Selecciona o arrastra un archivo de video desde tu dispositivo.');
        return;
      }
      const objectUrl = URL.createObjectURL(selectedFile);
      const newVideo: VideoItem = {
        id: `local-${Date.now()}`,
        title: cleanTitle,
        description:
          description.trim() ||
          `Video reproducido localmente desde tu dispositivo (${selectedFile.name}).`,
        channelId: 'mi-canal',
        channelName: 'Tu Canal',
        verified: false,
        views: 1,
        uploadedAt: 'Justo ahora',
        duration: fileDuration > 0 ? formatTime(fileDuration) : 'Local',
        durationSeconds: Math.round(fileDuration),
        thumbnailUrl: fileThumb,
        videoUrl: objectUrl,
        sourceType: 'local',
        categories: ['inicio', category],
        likes: 0,
        accentFrom: '#172554',
        accentTo: '#0f172a',
        isUserAdded: true,
      };
      onAddVideo(newVideo, playImmediately);
      onClose();
      return;
    }

    const cleanUrl = urlInput.trim();
    if (!cleanUrl) {
      setError('Pega el enlace directo de un video.');
      return;
    }

    const ytId = extractYouTubeId(cleanUrl);
    if (ytId) {
      const newVideo: VideoItem = {
        id: `yt-${ytId}-${Date.now()}`,
        title: cleanTitle,
        description:
          description.trim() || 'Video añadido mediante enlace a tu biblioteca BIUZEK.',
        channelId: 'mi-canal',
        channelName: 'Tu Canal',
        verified: false,
        views: 1,
        uploadedAt: 'Justo ahora',
        duration: '',
        durationSeconds: 0,
        thumbnailUrl: `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`,
        videoUrl: cleanUrl,
        sourceType: 'youtube',
        youtubeId: ytId,
        categories: ['inicio', category],
        likes: 0,
        accentFrom: '#2b1818',
        accentTo: '#141414',
        isUserAdded: true,
      };
      onAddVideo(newVideo, playImmediately);
      onClose();
      return;
    }

    try {
      const parsed = new URL(cleanUrl);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error('Protocolo inválido');
      }
    } catch {
      setError('Ingresa una URL válida que empiece con https://.');
      return;
    }

    const newVideo: VideoItem = {
      id: `url-${Date.now()}`,
      title: cleanTitle,
      description: description.trim() || 'Video agregado por enlace directo a tu biblioteca BIUZEK.',
      channelId: 'mi-canal',
      channelName: 'Tu Canal',
      verified: false,
      views: 1,
      uploadedAt: 'Justo ahora',
      duration: 'HD',
      durationSeconds: 0,
      thumbnailUrl: '',
      videoUrl: cleanUrl,
      sourceType: 'mp4',
      categories: ['inicio', category],
      likes: 0,
      accentFrom: '#162c3f',
      accentTo: '#121212',
      isUserAdded: true,
    };
    onAddVideo(newVideo, playImmediately);
    onClose();
  };

  const detectedYouTubeId = tab === 'url' ? extractYouTubeId(urlInput) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-video-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-[#2d2d2d] bg-[#181818] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#282828] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Film className="h-5 w-5 text-[#2f95f6]" />
            <h2
              id="add-video-title"
              className="text-base font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Subir o agregar un video
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#a3a3a3] transition-colors hover:bg-[#2a2a2a] hover:text-white"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Source tabs */}
        <div className="px-5 pt-4">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#101010] p-1">
            <button
              type="button"
              onClick={() => {
                setTab('local');
                setError('');
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition-colors ${
                tab === 'local'
                  ? 'bg-[#2a2a2a] text-white'
                  : 'text-[#9a9a9a] hover:text-white'
              }`}
            >
              <Upload className="h-4 w-4" />
              Archivo local
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('url');
                setError('');
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition-colors ${
                tab === 'url'
                  ? 'bg-[#2a2a2a] text-white'
                  : 'text-[#9a9a9a] hover:text-white'
              }`}
            >
              <Link2 className="h-4 w-4" />
              Enlace (URL)
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {tab === 'local' ? (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="video/*"
                onChange={(e) => handleFileChosen(e.target.files?.[0])}
                className="hidden"
              />
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleFileChosen(e.dataTransfer.files?.[0]);
                }}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed p-6 text-center transition-colors ${
                  isDragging
                    ? 'border-[#2f95f6] bg-[#2f95f6]/10'
                    : 'border-[#3a3a3a] bg-[#121212] hover:border-[#525252]'
                }`}
              >
                {selectedFile ? (
                  <div className="flex w-full items-center gap-3 text-left">
                    {fileThumb ? (
                      <img
                        src={fileThumb}
                        alt="Vista previa"
                        className="h-14 w-24 shrink-0 rounded-md object-cover bg-black"
                      />
                    ) : (
                      <div className="flex h-14 w-24 shrink-0 items-center justify-center rounded-md bg-[#242424] text-[#2f95f6]">
                        <Film className="h-6 w-6" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Archivo listo para reproducir</span>
                      </div>
                      <p className="mt-0.5 truncate text-sm font-medium text-white">
                        {selectedFile.name}
                      </p>
                      <p className="text-xs text-[#9a9a9a] tabular-nums">
                        {(selectedFile.size / (1024 * 1024)).toFixed(1)} MB
                        {fileDuration > 0 ? ` · ${formatTime(fileDuration)}` : ''}
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-[#242424] text-[#2f95f6]">
                      <Upload className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-medium text-white">
                      Arrastra un video aquí o haz clic para elegirlo
                    </p>
                    <p className="mt-1 text-xs text-[#8f8f8f]">
                      MP4, WebM, MOV u OGG — se reproduce al instante en esta sesión sin subirse a ningún servidor.
                    </p>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div>
              <label htmlFor="video-url" className="mb-1.5 block text-xs font-medium text-[#d4d4d4]">
                URL del video
              </label>
              <input
                id="video-url"
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://ejemplo.com/video.mp4 o enlace web"
                className="w-full rounded-lg border border-[#323232] bg-[#101010] px-3.5 py-2.5 text-sm text-white placeholder-[#737373] focus:border-[#2f95f6] focus:outline-none"
              />
              {detectedYouTubeId && (
                <p className="mt-1.5 text-xs text-[#2f95f6]">
                  Enlace de video detectado — se reproducirá con su miniatura.
                </p>
              )}
            </div>
          )}

          <div>
            <label htmlFor="video-title" className="mb-1.5 block text-xs font-medium text-[#d4d4d4]">
              Título
            </label>
            <input
              id="video-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Viaje por la Patagonia en 4K"
              className="w-full rounded-lg border border-[#323232] bg-[#101010] px-3.5 py-2.5 text-sm text-white placeholder-[#737373] focus:border-[#2f95f6] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="video-cat" className="mb-1.5 block text-xs font-medium text-[#d4d4d4]">
                Categoría
              </label>
              <select
                id="video-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as CategoryId)}
                className="w-full rounded-lg border border-[#323232] bg-[#101010] px-3 py-2.5 text-sm text-white focus:border-[#2f95f6] focus:outline-none"
              >
                {SELECTABLE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end pb-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-[#d4d4d4]">
                <input
                  type="checkbox"
                  checked={playImmediately}
                  onChange={(e) => setPlayImmediately(e.target.checked)}
                  className="h-4 w-4 rounded border-[#444] accent-[#2f95f6]"
                />
                <span>Reproducir al agregar</span>
              </label>
            </div>
          </div>

          <div>
            <label htmlFor="video-desc" className="mb-1.5 block text-xs font-medium text-[#d4d4d4]">
              Descripción (opcional)
            </label>
            <textarea
              id="video-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Añade una breve descripción del video..."
              className="w-full resize-none rounded-lg border border-[#323232] bg-[#101010] px-3.5 py-2 text-sm text-white placeholder-[#737373] focus:border-[#2f95f6] focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-500/15 px-3 py-2 text-xs text-red-300" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full px-4 py-2 text-xs font-medium text-[#c4c4c4] hover:bg-[#2a2a2a] hover:text-white"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#2f95f6] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2382dd]"
            >
              Agregar video
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
