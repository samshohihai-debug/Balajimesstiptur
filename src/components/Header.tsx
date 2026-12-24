import { useState } from 'react';
import { Lock, Plus, Eye } from 'lucide-react';

export type AppMode = 'public' | 'admin';

interface HeaderProps {
  mode: AppMode;
  isAdminVerified: boolean;
  onNavigateMode: (mode: AppMode) => void;
  onOpenAdd?: () => void;
  activeSection?: string;
  onSectionClick?: (sectionId: string) => void;
}

const CREST_URL = '/src/assets/images/balaji_crest_1798118155851.jpg';

export function Header({
  mode,
  isAdminVerified,
  onNavigateMode,
  onOpenAdd,
  activeSection = 'summary',
  onSectionClick,
}: HeaderProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <header className="sticky top-0 z-30 h-14 md:h-16 bg-[#0B1610]/92 backdrop-blur-md border-b border-[#1E3528]">
      <div className="max-w-7xl mx-auto h-full px-4 md:px-6 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Brand Crest + Single-line Wordmark */}
        <button
          type="button"
          onClick={() => onNavigateMode('public')}
          className="flex items-center gap-2.5 shrink-0 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C158] rounded-lg cursor-pointer"
        >
          <div className="w-8 h-8 rounded-lg overflow-hidden bg-[#102017] border border-[#284434] shrink-0 flex items-center justify-center">
            {!imgFailed ? (
              <img
                src={CREST_URL}
                alt="Balaji Mess emblem"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="font-display text-sm font-bold text-[#E5C158]">B</span>
            )}
          </div>
          <span className="font-display text-lg md:text-xl font-semibold tracking-tight text-[#F4F1E8] whitespace-nowrap shrink-0">
            Balaji Mess
          </span>
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#A3B3A8]">
          {mode === 'public' ? (
            <>
              <button
                type="button"
                onClick={() => onSectionClick?.('summary')}
                className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors cursor-pointer ${
                  activeSection === 'summary'
                    ? 'text-[#E5C158] border-[#E5C158]'
                    : 'border-transparent hover:text-[#F4F1E8]'
                }`}
              >
                Overview
              </button>
              <button
                type="button"
                onClick={() => onSectionClick?.('trends')}
                className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors cursor-pointer ${
                  activeSection === 'trends'
                    ? 'text-[#E5C158] border-[#E5C158]'
                    : 'border-transparent hover:text-[#F4F1E8]'
                }`}
              >
                Trends
              </button>
              <button
                type="button"
                onClick={() => onSectionClick?.('meals')}
                className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors cursor-pointer ${
                  activeSection === 'meals'
                    ? 'text-[#E5C158] border-[#E5C158]'
                    : 'border-transparent hover:text-[#F4F1E8]'
                }`}
              >
                Meals
              </button>
              <button
                type="button"
                onClick={() => onSectionClick?.('history')}
                className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors cursor-pointer ${
                  activeSection === 'history'
                    ? 'text-[#E5C158] border-[#E5C158]'
                    : 'border-transparent hover:text-[#F4F1E8]'
                }`}
              >
                History
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onNavigateMode('public')}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:text-[#F4F1E8] transition-colors cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                Public View
              </button>
              <button
                type="button"
                onClick={() => onSectionClick?.('admin-ledger')}
                className="whitespace-nowrap shrink-0 py-1 border-b border-[#E5C158] text-[#E5C158] cursor-pointer"
              >
                Admin Ledger
              </button>
            </>
          )}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          {mode === 'public' ? (
            <button
              type="button"
              onClick={() => onNavigateMode('admin')}
              className="inline-flex items-center gap-1.5 min-h-[38px] md:min-h-[40px] px-3.5 md:px-4 rounded-xl border border-[#2C4B39] bg-[#102017] text-[#E5C158] text-xs md:text-sm font-medium hover:bg-[#172E21] hover:border-[#E5C158]/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C158]"
            >
              <Lock className="w-3.5 h-3.5" />
              Admin
            </button>
          ) : isAdminVerified && onOpenAdd ? (
            <button
              type="button"
              onClick={onOpenAdd}
              className="inline-flex items-center gap-1.5 min-h-[38px] md:min-h-[40px] px-3.5 md:px-4 rounded-xl bg-[#E5C158] text-[#0B1610] text-xs md:text-sm font-semibold hover:bg-[#EFD37D] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EFD37D]"
            >
              <Plus className="w-4 h-4" />
              Add Entry
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigateMode('public')}
              className="inline-flex items-center gap-1.5 min-h-[38px] md:min-h-[40px] px-3.5 md:px-4 rounded-xl border border-[#2C4B39] bg-[#102017] text-[#F4F1E8] text-xs md:text-sm font-medium hover:bg-[#172E21] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              Public View
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
