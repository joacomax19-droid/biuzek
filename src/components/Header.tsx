import { useRef, useState, useEffect } from 'react';
import {
  Menu,
  Search,
  X,
  Video,
  LayoutGrid,
  List,
  Trash2,
  Heart,
  Clock,
  History,
  UserCheck,
  User as UserIcon,
  LogOut,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { getInitials } from '../utils/format';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onSearchSubmit: () => void;
  onToggleSidebar: () => void;
  onGoHome: () => void;
  onOpenAddModal: () => void;
  viewMode: 'grid' | 'list';
  onToggleViewMode: () => void;
  showViewToggle: boolean;
  stats: {
    historyCount: number;
    likedCount: number;
    savedCount: number;
    subsCount: number;
  };
  onNavigateSection: (section: 'historial' | 'me_gusta' | 'ver_mas_tarde' | 'suscripciones') => void;
  onClearAllData: () => void;
  user: User | null;
  authReady: boolean;
  onOpenAuthModal: () => void;
  onSignOut: () => void;
}

export function Header({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onToggleSidebar,
  onGoHome,
  onOpenAddModal,
  viewMode,
  onToggleViewMode,
  showViewToggle,
  stats,
  onNavigateSection,
  onClearAllData,
  user,
  authReady,
  onOpenAuthModal,
  onSignOut,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit();
  };

  const userInitials = user
    ? getInitials(user.displayName || user.email?.split('@')[0] || 'U')
    : 'TU';

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-4 border-b border-[#262626] bg-[#141414]/95 px-3 backdrop-blur sm:px-4">
      {/* Left: Hamburger + BIUZEK logo */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Mostrar u ocultar menú lateral"
          className="flex h-10 w-10 items-center justify-center rounded-full text-[#e5e5e5] transition-colors hover:bg-[#272727]"
        >
          <Menu className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-2 whitespace-nowrap shrink-0 rounded-md pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2f95f6]"
          aria-label="BIUZEK Inicio"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <path
              d="M4.5 3.6C4.5 2.75 5.42 2.22 6.16 2.65L20.16 10.75C20.9 11.18 20.9 12.24 20.16 12.67L6.16 20.77C5.42 21.2 4.5 20.67 4.5 19.82V3.6Z"
              fill="#2f95f6"
            />
            <path
              d="M8.5 8.1V15.3L14.8 11.7L8.5 8.1Z"
              fill="#0f0f0f"
              fillOpacity="0.28"
            />
          </svg>
          <span
            className="text-[19px] font-extrabold tracking-tight text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            BIUZEK
          </span>
        </button>
      </div>

      {/* Center: Live search bar */}
      <form
        onSubmit={handleSubmit}
        className={`${
          mobileSearchOpen
            ? 'fixed inset-x-0 top-0 z-50 flex h-14 items-center bg-[#141414] px-3'
            : 'hidden md:flex'
        } max-w-[600px] flex-1 items-center`}
      >
        {mobileSearchOpen && (
          <button
            type="button"
            onClick={() => setMobileSearchOpen(false)}
            aria-label="Cerrar búsqueda"
            className="mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#e5e5e5] hover:bg-[#272727]"
          >
            <X className="h-5 w-5" />
          </button>
        )}
        <div className="relative flex flex-1 items-center">
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar cualquier video o canal..."
            aria-label="Buscar videos"
            className="h-9 w-full rounded-l-sm border border-[#303030] bg-[#0d0d0d] px-3.5 pr-9 text-sm text-[#f1f1f1] placeholder-[#8a8a8a] transition-colors focus:border-[#2f95f6] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                inputRef.current?.focus();
              }}
              aria-label="Limpiar búsqueda"
              className="absolute right-2 flex h-6 w-6 items-center justify-center rounded-full text-[#a3a3a3] hover:bg-[#272727] hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <button
          type="submit"
          aria-label="Ejecutar búsqueda"
          className="flex h-9 w-14 shrink-0 items-center justify-center rounded-r-sm border border-l-0 border-[#303030] bg-[#2a2a2a] text-[#e5e5e5] transition-colors hover:bg-[#383838]"
        >
          <Search className="h-4 w-4" />
        </button>
      </form>

      {/* Right: Actions + Sign-in / Account */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setMobileSearchOpen(true)}
          aria-label="Abrir búsqueda"
          className="flex h-10 w-10 items-center justify-center rounded-full text-[#e5e5e5] transition-colors hover:bg-[#272727] md:hidden"
        >
          <Search className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={onOpenAddModal}
          title="Subir o agregar un video"
          aria-label="Subir o agregar un video"
          className="flex h-9 items-center gap-2 rounded-full bg-[#242424] px-3 text-sm font-medium text-[#f1f1f1] transition-colors hover:bg-[#333333] whitespace-nowrap shrink-0 sm:px-3.5"
        >
          <Video className="h-4 w-4 text-[#2f95f6]" />
          <span className="hidden sm:inline">Subir</span>
        </button>

        {showViewToggle && (
          <button
            type="button"
            onClick={onToggleViewMode}
            title={viewMode === 'grid' ? 'Cambiar a vista lista' : 'Cambiar a vista cuadrícula'}
            aria-label={viewMode === 'grid' ? 'Cambiar a vista lista' : 'Cambiar a vista cuadrícula'}
            className="hidden sm:flex h-10 w-10 items-center justify-center rounded-full text-[#e5e5e5] transition-colors hover:bg-[#272727]"
          >
            {viewMode === 'grid' ? (
              <List className="h-5 w-5" />
            ) : (
              <LayoutGrid className="h-5 w-5" />
            )}
          </button>
        )}

        {/* New visitor: explicit Iniciar sesión button. Signed-in user: profile menu */}
        {authReady && !user ? (
          <button
            type="button"
            onClick={onOpenAuthModal}
            className="flex h-9 items-center gap-2 rounded-full border border-[#2f95f6]/60 bg-[#2f95f6]/15 px-3.5 text-xs font-semibold text-[#60b5ff] transition-colors hover:bg-[#2f95f6]/25 whitespace-nowrap shrink-0 sm:text-sm"
          >
            <UserIcon className="h-4 w-4" />
            <span>Iniciar sesión</span>
          </button>
        ) : (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Mi cuenta y biblioteca"
              aria-expanded={menuOpen}
              className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-[#2f95f6] text-xs font-bold text-white transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Perfil'}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                userInitials
              )}
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-68 rounded-xl border border-[#2f2f2f] bg-[#1e1e1e] py-2 shadow-xl">
                <div className="border-b border-[#2e2e2e] px-4 py-3">
                  <p className="truncate text-sm font-semibold text-white">
                    {user?.displayName || 'Tu espacio en BIUZEK'}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-[#a3a3a3]">
                    {user?.email || 'Biblioteca guardada en este dispositivo'}
                  </p>
                </div>

                <div className="py-1">
                  <button
                    type="button"
                    onClick={() => {
                      onNavigateSection('historial');
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center justify-between px-4 py-2 text-sm text-[#e5e5e5] hover:bg-[#2a2a2a]"
                  >
                    <span className="flex items-center gap-2.5">
                      <History className="h-4 w-4 text-[#a3a3a3]" />
                      Historial
                    </span>
                    <span className="text-xs tabular-nums text-[#a3a3a3]">{stats.historyCount}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigateSection('ver_mas_tarde');
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center justify-between px-4 py-2 text-sm text-[#e5e5e5] hover:bg-[#2a2a2a]"
                  >
                    <span className="flex items-center gap-2.5">
                      <Clock className="h-4 w-4 text-[#a3a3a3]" />
                      Ver más tarde
                    </span>
                    <span className="text-xs tabular-nums text-[#a3a3a3]">{stats.savedCount}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigateSection('me_gusta');
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center justify-between px-4 py-2 text-sm text-[#e5e5e5] hover:bg-[#2a2a2a]"
                  >
                    <span className="flex items-center gap-2.5">
                      <Heart className="h-4 w-4 text-[#a3a3a3]" />
                      Me gusta
                    </span>
                    <span className="text-xs tabular-nums text-[#a3a3a3]">{stats.likedCount}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigateSection('suscripciones');
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center justify-between px-4 py-2 text-sm text-[#e5e5e5] hover:bg-[#2a2a2a]"
                  >
                    <span className="flex items-center gap-2.5">
                      <UserCheck className="h-4 w-4 text-[#a3a3a3]" />
                      Suscripciones
                    </span>
                    <span className="text-xs tabular-nums text-[#a3a3a3]">{stats.subsCount}</span>
                  </button>
                </div>

                <div className="border-t border-[#2e2e2e] pt-1">
                  {user && (
                    <button
                      type="button"
                      onClick={() => {
                        onSignOut();
                        setMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-[#e5e5e5] hover:bg-[#2a2a2a]"
                    >
                      <LogOut className="h-4 w-4 text-[#a3a3a3]" />
                      Cerrar sesión
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllData();
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-red-400 hover:bg-[#2a2a2a]"
                  >
                    <Trash2 className="h-4 w-4" />
                    Restablecer datos locales
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
