import { useRef, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CATEGORIES } from '../data/videos';
import { CategoryId } from '../types/video';

interface CategoryBarProps {
  activeCategory: CategoryId;
  onSelectCategory: (category: CategoryId) => void;
}

export function CategoryBar({ activeCategory, onSelectCategory }: CategoryBarProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener('resize', checkScroll);
    return () => window.removeEventListener('resize', checkScroll);
  }, []);

  const scrollByAmount = (delta: number) => {
    scrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <div className="sticky top-14 z-30 border-b border-[#222222] bg-[#0f0f0f]/95 backdrop-blur">
      <div className="relative flex items-center px-3 py-2.5 sm:px-5">
        {canScrollLeft && (
          <div className="absolute left-0 z-10 flex h-full items-center bg-gradient-to-r from-[#0f0f0f] via-[#0f0f0f] to-transparent pl-2 pr-6">
            <button
              type="button"
              onClick={() => scrollByAmount(-260)}
              aria-label="Desplazar categorías a la izquierda"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#e5e5e5] hover:bg-[#272727]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>
        )}

        <div
          ref={scrollRef}
          onScroll={checkScroll}
          role="tablist"
          aria-label="Categorías de video"
          className="no-scrollbar flex items-center gap-2 overflow-x-auto scroll-smooth"
        >
          {CATEGORIES.map((category) => {
            const isActive = activeCategory === category.id;
            return (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectCategory(category.id)}
                className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#f1f1f1] text-[#0f0f0f]'
                    : 'bg-[#252525] text-[#e5e5e5] hover:bg-[#343434]'
                }`}
              >
                {category.label}
              </button>
            );
          })}
        </div>

        {canScrollRight && (
          <div className="absolute right-0 z-10 flex h-full items-center bg-gradient-to-l from-[#0f0f0f] via-[#0f0f0f] to-transparent pr-2 pl-6">
            <button
              type="button"
              onClick={() => scrollByAmount(260)}
              aria-label="Desplazar categorías a la derecha"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#e5e5e5] hover:bg-[#272727]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
