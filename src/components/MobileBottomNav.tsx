import {
  BarChart3,
  Clock,
  Download,
  Eye,
  LayoutDashboard,
  Lock,
  Plus,
  UtensilsCrossed,
} from 'lucide-react';
import { AppMode } from './Header';

interface MobileBottomNavProps {
  mode: AppMode;
  isAdminVerified: boolean;
  activeSection: string;
  onSectionClick: (sectionId: string) => void;
  onNavigateMode: (mode: AppMode) => void;
  onOpenAdd: () => void;
  onExportCsv: () => void;
}

export function MobileBottomNav({
  mode,
  isAdminVerified,
  activeSection,
  onSectionClick,
  onNavigateMode,
  onOpenAdd,
  onExportCsv,
}: MobileBottomNavProps) {
  if (mode === 'admin' && isAdminVerified) {
    return (
      <nav
        aria-label="Admin mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0B1610]/95 backdrop-blur-md border-t border-[#1E3528] pb-safe"
      >
        <div className="grid grid-cols-4 h-16 items-center px-1">
          <button
            type="button"
            onClick={() => onNavigateMode('public')}
            className="flex flex-col items-center justify-center min-h-[48px] text-[#A3B3A8] hover:text-[#F4F1E8] transition-colors cursor-pointer"
          >
            <Eye className="w-5 h-5" />
            <span className="text-[11px] font-medium mt-1 whitespace-nowrap">Public</span>
          </button>

          <button
            type="button"
            onClick={() => onSectionClick('admin-ledger')}
            className="flex flex-col items-center justify-center min-h-[48px] text-[#E5C158] transition-colors cursor-pointer"
          >
            <BarChart3 className="w-5 h-5" />
            <span className="text-[11px] font-medium mt-1 whitespace-nowrap">Ledger</span>
          </button>

          <button
            type="button"
            onClick={onOpenAdd}
            className="flex flex-col items-center justify-center min-h-[48px] text-[#0B1610] cursor-pointer"
          >
            <span className="w-10 h-10 rounded-xl bg-[#E5C158] flex items-center justify-center shadow-sm active:scale-95 transition-transform">
              <Plus className="w-5 h-5" />
            </span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="flex flex-col items-center justify-center min-h-[48px] text-[#A3B3A8] hover:text-[#F4F1E8] transition-colors cursor-pointer"
          >
            <Download className="w-5 h-5" />
            <span className="text-[11px] font-medium mt-1 whitespace-nowrap">Export</span>
          </button>
        </div>
      </nav>
    );
  }

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0B1610]/95 backdrop-blur-md border-t border-[#1E3528] pb-safe"
    >
      <div className="grid grid-cols-4 h-16 items-center px-1">
        <button
          type="button"
          onClick={() => {
            if (mode !== 'public') onNavigateMode('public');
            onSectionClick('summary');
          }}
          className={`flex flex-col items-center justify-center min-h-[48px] transition-colors cursor-pointer ${
            mode === 'public' && activeSection === 'summary'
              ? 'text-[#E5C158]'
              : 'text-[#A3B3A8] hover:text-[#F4F1E8]'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span className="text-[11px] font-medium mt-1 whitespace-nowrap">Overview</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (mode !== 'public') onNavigateMode('public');
            onSectionClick('meals');
          }}
          className={`flex flex-col items-center justify-center min-h-[48px] transition-colors cursor-pointer ${
            mode === 'public' && activeSection === 'meals'
              ? 'text-[#E5C158]'
              : 'text-[#A3B3A8] hover:text-[#F4F1E8]'
          }`}
        >
          <UtensilsCrossed className="w-5 h-5" />
          <span className="text-[11px] font-medium mt-1 whitespace-nowrap">Meals</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (mode !== 'public') onNavigateMode('public');
            onSectionClick('history');
          }}
          className={`flex flex-col items-center justify-center min-h-[48px] transition-colors cursor-pointer ${
            mode === 'public' && activeSection === 'history'
              ? 'text-[#E5C158]'
              : 'text-[#A3B3A8] hover:text-[#F4F1E8]'
          }`}
        >
          <Clock className="w-5 h-5" />
          <span className="text-[11px] font-medium mt-1 whitespace-nowrap">History</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateMode('admin')}
          className={`flex flex-col items-center justify-center min-h-[48px] transition-colors cursor-pointer ${
            mode === 'admin' ? 'text-[#E5C158]' : 'text-[#A3B3A8] hover:text-[#F4F1E8]'
          }`}
        >
          <Lock className="w-5 h-5" />
          <span className="text-[11px] font-medium mt-1 whitespace-nowrap">Admin</span>
        </button>
      </div>
    </nav>
  );
}
