import { useState } from 'react';
import { X, ShieldCheck, Loader2 } from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';

interface AuthModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export function AuthModal({ onClose, onSuccess }: AuthModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('');
      } else if (code === 'auth/popup-blocked') {
        setError('El navegador bloqueó la ventana de acceso. Permite ventanas emergentes e intenta de nuevo.');
      } else {
        setError('No se pudo iniciar sesión en este momento. Intenta de nuevo.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-[#2d2d2d] bg-[#181818] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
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
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#a3a3a3] transition-colors hover:bg-[#2a2a2a] hover:text-white"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <h2
          id="auth-modal-title"
          className="mt-5 text-xl font-bold text-white"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Inicia sesión
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[#a3a3a3]">
          Guarda tu historial, videos favoritos, suscripciones y comentarios en tu cuenta personal.
        </p>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="mt-6 flex w-full items-center justify-center gap-3 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#0f0f0f] transition-colors hover:bg-[#e5e5e5] disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#0f0f0f]" />
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
          )}
          <span>{loading ? 'Conectando...' : 'Continuar con Google'}</span>
        </button>

        {error && (
          <p className="mt-3 rounded-lg bg-red-500/15 px-3 py-2 text-xs text-red-300" role="alert">
            {error}
          </p>
        )}

        <div className="mt-5 flex items-center justify-center gap-1.5 text-xs text-[#8a8a8a]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#2f95f6]" />
          <span>Acceso seguro y privado</span>
        </div>
      </div>
    </div>
  );
}
